'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCart } from '@/components/CartContext';
import styles from './PayClient.module.css';

function PayClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { cart, clearCart } = useCart();

  const method = searchParams.get('method') || 'card';

  // State loaded from localStorage
  const [shippingForm, setShippingForm] = useState<any>(null);
  const [orderTotal, setOrderTotal] = useState(0);
  const [orderDiscount, setOrderDiscount] = useState(0);

  // Flow control states
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [walletPhone, setWalletPhone] = useState('');
  
  // Card input states
  const [cardForm, setCardForm] = useState({
    cardholder: '',
    number: '',
    expiry: '',
    cvv: ''
  });

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [simulatedFail, setSimulatedFail] = useState(false);

  // Timer for UPI QR Code
  const [timerSeconds, setTimerSeconds] = useState(300); // 5 mins

  useEffect(() => {
    // Load checkout details
    const shipping = localStorage.getItem('streevastras_shipping');
    const totalVal = localStorage.getItem('streevastras_order_total');
    const discountVal = localStorage.getItem('streevastras_order_discount');

    if (!shipping || !totalVal || cart.length === 0) {
      router.push('/cart');
      return;
    }

    setShippingForm(JSON.parse(shipping));
    setOrderTotal(Number(totalVal));
    setOrderDiscount(Number(discountVal || '0'));
  }, [cart, router]);

  // UPI Countdown timer effect
  useEffect(() => {
    if (method !== 'upi') return;
    const interval = setInterval(() => {
      setTimerSeconds(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [method]);

  const formatTimer = () => {
    const mins = Math.floor(timerSeconds / 60).toString().padStart(2, '0');
    const secs = (timerSeconds % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  const handleCardChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCardForm({ ...cardForm, [e.target.name]: e.target.value });
  };

  const executeOrderCreation = async (paymentDetails: any) => {
    try {
      const orderItems = cart.map(item => ({
        product_variant_id: item.variant.id,
        quantity: item.quantity,
        price_at_purchase: item.product.offer_price !== null ? item.product.offer_price : item.product.price
      }));

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shipping_address: shippingForm,
          total_amount: orderTotal,
          discount_amount: orderDiscount,
          guest_email: shippingForm.email,
          guest_phone: shippingForm.phone,
          payment_details: paymentDetails,
          items: orderItems
        })
      });

      if (res.ok) {
        const data = await res.json();
        // Clear local storage and cart
        localStorage.removeItem('streevastras_shipping');
        localStorage.removeItem('streevastras_payment_method');
        localStorage.removeItem('streevastras_order_total');
        localStorage.removeItem('streevastras_order_discount');
        clearCart();
        router.push(`/checkout/success?orderId=${data.order.id}`);
      } else {
        const err = await res.json();
        setErrorMsg(err.error || 'Gateway failed to record order.');
        setLoading(false);
      }
    } catch (e) {
      setErrorMsg('Gateway Timeout. Connection failed.');
      setLoading(false);
    }
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    // Simulated network delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    if (simulatedFail) {
      setErrorMsg('Payment Rejected: Insufficient balance or bank rejected transaction.');
      setLoading(false);
      return;
    }

    if (method === 'card') {
      if (!otpSent) {
        // Send OTP Simulation
        setOtpSent(true);
        setLoading(false);
        return;
      }

      // Verify OTP Simulation
      if (otpCode !== '123456' && otpCode !== '654321') {
        setErrorMsg('Invalid OTP. Please enter the simulated verification OTP code: 123456');
        setLoading(false);
        return;
      }

      await executeOrderCreation({
        method: 'Simulated Card',
        transaction_id: 'card_tx_' + Math.random().toString(36).substring(2, 9)
      });
    }

    if (method === 'wallet') {
      if (!otpSent) {
        // Send OTP to mobile
        if (!walletPhone) {
          setErrorMsg('Mobile number is required.');
          setLoading(false);
          return;
        }
        setOtpSent(true);
        setLoading(false);
        return;
      }

      // Verify OTP Simulation
      if (otpCode !== '123456' && otpCode !== '654321') {
        setErrorMsg('Invalid verification code. Use simulated OTP code: 123456');
        setLoading(false);
        return;
      }

      await executeOrderCreation({
        method: 'Simulated Wallet',
        transaction_id: 'wallet_tx_' + Math.random().toString(36).substring(2, 9)
      });
    }
  };

  const handleUPISuccess = async () => {
    setLoading(true);
    setErrorMsg('');
    await new Promise(resolve => setTimeout(resolve, 1500));

    if (simulatedFail) {
      setErrorMsg('UPI Transaction Failed. Request expired or declined.');
      setLoading(false);
      return;
    }

    await executeOrderCreation({
      method: 'Simulated UPI',
      transaction_id: 'upi_tx_' + Math.random().toString(36).substring(2, 9)
    });
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  return (
    <div className={styles.gatewayContainer}>
      <div className={styles.gatewayHeader}>
        <h2>Streevastras Secure Payment Gateway</h2>
        <span>Simulated Transaction Interface</span>
      </div>

      <div className={styles.amountBanner}>
        <span>Amount Due:</span>
        <strong>{formatCurrency(orderTotal)}</strong>
      </div>

      <div className={styles.gatewayBody}>
        {/* UPI METHOD */}
        {method === 'upi' && (
          <div className={styles.upiContainer}>
            <h3>Scan UPI QR Code to Pay</h3>
            <p>Scan using GPay, PhonePe, Paytm, BHIM, or any banking app.</p>

            <div className={styles.qrWrapper}>
              {/* Simulated QR Code using CSS vectors */}
              <svg className={styles.qrCode} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <rect width="100" height="100" fill="#ffffff" />
                {/* QR corner squares */}
                <rect x="5" y="5" width="25" height="25" fill="#2c3e50" />
                <rect x="10" y="10" width="15" height="15" fill="#ffffff" />
                <rect x="13" y="13" width="9" height="9" fill="#2c3e50" />

                <rect x="70" y="5" width="25" height="25" fill="#2c3e50" />
                <rect x="75" y="10" width="15" height="15" fill="#ffffff" />
                <rect x="78" y="13" width="9" height="9" fill="#2c3e50" />

                <rect x="5" y="70" width="25" height="25" fill="#2c3e50" />
                <rect x="10" y="75" width="15" height="15" fill="#ffffff" />
                <rect x="13" y="78" width="9" height="9" fill="#2c3e50" />

                {/* Simulated QR payload pixels */}
                <rect x="40" y="10" width="5" height="10" fill="#2c3e50" />
                <rect x="45" y="25" width="10" height="5" fill="#2c3e50" />
                <rect x="55" y="15" width="5" height="15" fill="#2c3e50" />
                <rect x="35" y="35" width="15" height="10" fill="#2c3e50" />
                <rect x="55" y="45" width="25" height="5" fill="#2c3e50" />
                <rect x="75" y="35" width="10" height="15" fill="#2c3e50" />
                <rect x="15" y="45" width="10" height="5" fill="#2c3e50" />
                <rect x="45" y="60" width="15" height="15" fill="#2c3e50" />
                <rect x="70" y="70" width="10" height="10" fill="#2c3e50" />
                <rect x="85" y="85" width="5" height="5" fill="#2c3e50" />
              </svg>
              <span className={styles.timerBadge}>⏳ Expires in: {formatTimer()}</span>
            </div>

            {errorMsg && <div className={styles.errorText}>{errorMsg}</div>}

            <div className={styles.actionRow}>
              <button 
                onClick={handleUPISuccess} 
                disabled={loading} 
                className={`btn btn-primary ${styles.actionBtn}`}
                style={{ background: '#2e7d32' }}
              >
                {loading ? 'Confirming Payment...' : 'Simulate UPI Payment Success'}
              </button>
            </div>
          </div>
        )}

        {/* CREDIT/DEBIT CARD METHOD */}
        {method === 'card' && (
          <form onSubmit={handlePaymentSubmit} className={styles.cardForm}>
            {!otpSent ? (
              <>
                <h3>Credit / Debit Card Payment</h3>
                <div className="form-group">
                  <label className="form-label">Cardholder Name</label>
                  <input
                    type="text"
                    name="cardholder"
                    value={cardForm.cardholder}
                    onChange={handleCardChange}
                    className="form-input"
                    placeholder="NAVEEN KUMAR"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Card Number</label>
                  <input
                    type="text"
                    name="number"
                    value={cardForm.number}
                    onChange={handleCardChange}
                    className="form-input"
                    maxLength={16}
                    placeholder="4242 4242 4242 4242"
                    required
                  />
                </div>
                <div style={{ display: 'flex', gap: '20px' }}>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label className="form-label">Expiry (MM/YY)</label>
                    <input
                      type="text"
                      name="expiry"
                      value={cardForm.expiry}
                      onChange={handleCardChange}
                      className="form-input"
                      maxLength={5}
                      placeholder="12/28"
                      required
                    />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label className="form-label">CVV</label>
                    <input
                      type="password"
                      name="cvv"
                      value={cardForm.cvv}
                      onChange={handleCardChange}
                      className="form-input"
                      maxLength={3}
                      placeholder="•••"
                      required
                    />
                  </div>
                </div>

                {errorMsg && <div className={styles.errorText}>{errorMsg}</div>}

                <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }}>
                  {loading ? 'Initializing Secure Verification...' : 'Proceed to OTP Verification'}
                </button>
              </>
            ) : (
              <div className={styles.otpSection}>
                <div className={styles.visaHeader}>
                  <h3>Verified by VISA / Mastercard Identity</h3>
                  <span>One Time Password authentication page</span>
                </div>
                <p className={styles.otpNotice}>
                  A simulated 6-digit verification code has been sent to your phone number +91 ••••• ••210.
                </p>
                <div className="form-group">
                  <label className="form-label">Enter Verification Code (OTP)</label>
                  <input
                    type="text"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    className="form-input"
                    maxLength={6}
                    placeholder="Enter 123456"
                    required
                  />
                  <small style={{ marginTop: '4px', display: 'block', color: 'var(--muted)' }}>
                    Type the mock bypass OTP code: <strong>123456</strong>
                  </small>
                </div>

                {errorMsg && <div className={styles.errorText}>{errorMsg}</div>}

                <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', marginTop: '10px', background: '#2e7d32' }}>
                  {loading ? 'Verifying OTP...' : 'Verify OTP & Confirm Transaction'}
                </button>
              </div>
            )}
          </form>
        )}

        {/* WALLETS METHOD */}
        {method === 'wallet' && (
          <form onSubmit={handlePaymentSubmit} className={styles.cardForm}>
            {!otpSent ? (
              <>
                <h3>Mobile Wallet Link</h3>
                <p style={{ fontSize: '13px', color: 'var(--muted)', marginBottom: '15px' }}>
                  Link Paytm, PhonePe, or Amazon Pay wallet accounts.
                </p>
                <div className="form-group">
                  <label className="form-label">Linked Mobile Number</label>
                  <input
                    type="tel"
                    value={walletPhone}
                    onChange={(e) => setWalletPhone(e.target.value)}
                    className="form-input"
                    placeholder="e.g. 9999988888"
                    required
                  />
                </div>

                {errorMsg && <div className={styles.errorText}>{errorMsg}</div>}

                <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }}>
                  {loading ? 'Sending wallet verification...' : 'Link Wallet & Send OTP'}
                </button>
              </>
            ) : (
              <div className={styles.otpSection}>
                <h3>Wallet Authorization</h3>
                <p className={styles.otpNotice}>
                  Enter the verification code sent to your mobile wallet.
                </p>
                <div className="form-group">
                  <label className="form-label">Wallet OTP Code</label>
                  <input
                    type="text"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    className="form-input"
                    maxLength={6}
                    placeholder="Enter 123456"
                    required
                  />
                  <small style={{ marginTop: '4px', display: 'block', color: 'var(--muted)' }}>
                    Type the mock bypass OTP code: <strong>123456</strong>
                  </small>
                </div>

                {errorMsg && <div className={styles.errorText}>{errorMsg}</div>}

                <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', marginTop: '10px', background: '#2e7d32' }}>
                  {loading ? 'Authorizing payment...' : 'Verify Wallet Payment'}
                </button>
              </div>
            )}
          </form>
        )}

        {/* Failure Simulator Panel */}
        <div className={styles.failSimPanel}>
          <label className={styles.failSimLabel}>
            <input
              type="checkbox"
              checked={simulatedFail}
              onChange={(e) => setSimulatedFail(e.target.checked)}
              className={styles.failSimCheckbox}
            />
            Simulate a payment failure (bank rejection / transaction timed out)
          </label>
        </div>

        <div className={styles.gatewayFooter}>
          <Link href="/checkout" className={styles.cancelLink}>
            &larr; Cancel Transaction & Return to Cart
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function PayPage() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#f5f6f8' }}>
      <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px' }}>
        <Suspense fallback={<div>Loading Secure Gateway viewport...</div>}>
          <PayClient />
        </Suspense>
      </main>
    </div>
  );
}
