import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyJWT } from './lib/auth';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Paths to exclude from admin check (e.g. login)
  const isAdminPath = pathname.startsWith('/admin') && pathname !== '/admin/login';
  const isDashboardPath = pathname.startsWith('/dashboard') || pathname.startsWith('/account');

  if (isAdminPath) {
    const token = request.cookies.get('token')?.value;

    if (!token) {
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }

    const payload = await verifyJWT(token);
    if (!payload || payload.role !== 'admin') {
      // Clear token and redirect to admin login if invalid or not admin
      const response = NextResponse.redirect(new URL('/admin/login', request.url));
      response.cookies.delete('token');
      return response;
    }
  }

  if (isDashboardPath) {
    const token = request.cookies.get('token')?.value;

    if (!token) {
      return NextResponse.redirect(new URL('/login', request.url));
    }

    const payload = await verifyJWT(token);
    if (!payload) {
      const response = NextResponse.redirect(new URL('/login', request.url));
      response.cookies.delete('token');
      return response;
    }
  }

  return NextResponse.next();
}

// Matching routes configuration
export const config = {
  matcher: ['/admin/:path*', '/dashboard/:path*', '/account/:path*'],
};
