import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyJWT } from '@/lib/auth';
import { db } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const { 
      shipping_address, 
      total_amount, 
      discount_amount, 
      payment_details,
      items,
      guest_email,
      guest_phone
    } = await request.json();

    if (!shipping_address || !items || items.length === 0) {
      return NextResponse.json(
        { error: 'Invalid checkout data. Address and items are required.' },
        { status: 400 }
      );
    }

    // Try to get authenticated user (optional for guest checkout)
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    let userId: string | null = null;

    if (token) {
      const payload = await verifyJWT(token);
      if (payload) {
        userId = payload.id;
      }
    }

    // Create the order in DB
    const newOrder = await db.createOrder(
      {
        user_id: userId,
        guest_email: userId ? undefined : guest_email,
        guest_phone: userId ? undefined : guest_phone,
        total_amount,
        discount_amount,
        shipping_address,
        payment_status: 'Paid', // Simulation is successful
        payment_details
      },
      items
    );

    return NextResponse.json({
      success: true,
      order: newOrder
    });
  } catch (error: any) {
    console.error('Order creation error', error);
    return NextResponse.json(
      { error: error.message || 'Failed to place order.' },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const payload = await verifyJWT(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    // If admin, return all orders. If customer, return user's orders
    if (payload.role === 'admin') {
      const orders = await db.getOrders();
      return NextResponse.json({ success: true, orders });
    } else {
      const orders = await db.getOrdersByUserId(payload.id);
      return NextResponse.json({ success: true, orders });
    }
  } catch (error: any) {
    console.error('Get orders error', error);
    return NextResponse.json(
      { error: 'Failed to retrieve orders.' },
      { status: 500 }
    );
  }
}
