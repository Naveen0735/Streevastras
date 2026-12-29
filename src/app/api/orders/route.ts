import { getJwtSecret, RECEIPT_COOKIE_NAME } from '@/lib/auth';
import { requireAuth } from '@/lib/auth-guards';
import { db, InsufficientStockError, NotFoundError } from '@/lib/db';
import {
  checkRequestOrigin,
  generateSecureId,
  getClientIp,
  handleCorsOptions,
  hasUnexpectedFields,
  isHoneypotTriggered,
  jsonError,
  jsonOk,
  parseJsonBody,
  safeLogError,
  sanitizeString,
  signReceiptToken,
  validateEmail,
  validateIdParam,
  validatePhone,
  validatePincode,
  validatePositiveNumber,
  verifyTurnstileToken,
} from '@/lib/security';
import { getSessionFromCookies } from '@/lib/auth';
import type { Address } from '@/lib/types';

const ALLOWED_METHODS = ['GET', 'POST', 'OPTIONS'];
const ALLOWED_POST_FIELDS = ['shipping_address', 'items', 'payment_method', 'turnstileToken', 'website'] as const;
const ALLOWED_ADDRESS_FIELDS = ['name', 'address_line', 'city', 'state', 'pincode', 'phone', 'email'] as const;
const ALLOWED_ITEM_FIELDS = ['product_variant_id', 'quantity'] as const;
const ALLOWED_PAYMENT_METHODS = ['card', 'upi', 'wallet', 'demo'] as const;

export function OPTIONS(request: Request) {
  return handleCorsOptions(request, ALLOWED_METHODS);
}

