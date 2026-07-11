import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyJWT } from '@/lib/auth';
import { db } from '@/lib/db';

// Public GET: returns list of products
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category') || undefined;
    const query = searchParams.get('q') || undefined;

    const products = await db.getProducts({ category, query });
    return NextResponse.json({ success: true, products });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to retrieve products.' }, { status: 500 });
  }
}

// Protected POST: admin creates new product
export async function POST(request: Request) {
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

    const { product, variants, images } = await request.json();

    if (!product || !product.name || !product.category || !product.price) {
      return NextResponse.json({ error: 'Invalid product details.' }, { status: 400 });
    }

    const newProduct = await db.createProduct(product, variants || [], images || []);

    return NextResponse.json({ success: true, product: newProduct });
  } catch (error: any) {
    console.error('Create product error', error);
    return NextResponse.json({ error: error.message || 'Failed to create product.' }, { status: 500 });
  }
}
