import { NextResponse } from 'next/server';

const PRODUCTION_ORIGIN = 'https://streevastras.vercel.app';
const DEFAULT_MAX_JSON_BYTES = 32 * 1024; // 32 KB

export function getAllowedOrigins(): Set<string> {
  const origins = new Set<string>([PRODUCTION_ORIGIN]);

  if (process.env.NEXT_PUBLIC_SITE_URL) {
    try {
      origins.add(new URL(process.env.NEXT_PUBLIC_SITE_URL).origin);
    } catch {
      // Ignore malformed env value
    }
  }

  if (process.env.VERCEL_URL) {
    origins.add(`https://${process.env.VERCEL_URL}`);
  }

  if (process.env.VERCEL_BRANCH_URL) {
    origins.add(`https://${process.env.VERCEL_BRANCH_URL}`);
  }

  if (process.env.NODE_ENV !== 'production') {
    origins.add('http://localhost:3000');
    origins.add('http://127.0.0.1:3000');
  }

  return origins;
}

export function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false;
  return getAllowedOrigins().has(origin);
}

/**
 * Verifies same-origin for state-changing requests (CSRF mitigation).
 * Allows server-to-server calls without browser Origin/Referer only when
 * Sec-Fetch-Site is also absent? Actually, for browser cookie-auth APIs,
 * rejecting cross-site Sec-Fetch-Site and mismatched Origin/Referer blocks CSRF.
 */
export function checkRequestOrigin(request: Request): { ok: boolean; allowedOrigin: string | null } {
  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');
  const fetchSite = request.headers.get('sec-fetch-site');

  if (fetchSite && fetchSite === 'cross-site') {
    return { ok: false, allowedOrigin: null };
  }

  if (origin) {
    if (!isAllowedOrigin(origin)) {
      return { ok: false, allowedOrigin: null };
    }
    return { ok: true, allowedOrigin: origin };
  }

  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (!isAllowedOrigin(refOrigin)) {
        return { ok: false, allowedOrigin: null };
      }
      return { ok: true, allowedOrigin: refOrigin };
    } catch {
      return { ok: false, allowedOrigin: null };
    }
  }

  // Same-origin non-fetch requests or same-origin tools without Origin/Referer
  // In production, if Sec-Fetch-Site is present and not same-origin/same-site/none, reject
  if (fetchSite && !['same-origin', 'none'].includes(fetchSite)) {
    return { ok: false, allowedOrigin: null };
  }

  // Require Origin or Referer for browser state-changing requests in production
  if (process.env.NODE_ENV === 'production') {
    const reqUrl = new URL(request.url);
    const hostHeader = request.headers.get('host');
    // Allow direct curl/health tests only if explicitly matching host? No — fail closed if Origin & Referer missing on state change!
    if (hostHeader && reqUrl.host === hostHeader && fetchSite === 'same-origin') {
      return { ok: true, allowedOrigin: reqUrl.origin };
    }
    return { ok: false, allowedOrigin: null };
  }

  return { ok: true, allowedOrigin: null };
}

export function applyApiSecurityHeaders(
  response: NextResponse,
  options?: { allowedOrigin?: string | null; cacheControl?: string }
): NextResponse {
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Cache-Control', options?.cacheControl ?? 'no-store, private');
  response.headers.set('Pragma', 'no-cache');

  if (options?.allowedOrigin && isAllowedOrigin(options.allowedOrigin)) {
    response.headers.set('Access-Control-Allow-Origin', options.allowedOrigin);
    response.headers.set('Access-Control-Allow-Credentials', 'true');
    response.headers.set('Vary', 'Origin');
  }

  return response;
}

export function jsonError(
  message: string,
  status: number,
  options?: { allowedOrigin?: string | null; headers?: Record<string, string> }
): NextResponse {
  const res = NextResponse.json({ error: message }, { status });
  if (options?.headers) {
    for (const [k, v] of Object.entries(options.headers)) {
      res.headers.set(k, v);
    }
  }
  return applyApiSecurityHeaders(res, { allowedOrigin: options?.allowedOrigin });
}

export function jsonOk(
  data: Record<string, unknown>,
  options?: { status?: number; allowedOrigin?: string | null; cacheControl?: string }
): NextResponse {
  const res = NextResponse.json(data, { status: options?.status ?? 200 });
  return applyApiSecurityHeaders(res, {
    allowedOrigin: options?.allowedOrigin,
    cacheControl: options?.cacheControl,
  });
}

export function methodNotAllowed(allowedMethods: string[]): NextResponse {
  return jsonError('Method not allowed', 405, {
    headers: { Allow: allowedMethods.join(', ') },
  });
}

export function handleCorsOptions(request: Request, allowedMethods: string[]): NextResponse {
  const origin = request.headers.get('origin');
  if (!origin || !isAllowedOrigin(origin)) {
    return jsonError('Origin not allowed', 403);
  }
  const res = new NextResponse(null, { status: 204 });
  res.headers.set('Access-Control-Allow-Origin', origin);
  res.headers.set('Access-Control-Allow-Credentials', 'true');
  res.headers.set('Access-Control-Allow-Methods', allowedMethods.join(', '));
  res.headers.set('Access-Control-Allow-Headers', 'Content-Type');
  res.headers.set('Access-Control-Max-Age', '600');
  res.headers.set('Vary', 'Origin');
  res.headers.set('X-Content-Type-Options', 'nosniff');
  return res;
}

/**
 * Safely parses a JSON request body while enforcing Content-Type and byte size limits.
 */
