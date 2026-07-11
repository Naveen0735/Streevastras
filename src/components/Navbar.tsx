'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCart } from './CartContext';
import styles from './Navbar.module.css';

export default function Navbar() {
  const { cartCount } = useCart();
  const pathname = usePathname();
  const router = useRouter();
  
  const [user, setUser] = useState<{ name: string; role: string } | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Check login state
  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setUser({ name: data.user.name, role: data.user.role });
        } else {
          setUser(null);
        }
      } catch (e) {
        setUser(null);
      }
    }
    
    checkAuth();
  }, [pathname]); // Refresh on route change

  const handleLogout = async () => {
    const confirmLogout = window.confirm("Are you sure you want to logout?");
    if (!confirmLogout) return;

    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setUser(null);
      router.push('/');
      router.refresh();
    } catch (e) {
      console.error('Logout failed', e);
    }
  };

  const navLinks = [
    { label: 'Home', href: '/' },
    { label: 'Shop All', href: '/shop' },
    { label: 'Kurta Sets', href: '/shop?category=Kurta+Sets' },
    { label: 'Sarees', href: '/shop?category=Sarees' },
    { label: 'Dupattas', href: '/shop?category=Dupattas' },
  ];

  return (
    <header className={styles.header}>
      {/* Promo banner */}
      <div className={styles.promoBanner}>
        Buy Any 2 Kurta Sets @ ₹1500! Elegant designs, free shipping on orders above ₹1000.
      </div>
      
      <div className={`${styles.navContainer} container`}>
        {/* Mobile menu button */}
        <button 
          className={styles.menuToggle} 
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle Navigation Menu"
        >
          <span className={`${styles.hamburger} ${mobileMenuOpen ? styles.open : ''}`}></span>
        </button>

        {/* Logo */}
        <Link href="/" className={styles.logo}>
          Streevastras
          <span className={styles.logoSubtitle}>Elegance in Every Thread</span>
        </Link>

        {/* Navigation Links */}
        <nav className={`${styles.nav} ${mobileMenuOpen ? styles.navActive : ''}`}>
          <ul className={styles.navList}>
            {navLinks.map((link) => (
              <li key={link.href} className={styles.navItem}>
                <Link 
                  href={link.href} 
                  className={`${styles.navLink} ${pathname === link.href ? styles.active : ''}`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* User and Cart Actions */}
        <div className={styles.actions}>
          {user ? (
            <div className={styles.userMenu}>
              <Link href={user.role === 'admin' ? '/admin/dashboard' : '/dashboard'} className={styles.accountBtn}>
                Hi, {user.name.split(' ')[0]}
              </Link>
              <button onClick={handleLogout} className={styles.logoutBtn}>
                Logout
              </button>
            </div>
          ) : (
            <Link href="/login" className={styles.loginLink}>
              Login
            </Link>
          )}

          {/* Cart Icon */}
          <Link href="/cart" className={styles.cartIcon}>
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              fill="none" 
              viewBox="0 0 24 24" 
              strokeWidth={1.5} 
              stroke="currentColor" 
              className={styles.cartSvg}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
            </svg>
            {cartCount > 0 && <span className={styles.cartBadge}>{cartCount}</span>}
          </Link>
        </div>
      </div>
    </header>
  );
}
