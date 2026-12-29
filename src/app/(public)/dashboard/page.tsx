'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import styles from './Dashboard.module.css';
import { Order } from '@/lib/types';

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ name: string; email: string; phone: string } | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeTab, setActiveTab] = useState<'orders' | 'profile'>('orders');
  
  // Profile edit states
  const [editMode, setEditMode] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: '', phone: '' });
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  
  const [loading, setLoading] = useState(true);
  const [ordersError, setOrdersError] = useState('');

  useEffect(() => {
    async function loadDashboardData() {
      try {
        // Fetch User Info
        const userRes = await fetch('/api/auth/me');
        if (!userRes.ok) {
          router.push('/login');
          return;
        }
        const userData = await userRes.json();
        setUser(userData.user);
        setProfileForm({ name: userData.user.name, phone: userData.user.phone });

        // Fetch Orders Info
        const ordersRes = await fetch('/api/orders');
        if (ordersRes.ok) {
          const ordersData = await ordersRes.json();
          setOrders(ordersData.orders || []);
        } else {
          setOrdersError('Failed to load order history.');
        }
      } catch (e) {
        setOrdersError('An error occurred loading dashboard data.');
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, [router]);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileLoading(true);
    setProfileSuccess(false);

    try {
      const res = await fetch('/api/auth/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileForm)
      });

      if (res.ok) {
        const data = await res.json();
        setUser(prev => prev ? { ...prev, name: data.user.name, phone: data.user.phone } : null);
        setEditMode(false);
        setProfileSuccess(true);
        setTimeout(() => setProfileSuccess(false), 3000);
      }
    } catch (e) {
      console.error('Failed to update profile', e);
    } finally {
      setProfileLoading(false);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className={`${styles.dashboardContainer} container`}>
        <div style={{ textAlign: 'center', padding: '100px 0' }}>
          <h3>Loading dashboard data...</h3>
        </div>
      </div>
    );
  }

  return (
    <div className={`${styles.dashboardContainer} container`}>
      <div className={styles.header}>
        <h1>My Dashboard</h1>
        <p>Welcome back, <strong>{user?.name}</strong></p>
      </div>

      <div className={styles.layout}>
        {/* Navigation Sidebar */}
        <nav className={styles.sidebar}>
          <button 
            onClick={() => setActiveTab('orders')}
            className={`${styles.tabBtn} ${activeTab === 'orders' ? styles.tabActive : ''}`}
          >
            🛍️ Order History
          </button>
          <button 
            onClick={() => setActiveTab('profile')}
            className={`${styles.tabBtn} ${activeTab === 'profile' ? styles.tabActive : ''}`}
          >
            👤 Edit Profile & Info
          </button>
        </nav>

        {/* Dynamic Content Panel */}
        <main className={styles.content}>
          {activeTab === 'orders' && (
            <div className={styles.sectionCard}>
              <h2 className={styles.sectionTitle}>Order History & Status Tracking</h2>
              
              {ordersError && <p className={styles.errorText}>{ordersError}</p>}
              
              {orders.length === 0 ? (
                <div className={styles.noOrders}>
                  <p>You haven't placed any boutique orders yet.</p>
                  <Link href="/shop" className="btn btn-primary" style={{ marginTop: '15px' }}>
                    Shop Collection
                  </Link>
                </div>
              ) : (
                <div className={styles.orderList}>
                  {orders.map((order) => {
                    const statusSteps = ['Pending', 'Confirmed', 'Shipped', 'Delivered'];
                    const currentStepIdx = statusSteps.indexOf(order.status);
                    
                    return (
                      <div key={order.id} className={styles.orderCard}>
                        <div className={styles.orderHeader}>
                          <div>
                            <span className={styles.orderIdLabel}>Order Ref:</span>
                            <span className={styles.orderId}>{order.id}</span>
                          </div>
                          <span className={`${styles.statusBadge} styles[status${order.status}]`}>
                            {order.status}
                          </span>
                        </div>

                        {/* Order Timeline Visual Tracking */}
                        {order.status !== 'Cancelled' && (
                          <div className={styles.timelineContainer}>
                            <div className={styles.timelineProgress} style={{ width: `${(Math.max(0, currentStepIdx) / (statusSteps.length - 1)) * 100}%` }}></div>
                            {statusSteps.map((step, idx) => {
                              const isActive = idx <= currentStepIdx;
                              return (
                                <div key={step} className={`${styles.timelineStep} ${isActive ? styles.stepActive : ''}`}>
                                  <div className={styles.stepDot}></div>
                                  <span className={styles.stepLabel}>{step}</span>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <div className={styles.orderMeta}>
                          <p>Placed on: <strong>{formatDate(order.created_at)}</strong></p>
                          <p>Total Paid: <strong>{formatCurrency(order.total_amount)}</strong></p>
                        </div>

                        <div className={styles.itemsPreview}>
                          <strong>Items Ordered:</strong>
                          <ul className={styles.itemsList}>
                            {order.items?.map((item) => (
                              <li key={item.id} className={styles.itemRow}>
                                <span>{item.product_name} ({item.variant_color} / {item.variant_size})</span>
                                <span>Qty: {item.quantity} &times; {formatCurrency(item.price_at_purchase)}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'profile' && (
            <div className={styles.sectionCard}>
              <h2 className={styles.sectionTitle}>Account Profile Details</h2>
              {profileSuccess && <div className={styles.successAlert}>✓ Profile updated successfully!</div>}

              {editMode ? (
                <form onSubmit={handleProfileSubmit} className={styles.profileForm}>
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input
                      type="text"
                      value={profileForm.name}
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      className="form-input"
                      minLength={2}
                      maxLength={100}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone Number</label>
                    <input
                      type="tel"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      className="form-input"
                      maxLength={15}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email Address</label>
                    <input
                      type="email"
                      value={user?.email}
                      className="form-input"
                      disabled
                    />
                    <small style={{ color: 'var(--muted)', marginTop: '4px', display: 'block' }}>Email change is disabled.</small>
                  </div>

                  <div style={{ display: 'flex', gap: '15px' }}>
                    <button type="submit" disabled={profileLoading} className="btn btn-primary">
                      {profileLoading ? 'Saving...' : 'Save Profile'}
                    </button>
                    <button type="button" onClick={() => setEditMode(false)} className="btn btn-secondary">
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className={styles.profileDetails}>
                  <div className={styles.detailsRow}>
                    <span>Full Name:</span>
                    <strong>{user?.name}</strong>
                  </div>
                  <div className={styles.detailsRow}>
                    <span>Email Address:</span>
                    <strong>{user?.email}</strong>
                  </div>
                  <div className={styles.detailsRow}>
                    <span>Phone Number:</span>
                    <strong>{user?.phone}</strong>
                  </div>
                  <div className={styles.detailsRow}>
                    <span>Account Tier:</span>
                    <strong style={{ color: 'var(--primary)', textTransform: 'uppercase', fontSize: '11px', letterSpacing: '0.05em' }}>
                      Premium Customer
                    </strong>
                  </div>

                  <button onClick={() => setEditMode(true)} className="btn btn-secondary" style={{ marginTop: '20px' }}>
                    Edit Profile Details
                  </button>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
