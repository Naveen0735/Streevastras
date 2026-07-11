'use client';

import React from 'react';
import Link from 'next/link';
import { useCart } from '@/components/CartContext';
import styles from './CartClient.module.css';

export default function CartClient() {
  const { 
    cart, 
    updateQuantity, 
    removeFromCart, 
    clearCart, 
    subtotal, 
    discount, 
    total 
  } = useCart();

  const shippingThreshold = 1000;
  const shippingFee = subtotal >= shippingThreshold || subtotal === 0 ? 0 : 99;
  const grandTotal = total + shippingFee;

  // Format currency helper
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  if (cart.length === 0) {
    return (
      <div className={styles.emptyCart}>
        <span className={styles.emptyCartIcon}>🛒</span>
        <h2>Your Cart is Empty</h2>
        <p>Before you checkout, you must add some beautiful ethnic wear products to your cart. Explore our stunning kurta sets and sarees.</p>
        <Link href="/shop" className="btn btn-primary">
          Start Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.cartGrid}>
      {/* Cart Items List */}
      <div className={styles.itemsSection}>
        <div className={styles.itemsHeader}>
          <h2>Shopping Cart ({cart.length} {cart.length === 1 ? 'item' : 'items'})</h2>
          <button onClick={clearCart} className={styles.clearBtn}>
            Clear Cart
          </button>
        </div>

        <div className={styles.itemList}>
          {cart.map((item) => {
            const displayImage = item.product.images && item.product.images.length > 0 
              ? item.product.images[0].image_url 
              : '/images/placeholder-product.jpg';
              
            const itemPrice = item.product.offer_price !== null ? item.product.offer_price : item.product.price;
            
            return (
              <div key={item.id} className={styles.cartItem}>
                <div className={styles.itemImageWrapper}>
                  <img src={displayImage} alt={item.product.name} className={styles.itemImage} />
                </div>
                
                <div className={styles.itemDetails}>
                  <div className={styles.itemInfo}>
                    <span className={styles.itemCategory}>{item.product.category}</span>
                    <Link href={`/product/${item.product.id}`}>
                      <h3 className={styles.itemName}>{item.product.name}</h3>
                    </Link>
                    <p className={styles.itemMeta}>
                      Color: <strong>{item.variant.color}</strong> | Size: <strong>{item.variant.size}</strong>
                    </p>
                  </div>

                  <div className={styles.itemControls}>
                    {/* Quantity Selector */}
                    <div className={styles.qtyContainer}>
                      <button 
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className={styles.qtyBtn}
                      >
                        -
                      </button>
                      <span className={styles.qtyVal}>{item.quantity}</span>
                      <button 
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className={styles.qtyBtn}
                        disabled={item.quantity >= item.variant.stock_quantity}
                      >
                        +
                      </button>
                    </div>

                    <button 
                      onClick={() => removeFromCart(item.id)}
                      className={styles.removeBtn}
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <div className={styles.itemPricing}>
                  <span className={styles.itemPriceVal}>{formatCurrency(itemPrice * item.quantity)}</span>
                  {item.quantity > 1 && (
                    <span className={styles.itemUnitPrice}>
                      ({formatCurrency(itemPrice)} each)
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Summary Sidebar */}
      <div className={styles.summarySection}>
        <div className={styles.summaryCard}>
          <h3>Order Summary</h3>
          
          <div className={styles.summaryRow}>
            <span>Subtotal</span>
            <span>{formatCurrency(subtotal)}</span>
          </div>

          {discount > 0 && (
            <div className={`${styles.summaryRow} ${styles.discountRow}`}>
              <span>Combo Discount Applied</span>
              <span>-{formatCurrency(discount)}</span>
            </div>
          )}

          <div className={styles.summaryRow}>
            <span>Shipping</span>
            <span>{shippingFee === 0 ? <strong className={styles.freeShipping}>FREE</strong> : formatCurrency(shippingFee)}</span>
          </div>

          {shippingFee > 0 && (
            <p className={styles.shippingNotice}>
              Add <strong>{formatCurrency(shippingThreshold - subtotal)}</strong> more to unlock FREE shipping!
            </p>
          )}

          <div className={`${styles.summaryRow} ${styles.totalRow}`}>
            <span>Total</span>
            <span>{formatCurrency(grandTotal)}</span>
          </div>

          <Link href="/checkout" className={`btn btn-primary ${styles.checkoutBtn}`}>
            Proceed to Checkout
          </Link>

          <div className={styles.trustBadges}>
            <p>🔒 Secure checkout simulation</p>
            <p>📦 5-7 days express shipping in India</p>
          </div>
        </div>
      </div>
    </div>
  );
}
