import { requireAuth } from '@/lib/auth-guards';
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
  validatePhone,
} from '@/lib/security';

const ALLOWED_METHODS = ['GET', 'PUT', 'OPTIONS'];
const ALLOWED_PUT_FIELDS = ['name', 'phone'] as const;

export function OPTIONS(request: Request) {
  return handleCorsOptions(request, ALLOWED_METHODS);
}

export async function GET() {
  try {
    const authResult = await requireAuth();
    if (!authResult.ok) return authResult.response;

    return jsonOk({ success: true, user: authResult.auth.user });
  } catch (error) {
    safeLogError('GET /api/auth/me', error);
    return jsonError('Internal Server Error', 500);
  }
}

export async function PUT(request: Request) {
  const originCheck = checkRequestOrigin(request);
  if (!originCheck.ok) {
    return jsonError('Invalid request origin.', 403);
  }

  try {
    const authResult = await requireAuth(originCheck.allowedOrigin);
    if (!authResult.ok) return authResult.response;

    const parsed = await parseJsonBody(request, 2048);
    if (!parsed.ok) {
      return jsonError(parsed.error, parsed.status, { allowedOrigin: originCheck.allowedOrigin });
    }

    if (hasUnexpectedFields(parsed.data, ALLOWED_PUT_FIELDS)) {
      return jsonError('Unexpected fields in request.', 400, {
        allowedOrigin: originCheck.allowedOrigin,
      });
    }

    const name = sanitizeString(parsed.data.name, { min: 2, max: 100 });
    const phone = validatePhone(parsed.data.phone);

    if (!name || !phone) {
      return jsonError('Please provide a valid name (2-100 chars) and phone number.', 400, {
        allowedOrigin: originCheck.allowedOrigin,
      });
    }

    const updatedUser = await db.updateUserProfile(authResult.auth.user.id, { name, phone });

    return jsonOk(
      {
        success: true,
        user: {
          id: updatedUser.id,
          name: updatedUser.name,
          email: updatedUser.email,
          phone: updatedUser.phone,
          role: updatedUser.role,
        },
      },
      { allowedOrigin: originCheck.allowedOrigin }
    );
  } catch (error) {
    safeLogError('PUT /api/auth/me', error);
    return jsonError('Unable to update profile right now.', 500, {
      allowedOrigin: originCheck.allowedOrigin,
    });
  }
}
