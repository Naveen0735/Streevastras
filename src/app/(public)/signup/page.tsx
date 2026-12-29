'use client';

import React, { useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import TurnstileWidget from '@/components/TurnstileWidget';
import styles from '../login/Auth.module.css';

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    website: '',
  });
  const [turnstileToken, setTurnstileToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [registered, setRegistered] = useState(false);

  const handleTurnstileVerify = useCallback((token: string) => {
    setTurnstileToken(token);
  }, []);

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
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
          password: form.password,
          website: form.website,
          ...(turnstileToken ? { turnstileToken } : {}),
        }),
      });

      if (res.ok) {
        setRegistered(true);
        setTimeout(() => {
          router.refresh();
          router.push('/dashboard');
        }, 1500);
      } else {
        const data = await res.json();
        setErrorMsg(data.error || 'Failed to register account.');
      }
    } catch {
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

        {registered ? (
          <div className={styles.successBanner}>
            <strong>Account Created!</strong>
            <br />
            Welcome to Streevastras. Redirecting you to your dashboard...
          </div>
        ) : (
          <form onSubmit={handleSignup} style={{ width: '100%' }}>
            {/* Honeypot field for bot detection */}
            <div style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true">
              <label htmlFor="signup-website">Website</label>
              <input
                id="signup-website"
                type="text"
                name="website"
                value={form.website}
                onChange={handleChange}
                tabIndex={-1}
                autoComplete="off"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                className="form-input"
                required
                minLength={2}
                maxLength={100}
                autoComplete="name"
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
                maxLength={254}
                autoComplete="email"
                placeholder="you@example.com"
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
                maxLength={15}
                autoComplete="tel"
                placeholder="10-digit mobile number"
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
                placeholder="Minimum 10 characters"
                minLength={10}
                maxLength={128}
                autoComplete="new-password"
              />
            </div>

            <TurnstileWidget onVerify={handleTurnstileVerify} />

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

        {!registered && (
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
