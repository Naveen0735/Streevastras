import { getSessionFromCookies } from '@/lib/auth';
import { requireAdmin } from '@/lib/auth-guards';
import { db } from '@/lib/db';
import {
  checkRequestOrigin,
  handleCorsOptions,
  hasUnexpectedFields,
  jsonError,
  jsonOk,
  parseJsonBody,
  safeLogError,
  sanitizeString,
  validateHexColor,
  validatePositiveNumber,
  validateSafeImageUrl,
} from '@/lib/security';
import type { Product } from '@/lib/types';

const ALLOWED_METHODS = ['GET', 'POST', 'OPTIONS'];
const ALLOWED_CATEGORIES: ReadonlyArray<Product['category']> = ['Kurta Sets', 'Sarees', 'Dupattas'];
const ALLOWED_SIZES = ['S', 'M', 'L', 'XL', 'XXL', 'FS'] as const;

export function OPTIONS(request: Request) {
  return handleCorsOptions(request, ALLOWED_METHODS);
}

// Public GET: returns active products (all products for authenticated admin)
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawCategory = searchParams.get('category');
    const rawQuery = searchParams.get('q');

    let category: string | undefined;
    if (rawCategory) {
      if (!(ALLOWED_CATEGORIES as readonly string[]).includes(rawCategory)) {
        return jsonError('Invalid category filter.', 400);
      }
      category = rawCategory;
    }

    const query = rawQuery ? sanitizeString(rawQuery, { max: 100 }) ?? undefined : undefined;

    const products = await db.getProducts({ category, query });

    // Only admins see deactivated products
    let isAdmin = false;
    try {
      const session = await getSessionFromCookies();
      if (session && session.role === 'admin') {
        const dbUser = await db.getUserById(session.id);
        isAdmin = dbUser?.role === 'admin';
      }
    } catch {
      isAdmin = false;
    }

    const visibleProducts = isAdmin ? products : products.filter((p) => p.is_active);
    return jsonOk(
      { success: true, products: visibleProducts },
      { cacheControl: isAdmin ? 'no-store, private' : 'public, max-age=60, s-maxage=60' }
    );
  } catch (error) {
    safeLogError('GET /api/products', error);
    return jsonError('Failed to retrieve products.', 500);
  }
}

