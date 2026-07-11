'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Product, ProductVariant } from '@/lib/types';
import { useCart } from '@/components/CartContext';
import ImageGallery from '@/components/ImageGallery';
import styles from './ProductDetailsClient.module.css';

interface ProductDetailsClientProps {
  product: Product;
}

export default function ProductDetailsClient({ product }: ProductDetailsClientProps) {
  const router = useRouter();
  const { addToCart } = useCart();
  const { name, description, category, fabric, price, offer_price, set_contents, images, variants = [] } = product;

  // Group variants by color
  const colorsMap = new Map<string, { code: string; variants: ProductVariant[] }>();
  variants.forEach(v => {
    if (!colorsMap.has(v.color)) {
      colorsMap.set(v.color, { code: v.color_code, variants: [] });
    }
    colorsMap.get(v.color)!.variants.push(v);
  });

  const availableColors = Array.from(colorsMap.keys());
  
  // Interactive States
  const [selectedColor, setSelectedColor] = useState(availableColors[0] || '');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState(false);

  // Available sizes for the currently selected color
  const currentSizes = selectedColor 
    ? colorsMap.get(selectedColor)?.variants || [] 
    : [];

  // Reset size selection if color changes
  useEffect(() => {
    setSelectedSize('');
    setQuantity(1);
    setErrorMsg('');
  }, [selectedColor]);

  // Find currently selected variant
  const selectedVariant = currentSizes.find(v => v.size === selectedSize);
  const stockCount = selectedVariant ? selectedVariant.stock_quantity : 0;
  const isLowStock = selectedSize && stockCount > 0 && stockCount < 5;
  const isOutOfStock = selectedSize && stockCount === 0;

  // Formatting currency
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  const handleAddToCart = () => {
    if (!selectedColor) {
      setErrorMsg('Please choose a color.');
      return;
    }
    if (!selectedSize || !selectedVariant) {
      setErrorMsg('Please select your size.');
      return;
    }

    addToCart(product, selectedVariant, quantity);
    setSuccessMsg(true);
    setErrorMsg('');

    // Reset success message after 3 seconds
    setTimeout(() => {
      setSuccessMsg(false);
    }, 3000);
  };

  return (
    <div className={styles.detailGrid}>
      {/* Gallery Section */}
      <div className={styles.gallerySection}>
        <ImageGallery images={images} productName={name} />
      </div>

      {/* Info Section */}
      <div className={styles.infoSection}>
        <span className={styles.category}>{category}</span>
        <h1 className={styles.title}>{name}</h1>
        
        {/* Fabric detail */}
        <div className={styles.fabricBadge}>
          <strong>Fabric:</strong> {fabric}
        </div>

        {/* Pricing */}
        <div className={styles.priceContainer}>
          {offer_price !== null ? (
            <div className={styles.priceRow}>
              <span className={styles.offerPrice}>{formatCurrency(offer_price)}</span>
              <span className={styles.originalPrice}>{formatCurrency(price)}</span>
              <span className={styles.savings}>
                Save {formatCurrency(price - offer_price)}!
              </span>
            </div>
          ) : (
            <span className={styles.price}>{formatCurrency(price)}</span>
          )}
          <span className={styles.taxLabel}>Inclusive of all taxes</span>
        </div>

        {/* Combo tag */}
        {category === 'Kurta Sets' && (
          <div className={styles.comboOfferBanner}>
            🎁 <strong>Combo Offer:</strong> Add any other Kurta Set and buy both for just ₹1500!
          </div>
        )}

        {/* Color Selector */}
        {availableColors.length > 0 && (
          <div className={styles.selectorSection}>
            <h4 className={styles.selectorLabel}>
              Color: <strong>{selectedColor}</strong>
            </h4>
            <div className={styles.colorGrid}>
              {availableColors.map((colorName) => {
                const colorCode = colorsMap.get(colorName)?.code || '#ccc';
                return (
                  <button
                    key={colorName}
                    onClick={() => setSelectedColor(colorName)}
                    className={`${styles.colorBtn} ${selectedColor === colorName ? styles.colorActive : ''}`}
                    style={{ '--swatch-color': colorCode } as React.CSSProperties}
                    title={colorName}
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* Size Selector */}
        {selectedColor && (
          <div className={styles.selectorSection}>
            <h4 className={styles.selectorLabel}>
              Size: {selectedSize ? <strong>{selectedSize}</strong> : <span className={styles.placeholderText}>Choose size</span>}
            </h4>
            <div className={styles.sizeGrid}>
              {currentSizes.map((v) => {
                const sizeOutOfStock = v.stock_quantity === 0;
                return (
                  <button
                    key={v.id}
                    disabled={sizeOutOfStock}
                    onClick={() => setSelectedSize(v.size)}
                    className={`${styles.sizeBtn} ${selectedSize === v.size ? styles.sizeActive : ''} ${sizeOutOfStock ? styles.sizeDisabled : ''}`}
                  >
                    {v.size}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Set Contents details */}
        {set_contents && (
          <div className={styles.contentsCard}>
            <strong>Set Contents:</strong> {set_contents}
          </div>
        )}

        {/* Stock alerts & Quantity selection */}
        {selectedSize && (
          <div className={styles.purchaseControls}>
            {isOutOfStock ? (
              <div className={styles.stockAlertOut}>
                🚫 This size is currently Out of Stock.
              </div>
            ) : (
              <>
                {isLowStock && (
                  <div className={styles.stockAlertLow}>
                    ⚠️ Hurry! Only <strong>{stockCount}</strong> pcs left in stock!
                  </div>
                )}

                <div className={styles.quantityRow}>
                  <label htmlFor="qtySelect" className={styles.qtyLabel}>Quantity:</label>
                  <div className={styles.qtySelector}>
                    <button 
                      onClick={() => setQuantity(prev => Math.max(1, prev - 1))}
                      className={styles.qtyBtn}
                    >
                      -
                    </button>
                    <span className={styles.qtyVal}>{quantity}</span>
                    <button 
                      onClick={() => setQuantity(prev => Math.min(stockCount, prev + 1))}
                      className={styles.qtyBtn}
                    >
                      +
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Errors & Add to Cart button */}
        <div className={styles.actionRow}>
          {errorMsg && <div className={styles.errorText}>{errorMsg}</div>}
          {successMsg && (
            <div className={styles.successText}>
              ✓ Added to Cart! <a href="/cart" className={styles.cartLink}>Go to Cart &rarr;</a>
            </div>
          )}

          <button
            onClick={handleAddToCart}
            disabled={isOutOfStock || !selectedColor || !selectedSize}
            className={`btn btn-primary ${styles.addToCartBtn} ${(isOutOfStock || !selectedColor || !selectedSize) ? 'btn-disabled' : ''}`}
          >
            {isOutOfStock ? 'Sold Out' : 'Add To Cart'}
          </button>
        </div>

        {/* Description */}
        <div className={styles.descriptionSection}>
          <h3>Product Details</h3>
          <p>{description}</p>
        </div>
      </div>
    </div>
  );
}