export async function parseJsonBody(
  request: Request,
  maxBytes: number = DEFAULT_MAX_JSON_BYTES
): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; error: string; status: number }> {
  const contentType = request.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return { ok: false, error: 'Content-Type must be application/json.', status: 415 };
  }

  const contentLength = request.headers.get('content-length');
  if (contentLength && Number(contentLength) > maxBytes) {
    return { ok: false, error: 'Request payload is too large.', status: 413 };
  }

  try {
    const text = await request.text();
    if (text.length === 0) {
      return { ok: false, error: 'Request body is required.', status: 400 };
    }
    const byteLength = new TextEncoder().encode(text).byteLength;
    if (byteLength > maxBytes) {
      return { ok: false, error: 'Request payload is too large.', status: 413 };
    }
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Request body must be a JSON object.', status: 400 };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, error: 'Invalid JSON payload.', status: 400 };
  }
}

export function hasControlCharsOrNewlines(value: string): boolean {
  return /[\r\n\0]/.test(value);
}

export function stripControlChars(value: string): string {
  return value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').trim();
}

export function sanitizeString(
  value: unknown,
  options: { min?: number; max: number; allowNewlines?: boolean }
): string | null {
  if (typeof value !== 'string') return null;
  const cleaned = options.allowNewlines
    ? stripControlChars(value)
    : stripControlChars(value).replace(/[\r\n]+/g, ' ');
  if (options.min !== undefined && cleaned.length < options.min) return null;
  if (cleaned.length > options.max) return null;
  return cleaned;
}

export function validateEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  if (hasControlCharsOrNewlines(value)) return null;
  const email = value.trim().toLowerCase();
  if (email.length < 5 || email.length > 254) return null;
  // Simple, ReDoS-safe email check
  if (!/^[^\s@<>()[\]\\.,;:"]+@[^\s@<>()[\]\\.,;:"]+\.[^\s@<>()[\]\\.,;:"]{2,}$/.test(email)) {
    return null;
  }
  return email;
}

export function validatePhone(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  if (hasControlCharsOrNewlines(value)) return null;
  const digits = value.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return null;
  return digits;
}

export function validatePincode(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const digits = value.trim();
  if (!/^\d{6}$/.test(digits)) return null;
  return digits;
}

export function validatePositiveNumber(
  value: unknown,
  options: { min?: number; max: number; integer?: boolean }
): number | null {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  if (options.integer && !Number.isInteger(num)) return null;
  if (options.min !== undefined && num < options.min) return null;
  if (num > options.max) return null;
  return num;
}

/**
 * Validates product image URLs: only relative paths starting with single '/'
 * or https:// URLs without control characters.
 */
export function validateSafeImageUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 500 || hasControlCharsOrNewlines(trimmed)) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function validateHexColor(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!/^#[0-9a-fA-F]{6}$/.test(trimmed)) return null;
  return trimmed;
}

export function validateIsoDate(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

export function validateIdParam(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(trimmed)) return null;
  return trimmed;
}

export function hasUnexpectedFields(
  obj: Record<string, unknown>,
  allowedFields: readonly string[]
): boolean {
  const allowed = new Set(allowedFields);
  return Object.keys(obj).some((key) => !allowed.has(key));
}

export function isHoneypotTriggered(body: Record<string, unknown>): boolean {
  const val = body.website ?? body.company_url;
  return typeof val === 'string' && val.trim().length > 0;
}

export function getClientIp(request: Request): string | null {
  const vercelIp = request.headers.get('x-vercel-forwarded-for');
  if (vercelIp) return vercelIp.split(',')[0].trim();
  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp.trim();
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return null;
}

export function generateSecureId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '')}`;
}

export async function verifyTurnstileToken(
  token: unknown,
  remoteIp: string | null
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY;

  if (!secretKey) {
    // Allow forms to operate until the site owner configures Turnstile keys in Vercel.
    return { ok: true, skipped: true };
  }

  if (typeof token !== 'string' || token.trim().length === 0 || token.length > 2048) {
    return { ok: false, error: 'Please complete the human verification check.' };
  }

  try {
    const formData = new URLSearchParams();
    formData.append('secret', secretKey);
    formData.append('response', token.trim());
    if (remoteIp) {
      formData.append('remoteip', remoteIp);
    }

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData.toString(),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return { ok: false, error: 'Verification service unavailable. Please try again.' };
    }

    const outcome = (await res.json()) as { success?: boolean };
    if (outcome.success !== true) {
      return { ok: false, error: 'Verification failed. Please try again.' };
    }

    return { ok: true };
  } catch {
    return { ok: false, error: 'Verification timed out. Please try again.' };
  }
}

export function safeLogError(context: string, error: unknown): void {
  const message =
    error instanceof Error ? error.message.replace(/[\r\n]/g, ' ').slice(0, 300) : 'Unknown error';
  console.error(`[${context}] ${message}`);
}

/**
 * Generates an HMAC-SHA256 receipt token bound to an order ID so guest users
 * can view only their own order confirmation page (prevents IDOR).
 */
export async function signReceiptToken(orderId: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(`receipt:${orderId}`));
  const bytes = new Uint8Array(sig);
  const bin = Array.from(bytes, (b) => String.fromCharCode(b)).join('');
  return btoa(bin).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

export async function verifyReceiptToken(
  orderId: string,
  token: string,
  secret: string
): Promise<boolean> {
  try {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );
    let b64 = token.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const bin = atob(b64);
    const sigBytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return await crypto.subtle.verify('HMAC', key, sigBytes, encoder.encode(`receipt:${orderId}`));
  } catch {
    return false;
  }
}
