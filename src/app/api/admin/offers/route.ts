import { requireAdmin } from '@/lib/auth-guards';
import { db, NotFoundError } from '@/lib/db';
import {
  checkRequestOrigin,
  handleCorsOptions,
  hasUnexpectedFields,
  jsonError,
  jsonOk,
  parseJsonBody,
  safeLogError,
  sanitizeString,
  validateIdParam,
  validateIsoDate,
  validatePositiveNumber,
} from '@/lib/security';
import type { OfferBanner } from '@/lib/types';

const ALLOWED_METHODS = ['GET', 'PUT', 'OPTIONS'];
const ALLOWED_PUT_FIELDS = [
  'id',
  'title',
  'description',
  'is_active',
  'expires_at',
  'discount_percentage',
] as const;

export function OPTIONS(request: Request) {
  return handleCorsOptions(request, ALLOWED_METHODS);
}

export async function GET() {
  try {
    const authResult = await requireAdmin();
    if (!authResult.ok) return authResult.response;

    const offers = await db.getOffers();
    return jsonOk({ success: true, offers });
  } catch (error) {
    safeLogError('GET /api/admin/offers', error);
    return jsonError('Failed to retrieve offers.', 500);
  }
}

export async function PUT(request: Request) {
  const originCheck = checkRequestOrigin(request);
  if (!originCheck.ok) {
    return jsonError('Invalid request origin.', 403);
  }

  try {
    const authResult = await requireAdmin(originCheck.allowedOrigin);
    if (!authResult.ok) return authResult.response;

    const parsed = await parseJsonBody(request, 4096);
    if (!parsed.ok) {
      return jsonError(parsed.error, parsed.status, { allowedOrigin: originCheck.allowedOrigin });
    }

    if (hasUnexpectedFields(parsed.data, ALLOWED_PUT_FIELDS)) {
      return jsonError('Unexpected fields in request.', 400, {
        allowedOrigin: originCheck.allowedOrigin,
      });
    }

    const id = validateIdParam(parsed.data.id);
    if (!id) {
      return jsonError('Valid Offer ID is required.', 400, {
        allowedOrigin: originCheck.allowedOrigin,
      });
    }

    const updates: Partial<Omit<OfferBanner, 'id'>> = {};

    if (parsed.data.title !== undefined) {
      const title = sanitizeString(parsed.data.title, { min: 2, max: 100 });
      if (!title) return jsonError('Invalid offer title.', 400, { allowedOrigin: originCheck.allowedOrigin });
      updates.title = title;
    }

    if (parsed.data.description !== undefined) {
      const description = sanitizeString(parsed.data.description, {
        min: 2,
        max: 500,
        allowNewlines: true,
      });
      if (!description) {
        return jsonError('Invalid offer description.', 400, { allowedOrigin: originCheck.allowedOrigin });
      }
      updates.description = description;
    }

    if (parsed.data.is_active !== undefined) {
      if (typeof parsed.data.is_active !== 'boolean') {
        return jsonError('Invalid is_active flag.', 400, { allowedOrigin: originCheck.allowedOrigin });
      }
      updates.is_active = parsed.data.is_active;
    }

    if (parsed.data.expires_at !== undefined) {
      const expiresAt = validateIsoDate(parsed.data.expires_at);
      if (!expiresAt) {
        return jsonError('Invalid expiration date.', 400, { allowedOrigin: originCheck.allowedOrigin });
      }
      updates.expires_at = expiresAt;
    }

    if (parsed.data.discount_percentage !== undefined) {
      const pct = validatePositiveNumber(parsed.data.discount_percentage, {
        min: 1,
        max: 90,
        integer: true,
      });
      if (pct === null) {
        return jsonError('Discount percentage must be an integer between 1 and 90.', 400, {
          allowedOrigin: originCheck.allowedOrigin,
        });
      }
      updates.discount_percentage = pct;
    }

    const updated = await db.updateOffer(id, updates);
    return jsonOk({ success: true, offer: updated }, { allowedOrigin: originCheck.allowedOrigin });
  } catch (error) {
    if (error instanceof NotFoundError) {
      return jsonError('Offer not found.', 404, { allowedOrigin: originCheck.allowedOrigin });
    }
    safeLogError('PUT /api/admin/offers', error);
    return jsonError('Failed to update offer.', 500, {
      allowedOrigin: originCheck.allowedOrigin,
    });
  }
}
