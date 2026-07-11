import React from 'react';
import Link from 'next/link';
import styles from './Footer.module.css';

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`${styles.container} container`}>
        <div className={styles.grid}>
          {/* Brand Info */}
          <div className={styles.brandCol}>
            <h3 className={styles.logo}>Streevastras</h3>
            <p className={styles.tagline}>Elegance in Every Thread</p>
            <p className={styles.description}>
              Celebrating traditional craftsmanship and modern silhouettes. We bring you handpicked curation of premium kurta sets, designer sarees, and pure organza dupattas.
            </p>
          </div>

          {/* Categories */}
          <div className={styles.linksCol}>
            <h4 className={styles.heading}>Shop Collections</h4>
            <ul className={styles.links}>
              <li><Link href="/shop?category=Kurta+Sets">Kurta Sets</Link></li>
              <li><Link href="/shop?category=Sarees">Sarees</Link></li>
              <li><Link href="/shop?category=Dupattas">Dupattas</Link></li>
              <li><Link href="/shop">New Arrivals</Link></li>
            </ul>
          </div>

          {/* Quick links */}
          <div className={styles.linksCol}>
            <h4 className={styles.heading}>Customer Care</h4>
            <ul className={styles.links}>
              <li><Link href="/login">My Account</Link></li>
              <li><Link href="/cart">Shopping Cart</Link></li>
              <li><a href="#shipping">Shipping & Returns</a></li>
              <li><a href="#size-chart">Size Guide</a></li>
            </ul>
          </div>

          {/* Contact Details */}
          <div className={styles.contactCol}>
            <h4 className={styles.heading}>Get In Touch</h4>
            <p className={styles.contactText}>
              <strong>Address:</strong> Kothavalasa, Mangalapalem, Vizianagaram
            </p>
            <p className={styles.contactText}>
              <strong>Email:</strong> streevastras01@gmail.com
            </p>
            <p className={styles.contactText}>
              <strong>Phone:</strong> +91 91828 93500
            </p>
          </div>
        </div>

        <div className={styles.bottom}>
          <p className={styles.copyright}>
            &copy; {new Date().getFullYear()} Streevastras. All Rights Reserved. Designed with love in India.
          </p>
          <div className={styles.adminLinkContainer}>
            <Link href="/admin/login" className={styles.adminLink}>
              Staff Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
