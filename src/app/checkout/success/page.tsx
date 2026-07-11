import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

interface SuccessPageProps {
  searchParams: Promise<{ orderId?: string }>;
}

export default async function OrderSuccessPage({ searchParams }: SuccessPageProps) {
  const { orderId } = await searchParams;

  if (!orderId) {
    notFound();
  }

  // Fetch the order from database
  const order = await db.getOrderById(orderId);

  if (!order) {
    notFound();
  }

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  const deliveryDate = new Date();
  deliveryDate.setDate(deliveryDate.getDate() + 5); // 5 days from now
  const formattedDeliveryDate = deliveryDate.toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const emailTarget = order.shipping_address.email || order.guest_email || 'your email';

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--background)', fontFamily: 'var(--font-sans)' }}>
      {/* Mini header */}
      <header style={{ borderBottom: '1px solid var(--border)', background: '#ffffff', padding: '15px 0' }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'center' }}>
          <Link href="/" style={{ fontFamily: 'var(--font-serif)', fontSize: '24px', fontWeight: 700, color: 'var(--primary)', letterSpacing: '0.05em' }}>
            Streevastras
          </Link>
        </div>
      </header>

      {/* Confirmation content */}
      <main style={{ flex: 1, padding: '40px 20px' }} className="container">
        <div style={{ maxWidth: '650px', margin: '0 auto', background: '#ffffff', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '40px', textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '20px' }}>🎉</div>
          
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '28px', color: 'var(--primary)', marginBottom: '10px' }}>
            Order Confirmed!
          </h1>
          <p style={{ color: 'var(--muted)', fontSize: '14px', marginBottom: '25px' }}>
            Thank you for shopping with Streevastras. Your order is being handpacked with care.
          </p>

          {/* Email confirmation toast simulation */}
          <div style={{ background: '#e8f5e9', border: '1px solid #c8e6c9', color: '#2e7d32', padding: '12px 16px', borderRadius: 'var(--radius-sm)', fontSize: '13px', display: 'inline-block', marginBottom: '30px' }}>
            ✉️ A confirmation email + invoice has been sent to <strong>{emailTarget}</strong>
          </div>

          <div style={{ textAlign: 'left', background: 'var(--background)', padding: '24px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', marginBottom: '30px' }}>
            <h3 style={{ fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '15px', color: 'var(--foreground)' }}>
              Summary & Details
            </h3>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', margin: '8px 0' }}>
              <span style={{ color: 'var(--muted)' }}>Order Reference:</span>
              <strong>{order.id}</strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', margin: '8px 0' }}>
              <span style={{ color: 'var(--muted)' }}>Estimated Delivery:</span>
              <strong>{formattedDeliveryDate}</strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', margin: '8px 0' }}>
              <span style={{ color: 'var(--muted)' }}>Total Amount Paid:</span>
              <strong>{formatCurrency(order.total_amount)}</strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', margin: '8px 0' }}>
              <span style={{ color: 'var(--muted)' }}>Payment Method:</span>
              <strong>Simulated Stripe Transaction</strong>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', margin: '15px 0 10px 0', paddingTop: '15px' }}>
              <strong style={{ fontSize: '12px', textTransform: 'uppercase', color: 'var(--muted)' }}>Shipping To:</strong>
              <p style={{ fontSize: '13px', marginTop: '6px', lineHeight: 1.5 }}>
                {order.shipping_address.name}<br />
                {order.shipping_address.address_line},<br />
                {order.shipping_address.city}, {order.shipping_address.state} - {order.shipping_address.pincode}<br />
                Phone: {order.shipping_address.phone}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '15px', justifyContent: 'center' }}>
            <Link href="/shop" className="btn btn-primary" style={{ padding: '12px 24px', fontSize: '12px' }}>
              Continue Shopping
            </Link>
            
            {order.user_id && (
              <Link href="/dashboard" className="btn btn-secondary" style={{ padding: '12px 24px', fontSize: '12px' }}>
                Track Order Status
              </Link>
            )}
          </div>
        </div>
      </main>

      <footer style={{ borderTop: '1px solid var(--border)', padding: '20px 0', textAlign: 'center', fontSize: '12px', color: 'var(--muted)', background: '#ffffff' }}>
        &copy; {new Date().getFullYear()} Streevastras. Simulated Secure Transaction Portal.
      </footer>
    </div>
  );
}
