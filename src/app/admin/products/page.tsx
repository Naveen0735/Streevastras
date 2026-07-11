'use client';

import React, { useState, useEffect } from 'react';
import { Product, ProductVariant, ProductImage } from '@/lib/types';
import styles from './Products.module.css';

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    category: 'Kurta Sets' as Product['category'],
    fabric: '',
    price: '',
    offer_price: '',
    set_contents: ''
  });

  const [variantsList, setVariantsList] = useState<Omit<ProductVariant, 'id' | 'product_id'>[]>([]);
  const [newVariant, setNewVariant] = useState({
    size: 'M',
    color: 'Maroon',
    color_code: '#800000',
    stock_quantity: 10
  });

  // Simulated image uploads
  const [imagesList, setImagesList] = useState<{ image_url: string; sort_order: number }[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await fetch('/api/products');
      const data = await res.json();
      if (data.success) {
        setProducts(data.products);
      }
    } catch (e) {
      setErrorMsg('Failed to load products list.');
    } finally {
      setLoading(false);
    }
  };

  const handleProductChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setProductForm({ ...productForm, [e.target.name]: e.target.value });
  };

  // Variants management
  const addVariant = () => {
    const isDuplicate = variantsList.some(v => v.size === newVariant.size && v.color.toLowerCase() === newVariant.color.toLowerCase());
    if (isDuplicate) {
      alert('This size/color combination already exists in variants.');
      return;
    }
    setVariantsList([...variantsList, { ...newVariant }]);
  };

  const removeVariant = (index: number) => {
    setVariantsList(variantsList.filter((_, idx) => idx !== index));
  };

  const updateVariantStock = (index: number, val: number) => {
    setVariantsList(prev => prev.map((v, i) => i === index ? { ...v, stock_quantity: Math.max(0, v.stock_quantity + val) } : v));
  };

  // Images management
  const addImage = () => {
    if (!imageUrlInput) return;
    setImagesList([...imagesList, { image_url: imageUrlInput, sort_order: imagesList.length + 1 }]);
    setImageUrlInput('');
  };

  const removeImage = (index: number) => {
    setImagesList(imagesList.filter((_, idx) => idx !== index).map((img, idx) => ({ ...img, sort_order: idx + 1 })));
  };

  // Form submit (Add or Edit)
  const handleSubmitProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (variantsList.length === 0) {
      setErrorMsg('Please add at least one size/color variant for the product.');
      return;
    }

    const payload = {
      product: {
        name: productForm.name,
        description: productForm.description,
        category: productForm.category,
        fabric: productForm.fabric,
        price: Number(productForm.price),
        offer_price: productForm.offer_price ? Number(productForm.offer_price) : null,
        set_contents: productForm.set_contents
      },
      variants: variantsList,
      images: imagesList.length > 0 ? imagesList : [{ image_url: '/images/products/kurta1_front.jpg', sort_order: 1 }]
    };

    try {
      const url = editingId ? `/api/products/${editingId}` : '/api/products';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setSuccessMsg(editingId ? 'Product updated successfully.' : 'Product created successfully.');
        setIsModalOpen(false);
        setEditingId(null);
        resetForm();
        fetchProducts();
      } else {
        const err = await res.json();
        setErrorMsg(err.error || 'Failed to save product.');
      }
    } catch (e) {
      setErrorMsg('An error occurred during submission.');
    }
  };

  const handleEditClick = (p: Product) => {
    setEditingId(p.id);
    setProductForm({
      name: p.name,
      description: p.description,
      category: p.category,
      fabric: p.fabric,
      price: p.price.toString(),
      offer_price: p.offer_price ? p.offer_price.toString() : '',
      set_contents: p.set_contents
    });
    setVariantsList(p.variants || []);
    setImagesList(p.images || []);
    setIsModalOpen(true);
  };

  const handleDeactivate = async (id: string) => {
    if (!confirm('Are you sure you want to deactivate this product? It will hide from shop catalog.')) return;
    try {
      const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setSuccessMsg('Product deactivated successfully.');
        fetchProducts();
      }
    } catch (e) {
      setErrorMsg('Failed to deactivate product.');
    }
  };

  // Bulk Variant Stock Updater for currently visible list
  const handleBulkStockSave = async (product: Product, updatedVariants: ProductVariant[]) => {
    try {
      const res = await fetch('/api/products/' + product.id, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product: {},
          variants: updatedVariants
        })
      });
      if (res.ok) {
        setSuccessMsg(`Bulk stock saved for ${product.name}!`);
        fetchProducts();
      }
    } catch (e) {
      setErrorMsg('Failed bulk stock saving.');
    }
  };

  const resetForm = () => {
    setProductForm({
      name: '',
      description: '',
      category: 'Kurta Sets',
      fabric: '',
      price: '',
      offer_price: '',
      set_contents: ''
    });
    setVariantsList([]);
    setImagesList([]);
    setEditingId(null);
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2>Product Catalog Management</h2>
        <button onClick={() => { resetForm(); setIsModalOpen(true); }} className="btn btn-primary">
          ➕ Add New Product
        </button>
      </div>

      {successMsg && <div className={styles.successAlert}>{successMsg}</div>}
      {errorMsg && <div className={styles.errorAlert}>{errorMsg}</div>}

      {/* Catalog Table */}
      {loading ? (
        <p>Loading items...</p>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Image</th>
                <th>Name & Fabric</th>
                <th>Category</th>
                <th>Price (Offer)</th>
                <th>Variants & Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const img = p.images && p.images.length > 0 ? p.images[0].image_url : '/images/placeholder-product.jpg';
                return (
                  <tr key={p.id} className={!p.is_active ? styles.inactiveRow : ''}>
                    <td>
                      <img src={img} alt={p.name} className={styles.prodImg} />
                    </td>
                    <td>
                      <div className={styles.prodName}>
                        <strong>{p.name}</strong>
                        <span>{p.fabric}</span>
                      </div>
                    </td>
                    <td><span className={styles.catBadge}>{p.category}</span></td>
                    <td>
                      <div className={styles.priceCol}>
                        <strong>{formatCurrency(p.offer_price !== null ? p.offer_price : p.price)}</strong>
                        {p.offer_price !== null && <span className={styles.strikePrice}>{formatCurrency(p.price)}</span>}
                      </div>
                    </td>
                    <td>
                      {/* Bulk Quick Stock Inline Adjuster */}
                      <div className={styles.variantsCol}>
                        {p.variants?.map((v, index) => (
                          <div key={v.id} className={styles.variantStockRow}>
                            <span>{v.color} ({v.size}):</span>
                            <div className={styles.stockControl}>
                              <button 
                                onClick={() => {
                                  const updated = [...(p.variants || [])];
                                  updated[index].stock_quantity = Math.max(0, updated[index].stock_quantity - 1);
                                  handleBulkStockSave(p, updated);
                                }} 
                                className={styles.stockBtn}
                              >
                                -
                              </button>
                              <strong className={v.stock_quantity === 0 ? styles.outOfStock : ''}>
                                {v.stock_quantity}
                              </strong>
                              <button 
                                onClick={() => {
                                  const updated = [...(p.variants || [])];
                                  updated[index].stock_quantity += 1;
                                  handleBulkStockSave(p, updated);
                                }} 
                                className={styles.stockBtn}
                              >
                                +
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </td>
                    <td>
                      <span className={p.is_active ? styles.activeBadge : styles.inactiveBadge}>
                        {p.is_active ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td>
                      <div className={styles.actionsCell}>
                        <button onClick={() => handleEditClick(p)} className={styles.editBtn}>
                          Edit
                        </button>
                        {p.is_active && (
                          <button onClick={() => handleDeactivate(p.id)} className={styles.deactivateBtn}>
                            Deactivate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Add/Edit Product Modal */}
      {isModalOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <h3>{editingId ? '✏️ Edit Product' : '➕ Add Product Details'}</h3>
              <button onClick={() => setIsModalOpen(false)} className={styles.closeBtn}>&times;</button>
            </div>
            
            <form onSubmit={handleSubmitProduct} className={styles.modalForm}>
              <div className={styles.formScroll}>
                {/* Basic Fields */}
                <div className="form-group">
                  <label className="form-label">Product Name</label>
                  <input
                    type="text"
                    name="name"
                    value={productForm.name}
                    onChange={handleProductChange}
                    className="form-input"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    name="description"
                    value={productForm.description}
                    onChange={handleProductChange}
                    className="form-input"
                    rows={3}
                    required
                  />
                </div>

                <div className={styles.modalRow}>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label className="form-label">Category</label>
                    <select
                      name="category"
                      value={productForm.category}
                      onChange={handleProductChange}
                      className="form-input"
                    >
                      <option value="Kurta Sets">Kurta Sets</option>
                      <option value="Sarees">Sarees</option>
                      <option value="Dupattas">Dupattas</option>
                    </select>
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label className="form-label">Fabric</label>
                    <input
                      type="text"
                      name="fabric"
                      value={productForm.fabric}
                      onChange={handleProductChange}
                      className="form-input"
                      placeholder="e.g. Rayon Silk"
                      required
                    />
                  </div>
                </div>

                <div className={styles.modalRow}>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label className="form-label">Price (INR)</label>
                    <input
                      type="number"
                      name="price"
                      value={productForm.price}
                      onChange={handleProductChange}
                      className="form-input"
                      required
                    />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label className="form-label">Offer Price (Optional)</label>
                    <input
                      type="number"
                      name="offer_price"
                      value={productForm.offer_price}
                      onChange={handleProductChange}
                      className="form-input"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Set Contents</label>
                  <input
                    type="text"
                    name="set_contents"
                    value={productForm.set_contents}
                    onChange={handleProductChange}
                    className="form-input"
                    placeholder="e.g. 3 piece: Kurta, Pants, Dupatta"
                    required
                  />
                </div>

                {/* Simulated Image Uploads Section */}
                <div className={styles.modalSection}>
                  <h4 className={styles.sectionTitle}>Product Images (Simulated Upload)</h4>
                  <div className={styles.imgInputRow}>
                    <input
                      type="text"
                      placeholder="Paste Image URL or simulated path (e.g. /images/products/kurta1_front.jpg)"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      className="form-input"
                      style={{ flex: 1 }}
                    />
                    <button type="button" onClick={addImage} className="btn btn-secondary" style={{ padding: '10px 15px' }}>
                      Add
                    </button>
                  </div>

                  {imagesList.length > 0 && (
                    <div className={styles.imageGrid}>
                      {imagesList.map((img, idx) => (
                        <div key={idx} className={styles.imageCard}>
                          <img src={img.image_url} alt="product" />
                          <span>Sort: {img.sort_order}</span>
                          <button type="button" onClick={() => removeImage(idx)}>&times;</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Variants Creator Section */}
                <div className={styles.modalSection}>
                  <h4 className={styles.sectionTitle}>Product Sizes & Color Stock</h4>
                  <div className={styles.variantBuilderRow}>
                    <select
                      value={newVariant.size}
                      onChange={(e) => setNewVariant({ ...newVariant, size: e.target.value })}
                      className="form-input"
                      style={{ width: '80px' }}
                    >
                      <option value="S">S</option>
                      <option value="M">M</option>
                      <option value="L">L</option>
                      <option value="XL">XL</option>
                      <option value="FS">FS</option>
                    </select>

                    <input
                      type="text"
                      value={newVariant.color}
                      onChange={(e) => setNewVariant({ ...newVariant, color: e.target.value })}
                      className="form-input"
                      placeholder="Color Name"
                      style={{ flex: 2 }}
                    />

                    <input
                      type="color"
                      value={newVariant.color_code}
                      onChange={(e) => setNewVariant({ ...newVariant, color_code: e.target.value })}
                      className="form-input"
                      style={{ width: '50px', padding: '0', cursor: 'pointer' }}
                    />

                    <input
                      type="number"
                      value={newVariant.stock_quantity}
                      onChange={(e) => setNewVariant({ ...newVariant, stock_quantity: Number(e.target.value) })}
                      className="form-input"
                      placeholder="Stock"
                      style={{ width: '90px' }}
                      min="0"
                    />

                    <button type="button" onClick={addVariant} className="btn btn-secondary" style={{ padding: '10px 15px' }}>
                      Add
                    </button>
                  </div>

                  {variantsList.length > 0 && (
                    <div className={styles.variantsList}>
                      {variantsList.map((v, idx) => (
                        <div key={idx} className={styles.variantBadge}>
                          <span className={styles.variantSwatch} style={{ backgroundColor: v.color_code }}></span>
                          <span>
                            {v.color} ({v.size}) - Stock:{' '}
                          </span>
                          <div className={styles.badgeControls}>
                            <button type="button" onClick={() => updateVariantStock(idx, -1)}>-</button>
                            <strong>{v.stock_quantity}</strong>
                            <button type="button" onClick={() => updateVariantStock(idx, 1)}>+</button>
                          </div>
                          <button type="button" onClick={() => removeVariant(idx)} className={styles.delBadge}>
                            &times;
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className={styles.modalFooter}>
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Save Product Changes' : 'Create Product'}
                </button>
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
