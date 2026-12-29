import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const JWT_ISSUER = 'streevastras';
const JWT_AUDIENCE = 'streevastras-web';
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const BCRYPT_ROUNDS = 12;
const MIN_SECRET_LENGTH = 32;

const encoder = new TextEncoder();

export interface SessionPayload {
  id: string;
  email: string;
  name: string;
  role: 'customer' | 'admin';
  iss?: string;
  aud?: string;
  iat?: number;
  exp?: number;
}

export const AUTH_COOKIE_NAME = 'token';
export const RECEIPT_COOKIE_NAME = 'sv_receipt';

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET environment variable must be set and at least ${MIN_SECRET_LENGTH} characters long.`
    );
  }
  return secret;
}

async function getCryptoKey(): Promise<CryptoKey> {
  const rawKey = encoder.encode(getJwtSecret());
  return await crypto.subtle.importKey(
    'raw',
    rawKey,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

function base64urlEncodeString(str: string): string {
  const bytes = encoder.encode(str);
  const binString = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  return btoa(binString).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function base64urlEncodeBytes(bytes: Uint8Array): string {
  const binString = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  return btoa(binString).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function base64urlDecodeToBytes(str: string): Uint8Array {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) {
    base64 += '=';
  }
  const binString = atob(base64);
  return Uint8Array.from(binString, (char) => char.charCodeAt(0));
}

function base64urlDecodeToString(str: string): string {
  return new TextDecoder().decode(base64urlDecodeToBytes(str));
}

export async function signJWT(payload: Omit<SessionPayload, 'iss' | 'aud' | 'iat' | 'exp'>): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'HS256', typ: 'JWT' };
  const fullPayload: SessionPayload = {
    id: payload.id,
    email: payload.email,
    name: payload.name,
    role: payload.role,
    iss: JWT_ISSUER,
    aud: JWT_AUDIENCE,
    iat: now,
    exp: now + TOKEN_TTL_SECONDS,
  };

  const headerPart = base64urlEncodeString(JSON.stringify(header));
  const payloadPart = base64urlEncodeString(JSON.stringify(fullPayload));

  const key = await getCryptoKey();
  const signatureBuffer = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(`${headerPart}.${payloadPart}`)
  );

  const signaturePart = base64urlEncodeBytes(new Uint8Array(signatureBuffer));
  return `${headerPart}.${payloadPart}.${signaturePart}`;
}

export async function verifyJWT(token: string): Promise<SessionPayload | null> {
  try {
    if (!token || typeof token !== 'string' || token.length > 2048) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [headerPart, payloadPart, signaturePart] = parts;

    // Strictly verify header algorithm & type before checking payload
    const header = JSON.parse(base64urlDecodeToString(headerPart)) as { alg?: string; typ?: string };
    if (header.alg !== 'HS256' || header.typ !== 'JWT') {
      return null;
    }

    const key = await getCryptoKey();
    const sigBytes = base64urlDecodeToBytes(signaturePart);

    const verified = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes.buffer as ArrayBuffer,
      encoder.encode(`${headerPart}.${payloadPart}`)
    );

    if (!verified) return null;

    const payload = JSON.parse(base64urlDecodeToString(payloadPart)) as Partial<SessionPayload>;
    const now = Math.floor(Date.now() / 1000);

    if (typeof payload.exp !== 'number' || payload.exp <= now) return null;
    if (typeof payload.iat !== 'number' || payload.iat > now + 60) return null;
    if (payload.iss !== JWT_ISSUER || payload.aud !== JWT_AUDIENCE) return null;
    if (typeof payload.id !== 'string' || !payload.id) return null;
    if (typeof payload.email !== 'string' || !payload.email) return null;
    if (payload.role !== 'customer' && payload.role !== 'admin') return null;

    return {
      id: payload.id,
      email: payload.email,
      name: typeof payload.name === 'string' ? payload.name : '',
      role: payload.role,
      iss: payload.iss,
      aud: payload.aud,
      iat: payload.iat,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}

export async function getSessionFromCookies(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyJWT(token);
}

export function setAuthCookie(response: NextResponse, token: string): void {
  response.cookies.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: TOKEN_TTL_SECONDS,
    path: '/',
  });
}

export function clearAuthCookie(response: NextResponse): void {
  response.cookies.set(AUTH_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    expires: new Date(0),
    path: '/',
  });
}