export async function POST(request: Request) {
  const originCheck = checkRequestOrigin(request);
  if (!originCheck.ok) {
    return jsonError('Invalid request origin.', 403);
  }

  try {
    const parsed = await parseJsonBody(request, 16384);
    if (!parsed.ok) {
      return jsonError(parsed.error, parsed.status, { allowedOrigin: originCheck.allowedOrigin });
    }

    if (hasUnexpectedFields(parsed.data, ALLOWED_POST_FIELDS)) {
      return jsonError('Unexpected fields in order request.', 400, {
        allowedOrigin: originCheck.allowedOrigin,
      });
    }

    if (isHoneypotTriggered(parsed.data)) {
      return jsonError('Invalid request.', 400, { allowedOrigin: originCheck.allowedOrigin });
    }

    const session = await getSessionFromCookies();
    let userId: string | null = null;
    let verifiedEmail: string | undefined;

    if (session) {
      const dbUser = await db.getUserById(session.id);
      if (dbUser && dbUser.email.toLowerCase() === session.email.toLowerCase()) {
        userId = dbUser.id;
        verifiedEmail = dbUser.email;
      }
    }

    // Require Turnstile verification for guest checkouts when configured
    if (!userId) {
      const turnstile = await verifyTurnstileToken(parsed.data.turnstileToken, getClientIp(request));
      if (!turnstile.ok) {
        return jsonError(turnstile.error || 'Verification failed.', 400, {
          allowedOrigin: originCheck.allowedOrigin,
        });
      }
    }

    // Validate shipping address
    const rawAddress = parsed.data.shipping_address;
    if (!rawAddress || typeof rawAddress !== 'object' || Array.isArray(rawAddress)) {
      return jsonError('Shipping address is required.', 400, {
        allowedOrigin: originCheck.allowedOrigin,
      });
    }
    const addrObj = rawAddress as Record<string, unknown>;
    if (hasUnexpectedFields(addrObj, ALLOWED_ADDRESS_FIELDS)) {
      return jsonError('Unexpected fields in shipping address.', 400, {
        allowedOrigin: originCheck.allowedOrigin,
      });
    }

    const name = sanitizeString(addrObj.name, { min: 2, max: 100 });
    const addressLine = sanitizeString(addrObj.address_line, { min: 5, max: 250 });
    const city = sanitizeString(addrObj.city, { min: 2, max: 80 });
    const state = sanitizeString(addrObj.state, { min: 2, max: 80 });
    const pincode = validatePincode(addrObj.pincode);
    const phone = validatePhone(addrObj.phone);
    const email = verifiedEmail ?? validateEmail(addrObj.email);

    if (!name || !addressLine || !city || !state || !pincode || !phone || !email) {
      return jsonError('Please provide valid shipping address details.', 400, {
        allowedOrigin: originCheck.allowedOrigin,
      });
    }

    const shippingAddress: Address = {
      name,
      address_line: addressLine,
      city,
      state,
      pincode,
      phone,
      email,
    };

    // Validate payment method selector (simulated demo only)
    const rawMethod =
      typeof parsed.data.payment_method === 'string' ? parsed.data.payment_method : 'demo';
    if (!(ALLOWED_PAYMENT_METHODS as readonly string[]).includes(rawMethod)) {
      return jsonError('Invalid payment method.', 400, { allowedOrigin: originCheck.allowedOrigin });
    }

    // Validate items list (deduplicate variant IDs)
    const rawItems = parsed.data.items;
    if (!Array.isArray(rawItems) || rawItems.length === 0 || rawItems.length > 25) {
      return jsonError('Order must contain between 1 and 25 items.', 400, {
        allowedOrigin: originCheck.allowedOrigin,
      });
    }

    const quantityByVariant = new Map<string, number>();
    for (const rawItem of rawItems) {
      if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) {
        return jsonError('Invalid item entry.', 400, { allowedOrigin: originCheck.allowedOrigin });
      }
      const itemObj = rawItem as Record<string, unknown>;
      if (hasUnexpectedFields(itemObj, ALLOWED_ITEM_FIELDS)) {
        return jsonError('Unexpected fields in order item.', 400, {
          allowedOrigin: originCheck.allowedOrigin,
        });
      }
      const variantId = validateIdParam(itemObj.product_variant_id);
      const quantity = validatePositiveNumber(itemObj.quantity, {
        min: 1,
        max: 20,
        integer: true,
      });
      if (!variantId || quantity === null) {
        return jsonError('Invalid product variant or quantity.', 400, {
          allowedOrigin: originCheck.allowedOrigin,
        });
      }
      const merged = (quantityByVariant.get(variantId) ?? 0) + quantity;
      if (merged > 20) {
        return jsonError('Maximum quantity per item is 20.', 400, {
          allowedOrigin: originCheck.allowedOrigin,
        });
      }
      quantityByVariant.set(variantId, merged);
    }

    // Recompute ALL prices, discounts, shipping, and total strictly from the database
    const serverItems: Array<{
      product_variant_id: string;
      quantity: number;
      price_at_purchase: number;
    }> = [];
    const kurtaUnitPrices: number[] = [];
    let subtotal = 0;

    for (const [variantId, quantity] of quantityByVariant.entries()) {
      const lookup = await db.getVariantWithProduct(variantId);
      if (!lookup || !lookup.product.is_active) {
        return jsonError('One or more selected items are unavailable.', 400, {
          allowedOrigin: originCheck.allowedOrigin,
        });
      }
      if (lookup.variant.stock_quantity < quantity) {
        return jsonError('One or more items do not have enough stock.', 409, {
          allowedOrigin: originCheck.allowedOrigin,
        });
      }

      const unitPrice =
        lookup.product.offer_price !== null ? lookup.product.offer_price : lookup.product.price;
      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        return jsonError('Product pricing error.', 500, {
          allowedOrigin: originCheck.allowedOrigin,
        });
      }

      subtotal += unitPrice * quantity;
      serverItems.push({
        product_variant_id: variantId,
        quantity,
        price_at_purchase: unitPrice,
      });

      if (lookup.product.category === 'Kurta Sets') {
        for (let i = 0; i < quantity; i++) {
          kurtaUnitPrices.push(unitPrice);
        }
      }
    }

    // Server-side Kurta Set combo offer: Buy Any 2 Kurta Sets @ 1500
    kurtaUnitPrices.sort((a, b) => b - a);
    let comboDiscount = 0;
    const pairsCount = Math.floor(kurtaUnitPrices.length / 2);
    for (let i = 0; i < pairsCount; i++) {
      const pairTotal = kurtaUnitPrices[i * 2] + kurtaUnitPrices[i * 2 + 1];
      if (pairTotal > 1500) {
        comboDiscount += pairTotal - 1500;
      }
    }

    const shippingFee = subtotal >= 1000 ? 0 : 99;
    const serverTotal = Math.max(0, subtotal - comboDiscount) + shippingFee;

    const newOrder = await db.createOrder(
      {
        user_id: userId,
        guest_email: userId ? undefined : email,
        guest_phone: userId ? undefined : phone,
        total_amount: serverTotal,
        discount_amount: comboDiscount,
        shipping_address: shippingAddress,
        // Never mark Paid without a verified server-side payment gateway webhook
        payment_status: 'Pending',
        payment_details: {
          method: 'Simulated Demo',
          transaction_id: generateSecureId('demo_tx'),
        },
      },
      serverItems
    );

    const response = jsonOk(
      { success: true, order: newOrder },
      { status: 201, allowedOrigin: originCheck.allowedOrigin }
    );

    // Issue a short-lived signed receipt cookie bound to this order ID (prevents IDOR on /checkout/success)
    try {
      const sig = await signReceiptToken(newOrder.id, getJwtSecret());
      response.cookies.set(RECEIPT_COOKIE_NAME, `${newOrder.id}.${sig}`, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60, // 1 hour
        path: '/checkout/success',
      });
    } catch {
      // If JWT_SECRET is not configured yet in preview, skip cookie (page still fails closed for unauthorized viewers)
    }

    return response;
  } catch (error) {
    if (error instanceof InsufficientStockError) {
      return jsonError(error.message, 409, { allowedOrigin: originCheck.allowedOrigin });
    }
    if (error instanceof NotFoundError) {
      return jsonError('One or more selected items were not found.', 404, {
        allowedOrigin: originCheck.allowedOrigin,
      });
    }
    safeLogError('POST /api/orders', error);
    return jsonError('Failed to place order.', 500, { allowedOrigin: originCheck.allowedOrigin });
  }
}

export async function GET() {
  try {
    const authResult = await requireAuth();
    if (!authResult.ok) return authResult.response;

    if (authResult.auth.user.role === 'admin') {
      const orders = await db.getOrders();
      return jsonOk({ success: true, orders });
    }

    const orders = await db.getOrdersByUserId(authResult.auth.user.id);
    return jsonOk({ success: true, orders });
  } catch (error) {
    safeLogError('GET /api/orders', error);
    return jsonError('Failed to retrieve orders.', 500);
  }
}
