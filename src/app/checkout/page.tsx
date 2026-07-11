import React from 'react';
import Link from 'next/link';
import CheckoutClient from './CheckoutClient';

export const metadata = {
  title: 'Secure Checkout',
  description: 'Complete your purchase safely.'
};

export default function CheckoutPage() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--background)' }}>
      {/* Simplified checkout header */}
      <header style={{ borderBottom: '1px solid var(--border)', background: '#ffffff', padding: '15px 0' }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Link href="/" style={{ fontFamily: 'var(--font-serif)', fontSize: '24px', fontWeight: 700, color: 'var(--primary)', letterSpacing: '0.05em' }}>
            Streevastras
          </Link>
          <Link href="/cart" style={{ fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--muted)' }}>
            &larr; Back to Bag
          </Link>
        </div>
      </header>

      {/* Main Form content */}
      <main style={{ flex: 1 }}>
        <CheckoutClient />
      </main>

      {/* Simple footer */}
      <footer style={{ borderTop: '1px solid var(--border)', padding: '20px 0', textAlign: 'center', fontSize: '12px', color: 'var(--muted)', background: '#ffffff' }}>
        &copy; {new Date().getFullYear()} Streevastras. Simulated Secure Transaction Portal.
      </footer>
    </div>
  );
}
