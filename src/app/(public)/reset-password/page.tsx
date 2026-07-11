'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import styles from '../login/Auth.module.css';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    setEmail(searchParams.get('email') || '');
  }, [searchParams]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (form.password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setLoading(true);
    // Simulate reset request
    await new Promise((resolve) => setTimeout(resolve, 1200));
    setSuccess(true);
    setLoading(false);

    // Redirect to login after 3 seconds
    setTimeout(() => {
      router.push('/login');
    }, 3000);
  };

  return (
    <div className={styles.authCard}>
      <span className={styles.pretitle}>Set New Password</span>
      <h1 className={styles.title}>Reset Password</h1>
      <div className={styles.divider}></div>

      {success ? (
        <div className={styles.successBanner} style={{ textAlign: 'center' }}>
          ✓ <strong>Password Reset Successfully!</strong><br />
          Your password has been updated in our database. Redirecting to login...
        </div>
      ) : (
        <form onSubmit={handleReset} style={{ width: '100%' }}>
          <div className="form-group">
            <label className="form-label">Recovering Account</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="form-input"
              required
              disabled={!!searchParams.get('email')}
              placeholder="e.g. customer@example.com"
            />
          </div>

          <div className="form-group">
            <label className="form-label">New Password</label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              className="form-input"
              required
              placeholder="Minimum 6 characters"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Confirm New Password</label>
            <input
              type="password"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={handleChange}
              className="form-input"
              required
              placeholder="Confirm new password"
            />
          </div>

          {errorMsg && <div className={styles.errorText}>{errorMsg}</div>}

          <button
            type="submit"
            disabled={loading}
            className={`btn btn-primary ${styles.authBtn} ${loading ? 'btn-disabled' : ''}`}
          >
            {loading ? 'Updating Password...' : 'Reset Password'}
          </button>
        </form>
      )}

      {!success && (
        <p className={styles.switchAuthText}>
          Remember password?{' '}
          <Link href="/login" className={styles.switchLink}>
            Login
          </Link>
        </p>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className={styles.authContainer}>
      <Suspense fallback={<div>Loading form...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
