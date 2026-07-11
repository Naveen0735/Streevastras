import React, { Suspense } from 'react';
import { db } from '@/lib/db';
import ProductCard from '@/components/ProductCard';
import FilterPanel from './FilterPanel';
import styles from './Shop.module.css';

// Ensure the page is dynamic due to search params
export const dynamic = 'force-dynamic';

interface ShopPageProps {
  searchParams: Promise<{
    category?: string;
    color?: string;
    size?: string;
    sort?: string;
    minPrice?: string;
    maxPrice?: string;
    q?: string;
  }>;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  // Await search params in Next.js 15+
  const params = await searchParams;
  
  const category = params.category || '';
  const color = params.color || '';
  const size = params.size || '';
  const sort = params.sort || 'newest';
  const minPrice = params.minPrice ? Number(params.minPrice) : 0;
  const maxPrice = params.maxPrice ? Number(params.maxPrice) : 99999;
  const query = params.q || '';

  // 1. Fetch raw products from database (including nested variants and images)
  const products = await db.getProducts({ category, query });

  // 2. Perform in-memory filtering for deep variant relations (color, size, price, active state)
  let filtered = products.filter(p => {
    // Only display active products
    if (!p.is_active) return false;

    // Check size filter
    if (size && p.variants) {
      const hasSize = p.variants.some(v => v.size === size && v.stock_quantity > 0);
      if (!hasSize) return false;
    }

    // Check color filter
    if (color && p.variants) {
      const hasColor = p.variants.some(v => v.color.toLowerCase() === color.toLowerCase());
      if (!hasColor) return false;
    }

    // Check price bounds (use offer_price if available, otherwise original price)
    const activePrice = p.offer_price !== null ? p.offer_price : p.price;
    if (activePrice < minPrice || activePrice > maxPrice) {
      return false;
    }

    return true;
  });

  // 3. Sorting
  filtered.sort((a, b) => {
    const priceA = a.offer_price !== null ? a.offer_price : a.price;
    const priceB = b.offer_price !== null ? b.offer_price : b.price;

    if (sort === 'price-low') {
      return priceA - priceB;
    }
    if (sort === 'price-high') {
      return priceB - priceA;
    }
    // Default or 'newest'
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  return (
    <div className={`${styles.shopContainer} container`}>
      <div className={styles.header}>
        <h1 className={styles.title}>
          {category ? `${category} Collection` : 'All Collections'}
        </h1>
        <p className={styles.itemCount}>
          Showing {filtered.length} {filtered.length === 1 ? 'product' : 'products'}
        </p>
      </div>

      <div className={styles.layout}>
        {/* Sidebar Filters */}
        <Suspense fallback={<div className={styles.sidebarPlaceholder}>Loading Filters...</div>}>
          <FilterPanel />
        </Suspense>

        {/* Product Grid */}
        <div className={styles.content}>
          {filtered.length > 0 ? (
            <div className="product-grid">
              {filtered.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className={styles.noResults}>
              <span className={styles.noResultsIcon}>🛍️</span>
              <h3>No products found</h3>
              <p>We couldn't find any items matching your selected filters. Try widening your price range or clearing search criteria.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
