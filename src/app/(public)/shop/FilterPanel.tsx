'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import styles from './FilterPanel.module.css';

const categories = ['Kurta Sets', 'Sarees', 'Dupattas'];
const sizes = ['S', 'M', 'L', 'XL', 'FS'];
const colors = [
  { name: 'Maroon', hex: '#800000' },
  { name: 'Emerald Green', hex: '#046307' },
  { name: 'Indigo Blue', hex: '#4b0082' },
  { name: 'Teal', hex: '#008080' },
  { name: 'Magenta Pink', hex: '#FF007F' },
  { name: 'Mustard Yellow', hex: '#E1AD01' },
  { name: 'Crimson Red', hex: '#DC143C' },
  { name: 'Sage Green', hex: '#8FBC8F' }
];

export default function FilterPanel() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // State initialized from searchParams
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  const [selectedSize, setSelectedSize] = useState(searchParams.get('size') || '');
  const [selectedColor, setSelectedColor] = useState(searchParams.get('color') || '');
  const [priceRange, setPriceRange] = useState({
    min: searchParams.get('minPrice') || '',
    max: searchParams.get('maxPrice') || ''
  });
  const [sortBy, setSortBy] = useState(searchParams.get('sort') || 'newest');

  // Synchronize state with URL changes
  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || '');
    setSelectedSize(searchParams.get('size') || '');
    setSelectedColor(searchParams.get('color') || '');
    setPriceRange({
      min: searchParams.get('minPrice') || '',
      max: searchParams.get('maxPrice') || ''
    });
    setSortBy(searchParams.get('sort') || 'newest');
  }, [searchParams]);

  const applyFilters = (updates: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());
    
    // Apply updates
    Object.entries(updates).forEach(([key, value]) => {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });

    router.push(`/shop?${params.toString()}`);
  };

  const handleCategorySelect = (cat: string) => {
    const newVal = selectedCategory === cat ? '' : cat;
    setSelectedCategory(newVal);
    applyFilters({ category: newVal });
  };

  const handleSizeSelect = (sz: string) => {
    const newVal = selectedSize === sz ? '' : sz;
    setSelectedSize(newVal);
    applyFilters({ size: newVal });
  };

  const handleColorSelect = (colName: string) => {
    const newVal = selectedColor === colName ? '' : colName;
    setSelectedColor(newVal);
    applyFilters({ color: newVal });
  };

  const handlePriceChange = (type: 'min' | 'max', val: string) => {
    setPriceRange(prev => ({ ...prev, [type]: val }));
  };

  const handlePriceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyFilters({
      minPrice: priceRange.min,
      maxPrice: priceRange.max
    });
  };

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSortBy(val);
    applyFilters({ sort: val });
  };

  const clearAll = () => {
    setSelectedCategory('');
    setSelectedSize('');
    setSelectedColor('');
    setPriceRange({ min: '', max: '' });
    setSortBy('newest');
    router.push('/shop');
  };

  const hasActiveFilters = !!(selectedCategory || selectedSize || selectedColor || priceRange.min || priceRange.max || sortBy !== 'newest');
  const [mobileExpanded, setMobileExpanded] = useState(false);

  return (
    <aside className={`${styles.sidebar} ${mobileExpanded ? styles.sidebarExpanded : ''}`}>
      {/* Mobile Toggle Bar */}
      <div className={styles.mobileToggleRow}>
        <button 
          type="button" 
          onClick={() => setMobileExpanded(!mobileExpanded)} 
          className={styles.mobileToggleBtn}
        >
          {mobileExpanded ? '✕ Hide Filters & Sort' : '🔍 Show Filters & Sort'}
        </button>
        {hasActiveFilters && (
          <button onClick={clearAll} className={styles.clearBtn}>
            Clear All
          </button>
        )}
      </div>

      <div className={styles.filterContent}>
        <div className={styles.sectionHeader}>
          <h3>Sort & Filter</h3>
          {hasActiveFilters && (
            <button onClick={clearAll} className={styles.clearBtn}>
              Clear All
            </button>
          )}
        </div>

        {/* Sort Section */}
        <div className={styles.filterSection}>
          <h4 className={styles.sectionTitle}>Sort By</h4>
          <select value={sortBy} onChange={handleSortChange} className={styles.sortSelect}>
            <option value="newest">Newest Arrivals</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
          </select>
        </div>

        {/* Category Section */}
        <div className={styles.filterSection}>
          <h4 className={styles.sectionTitle}>Category</h4>
          <div className={styles.list}>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => handleCategorySelect(cat)}
                className={`${styles.filterItem} ${selectedCategory === cat ? styles.itemActive : ''}`}
              >
                <span className={styles.checkbox}>
                  {selectedCategory === cat && '✓'}
                </span>
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Color Section */}
        <div className={styles.filterSection}>
          <h4 className={styles.sectionTitle}>Colors</h4>
          <div className={styles.colorGrid}>
            {colors.map((col) => (
              <button
                key={col.name}
                type="button"
                onClick={() => handleColorSelect(col.name)}
                className={`${styles.colorSwatch} ${selectedColor === col.name ? styles.swatchActive : ''}`}
                style={{ '--swatch-color': col.hex } as React.CSSProperties}
                title={col.name}
                aria-label={`Filter by color ${col.name}`}
              >
                {selectedColor === col.name && (
                  <span className={styles.checkMark}>✓</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Size Section */}
        <div className={styles.filterSection}>
          <h4 className={styles.sectionTitle}>Sizes</h4>
          <div className={styles.sizeGrid}>
            {sizes.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => handleSizeSelect(sz)}
                className={`${styles.sizeBtn} ${selectedSize === sz ? styles.sizeActive : ''}`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>

        {/* Price Range Section */}
        <div className={styles.filterSection}>
          <h4 className={styles.sectionTitle}>Price Range (₹)</h4>
          <form onSubmit={handlePriceSubmit} className={styles.priceForm}>
            <div className={styles.priceInputs}>
              <input
                type="number"
                placeholder="Min"
                value={priceRange.min}
                onChange={(e) => handlePriceChange('min', e.target.value)}
                className={styles.priceInput}
                min="0"
              />
              <span className={styles.rangeDivider}>to</span>
              <input
                type="number"
                placeholder="Max"
                value={priceRange.max}
                onChange={(e) => handlePriceChange('max', e.target.value)}
                className={styles.priceInput}
                min="0"
              />
            </div>
            <button type="submit" className="btn btn-secondary" style={{ padding: '8px 16px', fontSize: '12px', width: '100%', marginTop: '10px' }}>
              Apply Price
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
