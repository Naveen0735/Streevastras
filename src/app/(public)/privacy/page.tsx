import React from 'react';
import Link from 'next/link';

export const metadata = {
  title: 'Privacy Policy',
  description: 'How Streevastras collects, uses, and protects your information.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="container" style={{ maxWidth: '820px', padding: '50px 20px 80px' }}>
      <span
        style={{
          fontSize: '12px',
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          color: 'var(--muted)',
          fontWeight: 600,
        }}
      >
        Legal &amp; Data Practices
      </span>
      <h1
        style={{
          fontFamily: 'var(--font-serif)',
          fontSize: '34px',
          marginTop: '8px',
          marginBottom: '12px',
          color: 'var(--primary)',
        }}
      >
        Privacy Policy
      </h1>
      <p style={{ color: 'var(--muted)', fontSize: '13px', marginBottom: '32px' }}>
        Last updated: December 29, 2026
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', fontSize: '15px', lineHeight: 1.7 }}>
        <section>
          <h2 style={{ fontSize: '20px', marginBottom: '8px' }}>1. Information We Collect</h2>
          <p>
            We collect only the minimum information needed to run your account and process orders:
          </p>
          <ul style={{ marginLeft: '22px', marginTop: '8px' }}>
            <li>
              <strong>Account Details:</strong> Full name, email address, phone number, and a
              securely hashed password (using bcrypt) when you register.
            </li>
            <li>
              <strong>Order &amp; Shipping Details:</strong> Recipient name, delivery address, city,
              state, pincode, phone number, and email address when you place an order (including
              guest checkout).
            </li>
            <li>
              <strong>Payment Note:</strong> This storefront currently uses a{' '}
              <strong>simulated demo checkout</strong>. We do <strong>not</strong> collect or store
              real credit/debit card numbers, CVVs, UPI PINs, or banking credentials.
            </li>
          </ul>
        </section>

        <section>
          <h2 style={{ fontSize: '20px', marginBottom: '8px' }}>2. Cookies &amp; Local Storage</h2>
          <ul style={{ marginLeft: '22px' }}>
            <li>
              <strong>Authentication Cookie:</strong> An essential, <code>HttpOnly</code>,{' '}
              <code>SameSite=Lax</code> session cookie (<code>token</code>) keeps you signed in.
            </li>
            <li>
              <strong>Order Receipt Cookie:</strong> A short-lived <code>HttpOnly</code> cookie (
              <code>sv_receipt</code>) lets guest shoppers view only their own order confirmation.
            </li>
            <li>
              <strong>Browser Local Storage:</strong> Your shopping bag and temporary checkout form
              selection are stored in your browser until checkout completes.
            </li>
          </ul>
        </section>

        <section>
          <h2 style={{ fontSize: '20px', marginBottom: '8px' }}>3. Third-Party Services</h2>
          <ul style={{ marginLeft: '22px' }}>
            <li>
              <strong>Hosting (Vercel):</strong> Hosts the application and processes standard web
              request logs and security filtering (DDoS protection and firewall rules).
            </li>
            <li>
              <strong>Database (Supabase, when configured):</strong> Stores account, product, and
              order records securely over encrypted connections.
            </li>
            <li>
              <strong>India Post Pincode Lookup:</strong> When you enter a 6-digit pincode during
              checkout, your browser requests city and state details from{' '}
              <code>api.postalpincode.in</code>.
            </li>
            <li>
              <strong>Human Verification (Cloudflare Turnstile, when enabled):</strong> Used on
              signup, login, and guest checkout forms to prevent automated abuse.
            </li>
          </ul>
        </section>

        <section>
          <h2 style={{ fontSize: '20px', marginBottom: '8px' }}>4. How We Use Your Data</h2>
          <p>
            We use your information strictly to authenticate your account, display order history,
            fulfill orders, and protect the website from abuse. We do not sell your personal
            information or use third-party advertising trackers.
          </p>
        </section>

        <section>
          <h2 style={{ fontSize: '20px', marginBottom: '8px' }}>5. Your Rights &amp; Contact</h2>
          <p>
            You can update your profile name and phone number from your account dashboard at any
            time. To request deletion or a copy of your account/order data, contact us at{' '}
            <strong>streevastras01@gmail.com</strong> or +91 91828 93500.
          </p>
        </section>

        <div style={{ marginTop: '12px' }}>
          <Link href="/" className="btn btn-secondary">
            &larr; Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
