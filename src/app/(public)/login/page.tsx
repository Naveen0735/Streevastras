'use client';

import React, { useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import TurnstileWidget from '@/components/TurnstileWidget';
import styles from './Auth.module.css';

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '', website: '' });
  const [turnstileToken, setTurnstileToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleTurnstileVerify = useCallback((token: string) => {
    setTurnstileToken(token);
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.email,
          password: form.password,
          website: form.website,
          ...(turnstileToken ? { turnstileToken } : {}),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        router.refresh();
        if (data.user.role === 'admin') {
          router.push('/admin/dashboard');
        } else {
          router.push('/dashboard');
        }
      } else {
        const data = await res.json();
        setErrorMsg(data.error || 'Invalid credentials. Please try again.');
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
        <span className={styles.pretitle}>Welcome Back</span>
        <h1 className={styles.title}>Boutique Login</h1>
        <div className={styles.divider}></div>

        <form onSubmit={handleLogin} style={{ width: '100%' }}>
          {/* Honeypot field for bot detection */}
          <div style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true">
            <label htmlFor="login-website">Website</label>
            <input
              id="login-website"
              type="text"
              name="website"
              value={form.website}
              onChange={handleChange}
              tabIndex={-1}
              autoComplete="off"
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
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <label className="form-label" style={{ marginBottom: 0 }}>Password</label>
              <Link href="/forgot-password" className={styles.forgotLink}>
                Forgot Password?
              </Link>
            </div>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              className="form-input"
              required
              maxLength={128}
              autoComplete="current-password"
              placeholder="••••••••"
            />
          </div>

          <TurnstileWidget onVerify={handleTurnstileVerify} />

          {errorMsg && <div className={styles.errorText}>{errorMsg}</div>}

          <button
            type="submit"
            disabled={loading}
            className={`btn btn-primary ${styles.authBtn} ${loading ? 'btn-disabled' : ''}`}
          >
            {loading ? 'Logging you in...' : 'Sign In'}
          </button>
        </form>

        <p className={styles.switchAuthText}>
          Don&apos;t have an account?{' '}
          <Link href="/signup" className={styles.switchLink}>
            Sign Up
          </Link>
        </p>
      </div>
    </div>
  );
}
