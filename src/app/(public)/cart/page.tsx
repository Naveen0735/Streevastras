import React from 'react';
import CartClient from './CartClient';

export const metadata = {
  title: 'Shopping Cart',
  description: 'Manage your cart items, quantities, and check your combo offers.'
};

export default function CartPage() {
  return (
    <div className="container">
      <CartPageHeader />
      <CartClient />
    </div>
  );
}

function CartPageHeader() {
  return (
    <div style={{ paddingTop: '40px', textAlign: 'center' }}>
      <span style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--muted)', fontWeight: 600 }}>
        Your Selection
      </span>
      <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '32px', marginTop: '6px', color: 'var(--foreground)' }}>
        Your Boutique Bag
      </h1>
      <div style={{ width: '40px', height: '2px', background: 'var(--secondary)', margin: '15px auto 0 auto' }}></div>
    </div>
  );
}
