import React from 'react';
import Link from 'next/link';
import { Product } from '../lib/types';
import styles from './ProductCard.module.css';

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { id, name, category, fabric, price, offer_price, images, variants } = product;

  // Primary image fallback
  const displayImage = images && images.length > 0 ? images[0].image_url : '/images/placeholder-product.jpg';

  // Calculate total stock
  const totalStock = variants ? variants.reduce((sum, v) => sum + v.stock_quantity, 0) : 0;
  const isOutOfStock = totalStock === 0;
  const isLowStock = !isOutOfStock && totalStock < 8; // alert on low total stock

  // Format currency
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  // Determine if eligible for combo offer
  const isEligibleForCombo = category === 'Kurta Sets';

  return (
    <div className={styles.card}>
      <Link href={`/product/${id}`} className={styles.imageLink}>
        {/* Offer badge */}
        {isEligibleForCombo && (
          <span className={`${styles.badge} ${styles.comboBadge}`}>
            Buy 2 @ ₹1500
          </span>
        )}
        
        {/* Stock alerts */}
        {isOutOfStock && (
          <span className={`${styles.badge} ${styles.outOfStockBadge}`}>
            Out of Stock
          </span>
        )}
        {!isOutOfStock && isLowStock && (
          <span className={`${styles.badge} ${styles.lowStockBadge}`}>
            Only {totalStock} Left
          </span>
        )}

        {/* Product Image */}
        <div className={styles.imageWrapper}>
          <img 
            src={displayImage} 
            alt={name} 
            className={styles.image}
            loading="lazy"
          />
        </div>
      </Link>

      <div className={styles.details}>
        <div className={styles.meta}>
          <span className={styles.category}>{category}</span>
          <span className={styles.fabric}>{fabric}</span>
        </div>
        
        <Link href={`/product/${id}`} className={styles.nameLink}>
          <h3 className={styles.name}>{name}</h3>
        </Link>

        <div className={styles.priceRow}>
          {offer_price !== null ? (
            <>
              <span className={styles.offerPrice}>{formatCurrency(offer_price)}</span>
              <span className={styles.originalPrice}>{formatCurrency(price)}</span>
            </>
          ) : (
            <span className={styles.price}>{formatCurrency(price)}</span>
          )}
        </div>

        <Link href={`/product/${id}`} className={styles.viewButton}>
          {isOutOfStock ? 'View Product' : 'Choose Size & Buy'}
        </Link>
      </div>
    </div>
  );
}
