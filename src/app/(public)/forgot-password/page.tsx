'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import styles from '../login/Auth.module.css';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setSent(true);
    setLoading(false);
  };

  return (
    <div className={styles.authContainer}>
      <div className={styles.authCard}>
        <span className={styles.pretitle}>Account Recovery</span>
        <h1 className={styles.title}>Forgot Password</h1>
        <div className={styles.divider}></div>

        {sent ? (
          <div className={styles.successBanner} style={{ textAlign: 'center' }}>
            ✉️ <strong>Reset Link Sent!</strong><br />
            We have sent a simulated reset link to <strong>{email}</strong>.<br />
            <Link href="/reset-password?email=customer@example.com" className={styles.switchLink} style={{ display: 'inline-block', marginTop: '15px' }}>
              Simulate Resetting Password &rarr;
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ width: '100%' }}>
            <p style={{ fontSize: '13px', color: 'var(--muted)', marginBottom: '20px', lineHeight: 1.5 }}>
              Enter your registered email address below, and we will simulate sending a password reset code.
            </p>
            
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="form-input"
                required
                placeholder="e.g. customer@example.com"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`btn btn-primary ${styles.authBtn} ${loading ? 'btn-disabled' : ''}`}
            >
              {loading ? 'Sending Request...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <p className={styles.switchAuthText}>
          Remember password?{' '}
          <Link href="/login" className={styles.switchLink}>
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}
