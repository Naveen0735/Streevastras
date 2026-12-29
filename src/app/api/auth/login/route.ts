import { comparePassword, setAuthCookie, signJWT } from '@/lib/auth';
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
  validateEmail,
  verifyTurnstileToken,
} from '@/lib/security';

const ALLOWED_METHODS = ['POST', 'OPTIONS'];
const ALLOWED_FIELDS = ['email', 'password', 'turnstileToken', 'website'] as const;
// Valid bcrypt cost-12 hash of a random unguessable string used to equalize timing when user is absent
const DUMMY_BCRYPT_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO7e9v5hG7p7q6lV8G9Q0r1s2t3u4v5w6';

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

    const email = validateEmail(parsed.data.email);
    const password = typeof parsed.data.password === 'string' ? parsed.data.password : '';

    if (!email || !password || password.length > 128) {
      return jsonError('Invalid email or password.', 401, {
        allowedOrigin: originCheck.allowedOrigin,
      });
    }

    const user = await db.getUserByEmail(email);
    const hashToCompare = user ? user.password_hash : DUMMY_BCRYPT_HASH;
    const isMatch = await comparePassword(password, hashToCompare);

    if (!user || !isMatch) {
      return jsonError('Invalid email or password.', 401, {
        allowedOrigin: originCheck.allowedOrigin,
      });
    }

    const token = await signJWT({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    const response = jsonOk(
      {
        success: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
      { allowedOrigin: originCheck.allowedOrigin }
    );

    setAuthCookie(response, token);
    return response;
  } catch (error) {
    safeLogError('POST /api/auth/login', error);
    return jsonError('Unable to sign in right now.', 500, {
      allowedOrigin: originCheck.allowedOrigin,
    });
  }
}

export function GET() {
  return methodNotAllowed(ALLOWED_METHODS);
}
