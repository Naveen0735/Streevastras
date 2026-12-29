import { getSessionFromCookies, SessionPayload } from './auth';
import { db } from './db';
import { jsonError } from './security';
import type { NextResponse } from 'next/server';

export interface VerifiedSession {
  session: SessionPayload;
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
    role: 'customer' | 'admin';
    created_at: string;
  };
}

export async function requireAuth(
  allowedOrigin?: string | null
): Promise<{ ok: true; auth: VerifiedSession } | { ok: false; response: NextResponse }> {
  const session = await getSessionFromCookies();
  if (!session) {
    return { ok: false, response: jsonError('Not authenticated', 401, { allowedOrigin }) };
  }

  // Re-verify user still exists and role matches DB (prevents deleted/demoted accounts using stale JWTs)
  const dbUser = await db.getUserById(session.id);
  if (!dbUser || dbUser.email.toLowerCase() !== session.email.toLowerCase()) {
    return { ok: false, response: jsonError('Session is no longer valid', 401, { allowedOrigin }) };
  }

  return {
    ok: true,
    auth: {
      session: { ...session, role: dbUser.role },
      user: {
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        phone: dbUser.phone,
        role: dbUser.role,
        created_at: dbUser.created_at,
      },
    },
  };
}

export async function requireAdmin(
  allowedOrigin?: string | null
): Promise<{ ok: true; auth: VerifiedSession } | { ok: false; response: NextResponse }> {
  const result = await requireAuth(allowedOrigin);
  if (!result.ok) return result;
  if (result.auth.user.role !== 'admin') {
    return { ok: false, response: jsonError('Forbidden', 403, { allowedOrigin }) };
  }
  return result;
}
