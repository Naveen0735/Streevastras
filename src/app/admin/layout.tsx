'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import styles from './AdminLayout.module.css';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [adminName, setAdminName] = useState('Admin');

  // Do not show navigation sidebar on the login page
  const isLoginPage = pathname === '/admin/login';

  useEffect(() => {
    async function getProfile() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setAdminName(data.user.name);
        }
      } catch (e) {
        console.error('Failed to get admin session', e);
      }
    }
    if (!isLoginPage) {
      getProfile();
    }
  }, [isLoginPage]);

  const handleLogout = async () => {
    const confirmLogout = window.confirm("Are you sure you want to logout?");
    if (!confirmLogout) return;

    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/admin/login');
      router.refresh();
    } catch (e) {
      console.error('Logout failed', e);
    }
  };

  if (isLoginPage) {
    return <>{children}</>;
  }

  const sidebarLinks = [
    { label: '📊 Dashboard Overview', href: '/admin/dashboard' },
    { label: '🛍️ Manage Catalog', href: '/admin/products' },
    { label: '📦 Orders Desk', href: '/admin/orders' },
    { label: '🏷️ Promo Banners', href: '/admin/offers' },
  ];

  return (
    <div className={styles.adminContainer}>
      {/* Left Sidebar */}
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <h2>Streevastras</h2>
          <span>Admin Portal</span>
        </div>

        <nav className={styles.nav}>
          {sidebarLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`${styles.navLink} ${pathname === link.href ? styles.navActive : ''}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className={styles.sidebarFooter}>
          <Link href="/" className={styles.publicLink}>
            &larr; View Customer Site
          </Link>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className={styles.workspace}>
        {/* Top Navbar */}
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <h3>Staff Workspace</h3>
          </div>
          <div className={styles.topbarRight}>
            <span className={styles.adminUser}>👤 Hi, {adminName}</span>
            <button onClick={handleLogout} className={styles.logoutBtn}>
              Logout
            </button>
          </div>
        </header>

        {/* Content viewport */}
        <main className={styles.mainContent}>
          {children}
        </main>
      </div>
    </div>
  );
}
