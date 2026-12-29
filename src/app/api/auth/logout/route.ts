import { clearAuthCookie, RECEIPT_COOKIE_NAME } from '@/lib/auth';
import {
  checkRequestOrigin,
  handleCorsOptions,
  jsonError,
  jsonOk,
  methodNotAllowed,
} from '@/lib/security';

const ALLOWED_METHODS = ['POST', 'OPTIONS'];

export function OPTIONS(request: Request) {
  return handleCorsOptions(request, ALLOWED_METHODS);
}

export function POST(request: Request) {
  const originCheck = checkRequestOrigin(request);
  if (!originCheck.ok) {
    return jsonError('Invalid request origin.', 403);
  }

  const response = jsonOk(
    { success: true, message: 'Logged out successfully' },
    { allowedOrigin: originCheck.allowedOrigin }
  );

  clearAuthCookie(response);
  response.cookies.set(RECEIPT_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    expires: new Date(0),
    path: '/',
  });

  return response;
}

export function GET() {
  return methodNotAllowed(ALLOWED_METHODS);
}
