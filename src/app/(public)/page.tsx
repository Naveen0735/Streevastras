import React from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import ProductCard from '@/components/ProductCard';
import styles from './Home.module.css';

export const revalidate = 60; // Revalidate every minute

export default async function HomePage() {
  // Fetch active products from DB
  const allProducts = await db.getProducts();
  const featuredProducts = allProducts.filter(p => p.is_active).slice(0, 4);

  const categories = [
    {
      name: 'Kurta Sets',
      description: 'Elegant 2pc & 3pc sets crafted in silk and cotton.',
      image: '/images/products/kurta1_front.jpg',
      href: '/shop?category=Kurta+Sets',
    },
    {
      name: 'Sarees',
      description: 'Traditional Banarasi and lightweight Chanderi weave.',
      image: '/images/products/saree1_front.jpg',
      href: '/shop?category=Sarees',
    },
    {
      name: 'Dupattas',
      description: 'Artisanal Phulkari and hand-painted organza drapes.',
      image: '/images/products/dupatta1_front.jpg',
      href: '/shop?category=Dupattas',
    },
  ];

  return (
    <div className={styles.home}>
      {/* Hero Banner */}
      <section className={styles.hero}>
        <div className={styles.heroOverlay}></div>
        <div className={`${styles.heroContent} container`}>
          <span className={styles.heroSubtitle}>Streevastras Boutique</span>
          <h1 className={styles.heroTitle}>Elegance in Every Thread</h1>
          <p className={styles.heroText}>
            Adorn yourself in premium ethnic wear designed to celebrate heritage, grace, and contemporary style. Crafted from finest Rayon Silk, Chanderi, and Mulmul.
          </p>
          <div className={styles.heroBtnGroup}>
            <Link href="/shop" className="btn btn-accent">
              Explore Catalog
            </Link>
            <Link href="/shop?category=Kurta+Sets" className="btn btn-secondary" style={{ borderColor: '#ffffff', color: '#ffffff' }}>
              Kurta Collection
            </Link>
          </div>
        </div>
      </section>

      {/* Special Offer Banner */}
      <section className={styles.promoSection}>
        <div className={`${styles.promoContainer} container`}>
          <div className={styles.promoCard}>
            <span className={styles.promoTag}>Festive Combo Deal</span>
            <h3>Buy Any 2 Kurta Sets @ ₹1500</h3>
            <p>Mix and match any colors or sizes. Discount applies automatically during checkout!</p>
            <Link href="/shop?category=Kurta+Sets" className={styles.promoLink}>
              Shop Eligible Sets &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* Category Grid */}
      <section className={`${styles.categories} container`}>
        <h2 className={styles.sectionTitle}>Shop by Category</h2>
        <p className={styles.sectionSubtitle}>Handcrafted collections tailored for every occasion</p>
        
        <div className={styles.categoryGrid}>
          {categories.map((cat) => (
            <div key={cat.name} className={styles.categoryCard}>
              <div className={styles.catImageWrapper}>
                <img src={cat.image} alt={cat.name} className={styles.catImage} />
                <div className={styles.catOverlay}></div>
              </div>
              <div className={styles.catDetails}>
                <h3>{cat.name}</h3>
                <p>{cat.description}</p>
                <Link href={cat.href} className="btn btn-secondary">
                  View Range
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className={`${styles.featured} container`}>
        <div className={styles.featuredHeader}>
          <div>
            <h2 className={styles.sectionTitle}>New Arrivals</h2>
            <p className={styles.sectionSubtitle}>Fresh picks from our weavers, ready to grace your wardrobe</p>
          </div>
          <Link href="/shop" className={styles.seeAllLink}>
            See All Products &rarr;
          </Link>
        </div>

        <div className="product-grid">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Brand Values */}
      <section className={styles.valuesSection}>
        <div className={`${styles.valuesGrid} container`}>
          <div className={styles.valueCard}>
            <div className={styles.valueIcon}>🪡</div>
            <h3>Artisanal Quality</h3>
            <p>Each piece is curated with high-density embroidery and hand block prints from local weavers.</p>
          </div>
          <div className={styles.valueCard}>
            <div className={styles.valueIcon}>📦</div>
            <h3>Pan-India Shipping</h3>
            <p>We deliver safely to all pin codes in India, with order tracking support.</p>
          </div>
          <div className={styles.valueCard}>
            <div className={styles.valueIcon}>💬</div>
            <h3>Dedicated Support</h3>
            <p>We are here to assist you with sizing, materials, or order updates at every step.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
