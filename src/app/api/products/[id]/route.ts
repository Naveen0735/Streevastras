import { requireAdmin } from '@/lib/auth-guards';
import { db, NotFoundError } from '@/lib/db';
import {
  checkRequestOrigin,
  handleCorsOptions,
  hasUnexpectedFields,
  jsonError,
  jsonOk,
  methodNotAllowed,
  parseJsonBody,
  safeLogError,
  sanitizeString,
  validateHexColor,
  validateIdParam,
  validatePositiveNumber,
  validateSafeImageUrl,
} from '@/lib/security';
import type { Product } from '@/lib/types';

interface RouteParams {
  params: Promise<{ id: string }>;
}

const ALLOWED_METHODS = ['PUT', 'DELETE', 'OPTIONS'];
const ALLOWED_CATEGORIES: ReadonlyArray<Product['category']> = ['Kurta Sets', 'Sarees', 'Dupattas'];
const ALLOWED_SIZES = ['S', 'M', 'L', 'XL', 'XXL', 'FS'] as const;

export function OPTIONS(request: Request) {
  return handleCorsOptions(request, ALLOWED_METHODS);
}

// Protected PUT: admin edits product
export async function PUT(request: Request, { params }: RouteParams) {
  const originCheck = checkRequestOrigin(request);
  if (!originCheck.ok) {
    return jsonError('Invalid request origin.', 403);
  }

  try {
    const authResult = await requireAdmin(originCheck.allowedOrigin);
    if (!authResult.ok) return authResult.response;

    const { id: rawId } = await params;
    const id = validateIdParam(rawId);
    if (!id) {
      return jsonError('Invalid product ID.', 400, { allowedOrigin: originCheck.allowedOrigin });
    }

    const parsed = await parseJsonBody(request, 32768);
    if (!parsed.ok) {
      return jsonError(parsed.error, parsed.status, { allowedOrigin: originCheck.allowedOrigin });
    }

    if (hasUnexpectedFields(parsed.data, ['product', 'variants', 'images'])) {
      return jsonError('Unexpected fields in request.', 400, {
        allowedOrigin: originCheck.allowedOrigin,
      });
    }

    const cleanProduct: Partial<Omit<Product, 'id' | 'created_at' | 'variants' | 'images'>> = {};
    if (parsed.data.product !== undefined) {
      if (
        !parsed.data.product ||
        typeof parsed.data.product !== 'object' ||
        Array.isArray(parsed.data.product)
      ) {
        return jsonError('Invalid product object.', 400, {
          allowedOrigin: originCheck.allowedOrigin,
        });
      }
      const pObj = parsed.data.product as Record<string, unknown>;
      if (
        hasUnexpectedFields(pObj, [
          'name',
          'description',
          'category',
          'fabric',
          'price',
          'offer_price',
          'set_contents',
          'is_active',
        ])
      ) {
        return jsonError('Unexpected fields in product.', 400, {
          allowedOrigin: originCheck.allowedOrigin,
        });
      }

      if (pObj.name !== undefined) {
        const name = sanitizeString(pObj.name, { min: 2, max: 120 });
        if (!name) return jsonError('Invalid product name.', 400, { allowedOrigin: originCheck.allowedOrigin });
        cleanProduct.name = name;
      }
      if (pObj.description !== undefined) {
        const desc = sanitizeString(pObj.description, { min: 5, max: 2000, allowNewlines: true });
        if (!desc) return jsonError('Invalid description.', 400, { allowedOrigin: originCheck.allowedOrigin });
        cleanProduct.description = desc;
      }
      if (pObj.category !== undefined) {
        if (
          typeof pObj.category !== 'string' ||
          !(ALLOWED_CATEGORIES as readonly string[]).includes(pObj.category)
        ) {
          return jsonError('Invalid category.', 400, { allowedOrigin: originCheck.allowedOrigin });
        }
        cleanProduct.category = pObj.category as Product['category'];
      }
      if (pObj.fabric !== undefined) {
        const fabric = sanitizeString(pObj.fabric, { min: 2, max: 80 });
        if (!fabric) return jsonError('Invalid fabric.', 400, { allowedOrigin: originCheck.allowedOrigin });
        cleanProduct.fabric = fabric;
      }
      if (pObj.price !== undefined) {
        const price = validatePositiveNumber(pObj.price, { min: 1, max: 500000 });
        if (price === null) return jsonError('Invalid price.', 400, { allowedOrigin: originCheck.allowedOrigin });
        cleanProduct.price = price;
      }
      if (pObj.offer_price !== undefined) {
        if (pObj.offer_price === null || pObj.offer_price === '') {
          cleanProduct.offer_price = null;
        } else {
          const offerPrice = validatePositiveNumber(pObj.offer_price, { min: 1, max: 500000 });
          if (offerPrice === null) {
            return jsonError('Invalid offer price.', 400, { allowedOrigin: originCheck.allowedOrigin });
          }
          cleanProduct.offer_price = offerPrice;
        }
      }
      if (pObj.set_contents !== undefined) {
        const sc = sanitizeString(pObj.set_contents, { min: 2, max: 200 });
        if (!sc) return jsonError('Invalid set contents.', 400, { allowedOrigin: originCheck.allowedOrigin });
        cleanProduct.set_contents = sc;
      }
      if (pObj.is_active !== undefined) {
        if (typeof pObj.is_active !== 'boolean') {
          return jsonError('Invalid is_active flag.', 400, { allowedOrigin: originCheck.allowedOrigin });
        }
        cleanProduct.is_active = pObj.is_active;
      }
    }

    let cleanVariants:
      | Array<{ id?: string; size: string; color: string; color_code: string; stock_quantity: number }>
      | undefined;
    if (parsed.data.variants !== undefined) {
      if (!Array.isArray(parsed.data.variants) || parsed.data.variants.length > 50) {
        return jsonError('Invalid variants list.', 400, { allowedOrigin: originCheck.allowedOrigin });
      }
      cleanVariants = [];
      for (const rv of parsed.data.variants) {
        if (!rv || typeof rv !== 'object' || Array.isArray(rv)) {
          return jsonError('Invalid variant entry.', 400, { allowedOrigin: originCheck.allowedOrigin });
        }
        const vObj = rv as Record<string, unknown>;
        const variantId = vObj.id !== undefined ? validateIdParam(vObj.id) ?? undefined : undefined;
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
        cleanVariants.push({
          id: variantId,
          size,
          color,
          color_code: colorCode,
          stock_quantity: stockQuantity,
        });
      }
    }

    let cleanImages: Array<{ id?: string; image_url: string; sort_order: number }> | undefined;
    if (parsed.data.images !== undefined) {
      if (!Array.isArray(parsed.data.images) || parsed.data.images.length > 20) {
        return jsonError('Invalid images list.', 400, { allowedOrigin: originCheck.allowedOrigin });
      }
      cleanImages = [];
      for (const ri of parsed.data.images) {
        if (!ri || typeof ri !== 'object' || Array.isArray(ri)) {
          return jsonError('Invalid image entry.', 400, { allowedOrigin: originCheck.allowedOrigin });
        }
        const iObj = ri as Record<string, unknown>;
        const imageId = iObj.id !== undefined ? validateIdParam(iObj.id) ?? undefined : undefined;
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
        cleanImages.push({ id: imageId, image_url: imageUrl, sort_order: sortOrder });
      }
    }

    const updated = await db.updateProduct(id, cleanProduct, cleanVariants, cleanImages);
    return jsonOk({ success: true, product: updated }, { allowedOrigin: originCheck.allowedOrigin });
  } catch (error) {
    if (error instanceof NotFoundError) {
      return jsonError('Product not found.', 404, { allowedOrigin: originCheck.allowedOrigin });
    }
    safeLogError('PUT /api/products/[id]', error);
    return jsonError('Failed to update product.', 500, {
      allowedOrigin: originCheck.allowedOrigin,
    });
  }
}

// Protected DELETE: deactivate product
export async function DELETE(request: Request, { params }: RouteParams) {
  const originCheck = checkRequestOrigin(request);
  if (!originCheck.ok) {
    return jsonError('Invalid request origin.', 403);
  }

  try {
    const authResult = await requireAdmin(originCheck.allowedOrigin);
    if (!authResult.ok) return authResult.response;

    const { id: rawId } = await params;
    const id = validateIdParam(rawId);
    if (!id) {
      return jsonError('Invalid product ID.', 400, { allowedOrigin: originCheck.allowedOrigin });
    }

    const success = await db.deleteProduct(id);
    if (!success) {
      return jsonError('Product not found.', 404, { allowedOrigin: originCheck.allowedOrigin });
    }
    return jsonOk({ success }, { allowedOrigin: originCheck.allowedOrigin });
  } catch (error) {
    safeLogError('DELETE /api/products/[id]', error);
    return jsonError('Failed to delete product.', 500, {
      allowedOrigin: originCheck.allowedOrigin,
    });
  }
}

export function GET() {
  return methodNotAllowed(ALLOWED_METHODS);
}
