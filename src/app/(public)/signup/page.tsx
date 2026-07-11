'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import styles from '../login/Auth.module.css';

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [verificationSent, setVerificationSent] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });

      if (res.ok) {
        setVerificationSent(true);
        // Automatically redirect to dashboard after a delay
        setTimeout(() => {
          router.refresh();
          router.push('/dashboard');
        }, 3000);
      } else {
        const data = await res.json();
        setErrorMsg(data.error || 'Failed to register account.');
      }
    } catch (e) {
      setErrorMsg('A network error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.authContainer}>
      <div className={styles.authCard}>
        <span className={styles.pretitle}>Join Streevastras</span>
        <h1 className={styles.title}>Create Account</h1>
        <div className={styles.divider}></div>

        {verificationSent ? (
          <div className={styles.successBanner}>
            🎉 <strong>Registration Successful!</strong><br />
            A verification link has been sent to <strong>{form.email}</strong>. Logging you in automatically...
          </div>
        ) : (
          <form onSubmit={handleSignup} style={{ width: '100%' }}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                className="form-input"
                required
                placeholder="e.g. Priyal Sharma"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                className="form-input"
                required
                placeholder="e.g. priya@example.com"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                className="form-input"
                required
                placeholder="e.g. 9876543210"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                className="form-input"
                required
                placeholder="Minimum 6 characters"
                minLength={6}
              />
            </div>

            {errorMsg && <div className={styles.errorText}>{errorMsg}</div>}

            <button
              type="submit"
              disabled={loading}
              className={`btn btn-primary ${styles.authBtn} ${loading ? 'btn-disabled' : ''}`}
            >
              {loading ? 'Creating account...' : 'Sign Up'}
            </button>
          </form>
        )}

        {!verificationSent && (
          <p className={styles.switchAuthText}>
            Already have an account?{' '}
            <Link href="/login" className={styles.switchLink}>
              Sign In
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
