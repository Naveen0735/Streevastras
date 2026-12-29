import { requireAdmin } from '@/lib/auth-guards';
import { db } from '@/lib/db';
import { handleCorsOptions, jsonError, jsonOk, safeLogError } from '@/lib/security';

const ALLOWED_METHODS = ['GET', 'OPTIONS'];

export function OPTIONS(request: Request) {
  return handleCorsOptions(request, ALLOWED_METHODS);
}

export async function GET() {
  try {
    const authResult = await requireAdmin();
    if (!authResult.ok) return authResult.response;

    const stats = await db.getStats();
    return jsonOk({ success: true, stats });
  } catch (error) {
    safeLogError('GET /api/admin/stats', error);
    return jsonError('Failed to retrieve stats.', 500);
  }
}
