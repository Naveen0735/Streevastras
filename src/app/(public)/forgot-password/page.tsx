import React from 'react';
import Link from 'next/link';
import styles from '../login/Auth.module.css';

export default function ForgotPasswordPage() {
  return (
    <div className={styles.authContainer}>
      <div className={styles.authCard}>
        <span className={styles.pretitle}>Account Recovery</span>
        <h1 className={styles.title}>Forgot Password</h1>
        <div className={styles.divider}></div>

        <p style={{ fontSize: '14px', color: 'var(--foreground)', marginBottom: '20px', lineHeight: 1.6, textAlign: 'center' }}>
          Self-service password reset emails are not enabled yet. Please contact our support team
          from your registered email address for assistance recovering your account:
        </p>

        <div
          style={{
            background: 'var(--surface-accent)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)',
            padding: '14px 18px',
            fontSize: '14px',
            textAlign: 'center',
            width: '100%',
            marginBottom: '20px',
          }}
        >
          <strong>streevastras01@gmail.com</strong>
          <br />
          <span style={{ color: 'var(--muted)' }}>+91 91828 93500</span>
        </div>

        <p className={styles.switchAuthText}>
          Remember your password?{' '}
          <Link href="/login" className={styles.switchLink}>
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}
