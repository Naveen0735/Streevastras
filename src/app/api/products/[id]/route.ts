import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyJWT } from '@/lib/auth';
import { db } from '@/lib/db';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// Protected PUT: edit product
export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = await verifyJWT(token);
    if (!payload || payload.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { product, variants, images } = await request.json();

    const updated = await db.updateProduct(id, product, variants, images);
    return NextResponse.json({ success: true, product: updated });
  } catch (error: any) {
    console.error('Update product error', error);
    return NextResponse.json({ error: error.message || 'Failed to update product.' }, { status: 500 });
  }
}

// Protected DELETE: deactivate product
export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = await verifyJWT(token);
    if (!payload || payload.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const success = await db.deleteProduct(id);
    return NextResponse.json({ success });
  } catch (error: any) {
    console.error('Delete product error', error);
    return NextResponse.json({ error: 'Failed to delete product.' }, { status: 500 });
  }
}
