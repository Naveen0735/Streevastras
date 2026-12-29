import React from 'react';
import Link from 'next/link';
import styles from '../login/Auth.module.css';

export default function ResetPasswordPage() {
  return (
    <div className={styles.authContainer}>
      <div className={styles.authCard}>
        <span className={styles.pretitle}>Account Recovery</span>
        <h1 className={styles.title}>Reset Password</h1>
        <div className={styles.divider}></div>

        <p style={{ fontSize: '14px', color: 'var(--foreground)', marginBottom: '20px', lineHeight: 1.6, textAlign: 'center' }}>
          Automated password resets are currently unavailable. Please contact{' '}
          <strong>streevastras01@gmail.com</strong> from your registered email address for manual
          account recovery.
        </p>

        <Link href="/login" className={`btn btn-primary ${styles.authBtn}`}>
          Return to Login
        </Link>
      </div>
    </div>
  );
}
