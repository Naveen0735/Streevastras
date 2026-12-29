import { hashPassword, setAuthCookie, signJWT } from '@/lib/auth';
import { db } from '@/lib/db';
import {
  checkRequestOrigin,
  getClientIp,
  handleCorsOptions,
  hasUnexpectedFields,
  isHoneypotTriggered,
  jsonError,
  jsonOk,
  methodNotAllowed,
  parseJsonBody,
  safeLogError,
  sanitizeString,
  validateEmail,
  validatePhone,
  verifyTurnstileToken,
} from '@/lib/security';

const ALLOWED_METHODS = ['POST', 'OPTIONS'];
const ALLOWED_FIELDS = ['name', 'email', 'phone', 'password', 'turnstileToken', 'website'] as const;

export function OPTIONS(request: Request) {
  return handleCorsOptions(request, ALLOWED_METHODS);
}

export async function POST(request: Request) {
  const originCheck = checkRequestOrigin(request);
  if (!originCheck.ok) {
    return jsonError('Invalid request origin.', 403);
  }

  try {
    const parsed = await parseJsonBody(request, 4096);
    if (!parsed.ok) {
      return jsonError(parsed.error, parsed.status, { allowedOrigin: originCheck.allowedOrigin });
    }

    if (hasUnexpectedFields(parsed.data, ALLOWED_FIELDS)) {
      return jsonError('Unexpected fields in request.', 400, {
        allowedOrigin: originCheck.allowedOrigin,
      });
    }

    if (isHoneypotTriggered(parsed.data)) {
      return jsonError('Invalid request.', 400, { allowedOrigin: originCheck.allowedOrigin });
    }

    const turnstile = await verifyTurnstileToken(parsed.data.turnstileToken, getClientIp(request));
    if (!turnstile.ok) {
      return jsonError(turnstile.error || 'Verification failed.', 400, {
        allowedOrigin: originCheck.allowedOrigin,
      });
    }

    const name = sanitizeString(parsed.data.name, { min: 2, max: 100 });
    const email = validateEmail(parsed.data.email);
    const phone = validatePhone(parsed.data.phone);
    const password = typeof parsed.data.password === 'string' ? parsed.data.password : '';

    if (!name) {
      return jsonError('Please enter a valid full name (2-100 characters).', 400, {
        allowedOrigin: originCheck.allowedOrigin,
      });
    }
    if (!email) {
      return jsonError('Please enter a valid email address.', 400, {
        allowedOrigin: originCheck.allowedOrigin,
      });
    }
    if (!phone) {
      return jsonError('Please enter a valid phone number (10-15 digits).', 400, {
        allowedOrigin: originCheck.allowedOrigin,
      });
    }
    if (password.length < 10 || password.length > 128) {
      return jsonError('Password must be between 10 and 128 characters long.', 400, {
        allowedOrigin: originCheck.allowedOrigin,
      });
    }

    const existingUser = await db.getUserByEmail(email);
    if (existingUser) {
      return jsonError(
        'Unable to create account with these details. If you already registered, please sign in.',
        409,
        { allowedOrigin: originCheck.allowedOrigin }
      );
    }

    const hashedPassword = await hashPassword(password);

    const newUser = await db.createUser({
      name,
      email,
      phone,
      password_hash: hashedPassword,
      role: 'customer',
    });

    const token = await signJWT({
      id: newUser.id,
      email: newUser.email,
      name: newUser.name,
      role: 'customer',
    });

    const response = jsonOk(
      {
        success: true,
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          role: 'customer',
        },
      },
      { status: 201, allowedOrigin: originCheck.allowedOrigin }
    );

    setAuthCookie(response, token);
    return response;
  } catch (error) {
    safeLogError('POST /api/auth/signup', error);
    return jsonError('Unable to create account right now.', 500, {
      allowedOrigin: originCheck.allowedOrigin,
    });
  }
}

export function GET() {
  return methodNotAllowed(ALLOWED_METHODS);
}
