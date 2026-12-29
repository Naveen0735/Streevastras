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
  validateIdParam,
} from '@/lib/security';
import type { Order } from '@/lib/types';

interface RouteParams {
  params: Promise<{ id: string }>;
}

const ALLOWED_METHODS = ['PUT', 'OPTIONS'];
const ALLOWED_STATUSES: ReadonlyArray<Order['status']> = [
  'Pending',
  'Confirmed',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export function OPTIONS(request: Request) {
  return handleCorsOptions(request, ALLOWED_METHODS);
}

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
      return jsonError('Invalid order ID.', 400, { allowedOrigin: originCheck.allowedOrigin });
    }

    const parsed = await parseJsonBody(request, 1024);
    if (!parsed.ok) {
      return jsonError(parsed.error, parsed.status, { allowedOrigin: originCheck.allowedOrigin });
    }

    if (hasUnexpectedFields(parsed.data, ['status'])) {
      return jsonError('Unexpected fields in request.', 400, {
        allowedOrigin: originCheck.allowedOrigin,
      });
    }

    const status = parsed.data.status;
    if (typeof status !== 'string' || !(ALLOWED_STATUSES as readonly string[]).includes(status)) {
      return jsonError('Invalid order status.', 400, { allowedOrigin: originCheck.allowedOrigin });
    }

    const updatedOrder = await db.updateOrderStatus(id, status as Order['status']);
    return jsonOk(
      { success: true, order: updatedOrder },
      { allowedOrigin: originCheck.allowedOrigin }
    );
  } catch (error) {
    if (error instanceof NotFoundError) {
      return jsonError('Order not found.', 404, { allowedOrigin: originCheck.allowedOrigin });
    }
    safeLogError('PUT /api/orders/[id]', error);
    return jsonError('Failed to update order status.', 500, {
      allowedOrigin: originCheck.allowedOrigin,
    });
  }
}

export function GET() {
  return methodNotAllowed(ALLOWED_METHODS);
}
