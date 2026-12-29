'use client';

import React, { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import TurnstileWidget from '@/components/TurnstileWidget';
import styles from './AdminLogin.module.css';

export default function AdminLoginPage() {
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

  const handleAdminLogin = async (e: React.FormEvent) => {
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
        if (data.user.role === 'admin') {
          router.refresh();
          router.push('/admin/dashboard');
        } else {
          await fetch('/api/auth/logout', { method: 'POST' });
          setErrorMsg('Access Denied: User role is not administrator.');
        }
      } else {
        const data = await res.json();
        setErrorMsg(data.error || 'Invalid credentials.');
      }
    } catch {
      setErrorMsg('A network error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.adminLoginContainer}>
      <div className={styles.adminLoginCard}>
        <div className={styles.header}>
          <h2>Streevastras</h2>
          <span>Staff Portal Authentication</span>
        </div>

        <form onSubmit={handleAdminLogin} className={styles.form}>
          {/* Honeypot field */}
          <div style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true">
            <label htmlFor="admin-website">Website</label>
            <input
              id="admin-website"
              type="text"
              name="website"
              value={form.website}
              onChange={handleChange}
              tabIndex={-1}
              autoComplete="off"
            />
          </div>

          <div className="form-group">
            <label className="form-label" style={{ color: '#ecf0f1' }}>Admin Email</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              className="form-input"
              style={{ background: '#1c222c', color: '#ffffff', borderColor: '#34495e' }}
              placeholder="you@example.com"
              maxLength={254}
              autoComplete="email"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" style={{ color: '#ecf0f1' }}>Admin Password</label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              className="form-input"
              style={{ background: '#1c222c', color: '#ffffff', borderColor: '#34495e' }}
              placeholder="••••••••"
              maxLength={128}
              autoComplete="current-password"
              required
            />
          </div>

          <TurnstileWidget onVerify={handleTurnstileVerify} theme="dark" />

          {errorMsg && <div className={styles.errorText}>{errorMsg}</div>}

          <button
            type="submit"
            disabled={loading}
            className={`btn btn-primary ${styles.submitBtn} ${loading ? 'btn-disabled' : ''}`}
            style={{ background: 'var(--secondary)', color: 'var(--foreground)' }}
          >
            {loading ? 'Authorizing Workspace...' : 'Secure Staff Sign In'}
          </button>
        </form>

        <div className={styles.footerLink}>
          <Link href="/" className={styles.backLink}>
            &larr; Back to Shop Home
          </Link>
        </div>
      </div>
    </div>
  );
}
