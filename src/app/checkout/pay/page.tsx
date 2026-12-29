'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCart } from '@/components/CartContext';
import TurnstileWidget from '@/components/TurnstileWidget';
import styles from './PayClient.module.css';

function PayClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { cart, clearCart } = useCart();

  const rawMethod = searchParams.get('method') || 'demo';
  const method = ['card', 'upi', 'wallet', 'demo'].includes(rawMethod) ? rawMethod : 'demo';

  const [shippingForm, setShippingForm] = useState<{
    name: string;
    email: string;
    phone: string;
    address_line: string;
    city: string;
    state: string;
    pincode: string;
  } | null>(null);
  const [orderTotal, setOrderTotal] = useState(0);
  const [website, setWebsite] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [simulatedFail, setSimulatedFail] = useState(false);

  const handleTurnstileVerify = useCallback((token: string) => {
    setTurnstileToken(token);
  }, []);

  useEffect(() => {
    const shipping = localStorage.getItem('streevastras_shipping');
    const totalVal = localStorage.getItem('streevastras_order_total');

    if (!shipping || !totalVal || cart.length === 0) {
      router.push('/cart');
      return;
    }

    try {
      setShippingForm(JSON.parse(shipping));
      setOrderTotal(Number(totalVal));
    } catch {
      router.push('/cart');
    }
  }, [cart, router]);

  const handleDemoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shippingForm) return;

    setErrorMsg('');
    setLoading(true);

    if (simulatedFail) {
      setErrorMsg('Demo simulation: payment declined. No order was placed.');
      setLoading(false);
      return;
    }

    try {
      // Only send variant IDs and quantities — the server recomputes prices, discounts, shipping, and total.
      const orderItems = cart.map((item) => ({
        product_variant_id: item.variant.id,
        quantity: item.quantity,
      }));

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shipping_address: shippingForm,
          payment_method: method,
          items: orderItems,
          website,
          ...(turnstileToken ? { turnstileToken } : {}),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        localStorage.removeItem('streevastras_shipping');
        localStorage.removeItem('streevastras_payment_method');
        localStorage.removeItem('streevastras_order_total');
        localStorage.removeItem('streevastras_order_discount');
        clearCart();
        router.push(`/checkout/success?orderId=${encodeURIComponent(data.order.id)}`);
      } else {
        const err = await res.json();
        setErrorMsg(err.error || 'Failed to record demo order.');
        setLoading(false);
      }
    } catch {
      setErrorMsg('Connection failed. Please try again.');
      setLoading(false);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <div className={styles.gatewayContainer}>
      <div className={styles.gatewayHeader}>
        <h2>Demo Checkout Confirmation</h2>
        <span>Simulated preview — no real payment is collected</span>
      </div>

      <div className={styles.amountBanner}>
        <span>Estimated Order Total (verified on server):</span>
        <strong>{formatCurrency(orderTotal)}</strong>
      </div>

      <form onSubmit={handleDemoSubmit} className={styles.gatewayBody}>
        {/* Honeypot field */}
        <div style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true">
          <label htmlFor="pay-website">Website</label>
          <input
            id="pay-website"
            type="text"
            name="website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
          />
        </div>

        <div
          style={{
            background: '#fff8e1',
            border: '1px solid #ffe082',
            color: '#6d4c00',
            borderRadius: '6px',
            padding: '14px 16px',
            fontSize: '13px',
            lineHeight: 1.6,
            marginBottom: '20px',
          }}
        >
          <strong>Demo Mode Notice:</strong> Live payment processing is not connected yet. Do{' '}
          <strong>not</strong> enter real card numbers, CVVs, UPI PINs, or passwords. Clicking
          below creates a demo order with status <strong>Pending</strong> so you can test the
          checkout flow safely.
        </div>

        {shippingForm && (
          <div
            style={{
              background: '#f8f9fa',
              border: '1px solid #e6dfd5',
              borderRadius: '6px',
              padding: '14px 16px',
              fontSize: '13px',
              lineHeight: 1.6,
              marginBottom: '20px',
            }}
          >
            <strong>Shipping Summary</strong>
            <br />
            {shippingForm.name} &bull; {shippingForm.phone}
            <br />
            {shippingForm.address_line}, {shippingForm.city}, {shippingForm.state} -{' '}
            {shippingForm.pincode}
            <br />
            Selected demo option: <strong style={{ textTransform: 'uppercase' }}>{method}</strong>
          </div>
        )}

        <TurnstileWidget onVerify={handleTurnstileVerify} />

        {errorMsg && <div className={styles.errorText}>{errorMsg}</div>}

        <div className={styles.actionRow}>
          <button
            type="submit"
            disabled={loading || !shippingForm}
            className={`btn btn-primary ${styles.actionBtn}`}
            style={{ background: '#2e7d32', width: '100%' }}
          >
            {loading ? 'Submitting Demo Order...' : 'Place Demo Order (No Charge)'}
          </button>
        </div>

        {/* Failure Simulator Panel */}
        <div className={styles.failSimPanel}>
          <label className={styles.failSimLabel}>
            <input
              type="checkbox"
              checked={simulatedFail}
              onChange={(e) => setSimulatedFail(e.target.checked)}
              className={styles.failSimCheckbox}
            />
            Simulate a declined payment (no order will be created)
          </label>
        </div>

        <div className={styles.gatewayFooter}>
          <Link href="/checkout" className={styles.cancelLink}>
            &larr; Cancel &amp; Return to Checkout
          </Link>
        </div>
      </form>
    </div>
  );
}

export default function PayPage() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#f5f6f8' }}>
      <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px' }}>
        <Suspense fallback={<div>Loading demo checkout confirmation...</div>}>
          <PayClient />
        </Suspense>
      </main>
    </div>
  );
}