// Protected POST: admin creates new product
export async function POST(request: Request) {
  const originCheck = checkRequestOrigin(request);
  if (!originCheck.ok) {
    return jsonError('Invalid request origin.', 403);
  }

  try {
    const authResult = await requireAdmin(originCheck.allowedOrigin);
    if (!authResult.ok) return authResult.response;

    const parsed = await parseJsonBody(request, 32768);
    if (!parsed.ok) {
      return jsonError(parsed.error, parsed.status, { allowedOrigin: originCheck.allowedOrigin });
    }

    if (hasUnexpectedFields(parsed.data, ['product', 'variants', 'images'])) {
      return jsonError('Unexpected fields in request.', 400, {
        allowedOrigin: originCheck.allowedOrigin,
      });
    }

    const rawProduct = parsed.data.product;
    if (!rawProduct || typeof rawProduct !== 'object' || Array.isArray(rawProduct)) {
      return jsonError('Invalid product details.', 400, { allowedOrigin: originCheck.allowedOrigin });
    }
    const pObj = rawProduct as Record<string, unknown>;
    if (
      hasUnexpectedFields(pObj, [
        'name',
        'description',
        'category',
        'fabric',
        'price',
        'offer_price',
        'set_contents',
      ])
    ) {
      return jsonError('Unexpected fields in product.', 400, {
        allowedOrigin: originCheck.allowedOrigin,
      });
    }

    const name = sanitizeString(pObj.name, { min: 2, max: 120 });
    const description = sanitizeString(pObj.description, { min: 5, max: 2000, allowNewlines: true });
    const category = pObj.category;
    const fabric = sanitizeString(pObj.fabric, { min: 2, max: 80 });
    const price = validatePositiveNumber(pObj.price, { min: 1, max: 500000 });
    const offerPrice =
      pObj.offer_price === null || pObj.offer_price === undefined || pObj.offer_price === ''
        ? null
        : validatePositiveNumber(pObj.offer_price, { min: 1, max: 500000 });
    const setContents = sanitizeString(pObj.set_contents, { min: 2, max: 200 });

    if (
      !name ||
      !description ||
      typeof category !== 'string' ||
      !(ALLOWED_CATEGORIES as readonly string[]).includes(category) ||
      !fabric ||
      price === null ||
      (pObj.offer_price !== null &&
        pObj.offer_price !== undefined &&
        pObj.offer_price !== '' &&
        offerPrice === null) ||
      !setContents
    ) {
      return jsonError('Invalid product details.', 400, { allowedOrigin: originCheck.allowedOrigin });
    }

    if (offerPrice !== null && offerPrice > price) {
      return jsonError('Offer price cannot exceed regular price.', 400, {
        allowedOrigin: originCheck.allowedOrigin,
      });
    }

    // Validate variants
    const rawVariants = Array.isArray(parsed.data.variants) ? parsed.data.variants : [];
    if (rawVariants.length > 50) {
      return jsonError('Too many variants.', 400, { allowedOrigin: originCheck.allowedOrigin });
    }
    const cleanVariants = [];
    for (const rv of rawVariants) {
      if (!rv || typeof rv !== 'object' || Array.isArray(rv)) {
        return jsonError('Invalid variant entry.', 400, { allowedOrigin: originCheck.allowedOrigin });
      }
      const vObj = rv as Record<string, unknown>;
      const size = vObj.size;
      const color = sanitizeString(vObj.color, { min: 1, max: 50 });
      const colorCode = validateHexColor(vObj.color_code);
      const stockQuantity = validatePositiveNumber(vObj.stock_quantity, {
        min: 0,
        max: 100000,
        integer: true,
      });
      if (
        typeof size !== 'string' ||
        !(ALLOWED_SIZES as readonly string[]).includes(size) ||
        !color ||
        !colorCode ||
        stockQuantity === null
      ) {
        return jsonError('Invalid product variant details.', 400, {
          allowedOrigin: originCheck.allowedOrigin,
        });
      }
      cleanVariants.push({ size, color, color_code: colorCode, stock_quantity: stockQuantity });
    }

    // Validate images
    const rawImages = Array.isArray(parsed.data.images) ? parsed.data.images : [];
    if (rawImages.length > 20) {
      return jsonError('Too many images.', 400, { allowedOrigin: originCheck.allowedOrigin });
    }
    const cleanImages = [];
    for (const ri of rawImages) {
      if (!ri || typeof ri !== 'object' || Array.isArray(ri)) {
        return jsonError('Invalid image entry.', 400, { allowedOrigin: originCheck.allowedOrigin });
      }
      const iObj = ri as Record<string, unknown>;
      const imageUrl = validateSafeImageUrl(iObj.image_url);
      const sortOrder = validatePositiveNumber(iObj.sort_order ?? 1, {
        min: 1,
        max: 100,
        integer: true,
      });
      if (!imageUrl || sortOrder === null) {
        return jsonError('Image URLs must be relative paths or https:// URLs.', 400, {
          allowedOrigin: originCheck.allowedOrigin,
        });
      }
      cleanImages.push({ image_url: imageUrl, sort_order: sortOrder });
    }

    const newProduct = await db.createProduct(
      {
        name,
        description,
        category: category as Product['category'],
        fabric,
        price,
        offer_price: offerPrice,
        set_contents: setContents,
      },
      cleanVariants,
      cleanImages
    );

    return jsonOk(
      { success: true, product: newProduct },
      { status: 201, allowedOrigin: originCheck.allowedOrigin }
    );
  } catch (error) {
    safeLogError('POST /api/products', error);
    return jsonError('Failed to create product.', 500, {
      allowedOrigin: originCheck.allowedOrigin,
    });
  }
}
