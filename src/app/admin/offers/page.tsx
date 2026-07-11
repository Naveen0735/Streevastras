'use client';

import React, { useState, useEffect } from 'react';
import { OfferBanner } from '@/lib/types';
import styles from './Offers.module.css';

export default function AdminOffersPage() {
  const [offers, setOffers] = useState<OfferBanner[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingOffer, setEditingOffer] = useState<OfferBanner | null>(null);
  
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [saveLoading, setSaveLoading] = useState(false);

  useEffect(() => {
    fetchOffers();
  }, []);

  const fetchOffers = async () => {
    try {
      const res = await fetch('/api/admin/offers');
      const data = await res.json();
      if (data.success) {
        setOffers(data.offers);
      }
    } catch (e) {
      setErrorMsg('Failed to load campaigns list.');
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (offer: OfferBanner) => {
    // Format date string for datetime-local input field (YYYY-MM-DDThh:mm)
    const rawDate = new Date(offer.expires_at);
    const tzOffset = rawDate.getTimezoneOffset() * 60000; // offset in milliseconds
    const localISOTime = (new Date(rawDate.getTime() - tzOffset)).toISOString().slice(0, 16);

    setEditingOffer({
      ...offer,
      expires_at: localISOTime
    });
  };

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (!editingOffer) return;
    const { name, value } = e.target;
    setEditingOffer({
      ...editingOffer,
      [name]: value
    });
  };

  const handleToggleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!editingOffer) return;
    setEditingOffer({
      ...editingOffer,
      is_active: e.target.checked
    });
  };

  const handleSaveOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOffer) return;

    setSaveLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await fetch('/api/admin/offers', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingOffer.id,
          title: editingOffer.title,
          description: editingOffer.description,
          is_active: editingOffer.is_active,
          expires_at: new Date(editingOffer.expires_at).toISOString(),
          discount_percentage: editingOffer.discount_percentage ? Number(editingOffer.discount_percentage) : undefined
        })
      });

      if (res.ok) {
        setSuccessMsg(`Campaign "${editingOffer.title}" updated successfully.`);
        setEditingOffer(null);
        fetchOffers();
      } else {
        const err = await res.json();
        setErrorMsg(err.error || 'Failed to save campaign.');
      }
    } catch (e) {
      setErrorMsg('An error occurred during submission.');
    } finally {
      setSaveLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2>Offer & Promotional Banners</h2>
      </div>

      {successMsg && <div className={styles.successAlert}>{successMsg}</div>}
      {errorMsg && <div className={styles.errorAlert}>{errorMsg}</div>}

      <div className={styles.layout}>
        {/* Campaigns list */}
        <div className={styles.campaignList}>
          {loading ? (
            <p>Loading campaigns...</p>
          ) : (
            offers.map((offer) => (
              <div 
                key={offer.id} 
                className={`${styles.campaignCard} ${!offer.is_active ? styles.inactiveCard : ''}`}
              >
                <div className={styles.cardHeader}>
                  <div className={styles.badgeRow}>
                    <span className={`${styles.badge} ${offer.type === 'combo' ? styles.badgeCombo : styles.badgeDiscount}`}>
                      {offer.type === 'combo' ? 'Combo Offer' : 'Discount Banner'}
                    </span>
                    <span className={offer.is_active ? styles.badgeActive : styles.badgeInactive}>
                      {offer.is_active ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                  <button onClick={() => handleEditClick(offer)} className={styles.editBtn}>
                    ✏️ Edit Banner
                  </button>
                </div>

                <div className={styles.cardBody}>
                  <h3>{offer.title}</h3>
                  <p>{offer.description}</p>
                </div>

                <div className={styles.cardFooter}>
                  <span>Expires on: <strong>{formatDate(offer.expires_at)}</strong></span>
                  {offer.discount_percentage && (
                    <span>Discount: <strong>{offer.discount_percentage}% Off</strong></span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Editing Sidebar Panel */}
        {editingOffer && (
          <div className={styles.sidebarPanel}>
            <div className={styles.panelHeader}>
              <h3>Edit Promo Campaign</h3>
              <button onClick={() => setEditingOffer(null)} className={styles.closeBtn}>&times;</button>
            </div>

            <form onSubmit={handleSaveOffer} className={styles.panelForm}>
              <div className="form-group">
                <label className="form-label">Campaign Title</label>
                <input
                  type="text"
                  name="title"
                  value={editingOffer.title}
                  onChange={handleFormChange}
                  className="form-input"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Banner Notice Text</label>
                <textarea
                  name="description"
                  value={editingOffer.description}
                  onChange={handleFormChange}
                  className="form-input"
                  rows={4}
                  required
                />
              </div>

              {editingOffer.type === 'flat_discount' && (
                <div className="form-group">
                  <label className="form-label">Discount Percentage (%)</label>
                  <input
                    type="number"
                    name="discount_percentage"
                    value={editingOffer.discount_percentage || ''}
                    onChange={handleFormChange}
                    className="form-input"
                    min="1"
                    max="100"
                    required
                  />
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Expiry Date & Time</label>
                <input
                  type="datetime-local"
                  name="expires_at"
                  value={editingOffer.expires_at}
                  onChange={handleFormChange}
                  className="form-input"
                  required
                />
              </div>

              <div className={styles.toggleRow}>
                <label className={styles.toggleLabel}>
                  <input
                    type="checkbox"
                    checked={editingOffer.is_active}
                    onChange={handleToggleChange}
                    className={styles.toggleCheckbox}
                  />
                  Enable banner on public site
                </label>
              </div>

              <button 
                type="submit" 
                disabled={saveLoading} 
                className={`btn btn-primary ${styles.saveBtn} ${saveLoading ? 'btn-disabled' : ''}`}
              >
                {saveLoading ? 'Saving...' : 'Save Banner Updates'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
