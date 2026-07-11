'use client';

import React, { useState } from 'react';
import { ProductImage } from '../lib/types';
import styles from './ImageGallery.module.css';

interface ImageGalleryProps {
  images?: ProductImage[];
  productName: string;
}

export default function ImageGallery({ images = [], productName }: ImageGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  // Fallback if no images are present
  const galleryImages = images.length > 0 
    ? [...images].sort((a, b) => a.sort_order - b.sort_order)
    : [{ id: 'placeholder', image_url: '/images/placeholder-product.jpg', sort_order: 1 }];

  return (
    <div className={styles.gallery}>
      {/* Main Image Display */}
      <div className={styles.mainWrapper}>
        <img 
          src={galleryImages[activeIndex].image_url} 
          alt={`${productName} - Shot ${activeIndex + 1}`} 
          className={styles.mainImage}
        />
      </div>

      {/* Thumbnails */}
      {galleryImages.length > 1 && (
        <div className={styles.thumbnails}>
          {galleryImages.map((img, index) => (
            <button
              key={img.id}
              onClick={() => setActiveIndex(index)}
              className={`${styles.thumbnailBtn} ${index === activeIndex ? styles.activeThumbnail : ''}`}
              aria-label={`View image ${index + 1} of ${productName}`}
            >
              <img 
                src={img.image_url} 
                alt={`${productName} thumbnail ${index + 1}`}
                className={styles.thumbnailImg}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
