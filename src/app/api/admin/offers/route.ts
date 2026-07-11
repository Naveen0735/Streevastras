import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyJWT } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = await verifyJWT(token);
    if (!payload || payload.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const offers = await db.getOffers();
    return NextResponse.json({ success: true, offers });
  } catch (error: any) {
    console.error('Fetch offers error', error);
    return NextResponse.json({ error: 'Failed to retrieve offers.' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = await verifyJWT(token);
    if (!payload || payload.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id, title, description, is_active, expires_at, discount_percentage } = await request.json();

    if (!id) {
      return NextResponse.json({ error: 'Offer ID is required' }, { status: 400 });
    }

    const updated = await db.updateOffer(id, {
      title,
      description,
      is_active,
      expires_at,
      discount_percentage: discount_percentage ? Number(discount_percentage) : undefined
    });

    return NextResponse.json({ success: true, offer: updated });
  } catch (error: any) {
    console.error('Update offer error', error);
    return NextResponse.json({ error: error.message || 'Failed to update offer.' }, { status: 500 });
  }
}
