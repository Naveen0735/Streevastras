'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Order, Product } from '@/lib/types';
import styles from './Dashboard.module.css';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState({ totalOrders: 0, totalRevenue: 0, lowStockAlerts: 0 });
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [lowStockItems, setLowStockItems] = useState<{ id: string; name: string; size: string; color: string; stock: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        // Fetch stats
        const statsRes = await fetch('/api/admin/stats');
        const statsData = await statsRes.json();
        if (statsData.success) {
          setStats(statsData.stats);
        }

        // Fetch recent orders
        const ordersRes = await fetch('/api/orders');
        const ordersData = await ordersRes.json();
        if (ordersData.success) {
          setRecentOrders(ordersData.orders.slice(0, 5));
        }

        // Fetch products to compute actual low stock list
        const productsRes = await fetch('/api/products');
        const productsData = await productsRes.json();
        if (productsData.success) {
          const lowList: any[] = [];
          productsData.products.forEach((p: Product) => {
            p.variants?.forEach(v => {
              if (v.stock_quantity < 5) {
                lowList.push({
                  id: v.id,
                  name: p.name,
                  size: v.size,
                  color: v.color,
                  stock: v.stock_quantity
                });
              }
            });
          });
          setLowStockItems(lowList.slice(0, 10)); // Top 10 warnings
        }
      } catch (e) {
        console.error('Failed to load admin dashboard stats', e);
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, []);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div>
        <h3>Loading workspace summary...</h3>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <h1 className={styles.pageTitle}>Dashboard Overview</h1>

      {/* Metrics Row */}
      <div className={styles.statsGrid}>
        <div className={styles.statsCard}>
          <div className={styles.cardIcon} style={{ background: '#e3f2fd', color: '#1e88e5' }}>💳</div>
          <div className={styles.cardDetails}>
            <span className={styles.cardLabel}>Total Revenue</span>
            <strong className={styles.cardVal}>{formatCurrency(stats.totalRevenue)}</strong>
          </div>
        </div>

        <div className={styles.statsCard}>
          <div className={styles.cardIcon} style={{ background: '#e8f5e9', color: '#43a047' }}>🛍️</div>
          <div className={styles.cardDetails}>
            <span className={styles.cardLabel}>Completed Orders</span>
            <strong className={styles.cardVal}>{stats.totalOrders}</strong>
          </div>
        </div>

        <div className={styles.statsCard}>
          <div className={styles.cardIcon} style={{ background: '#fff3e0', color: '#fb8c00' }}>⚠️</div>
          <div className={styles.cardDetails}>
            <span className={styles.cardLabel}>Low-Stock Items</span>
            <strong className={styles.cardVal}>{stats.lowStockAlerts}</strong>
          </div>
        </div>
      </div>

      <div className={styles.listsGrid}>
        {/* Recent Orders Panel */}
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <h3>Recent Customer Orders</h3>
            <Link href="/admin/orders" className={styles.panelLink}>
              View All Desk &rarr;
            </Link>
          </div>
          
          {recentOrders.length === 0 ? (
            <p className={styles.emptyText}>No orders received yet.</p>
          ) : (
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Ref ID</th>
                    <th>Customer</th>
                    <th>Placed At</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((ord) => (
                    <tr key={ord.id}>
                      <td><span className={styles.tableRef}>{ord.id}</span></td>
                      <td>
                        <div className={styles.buyerName}>
                          {ord.shipping_address.name}
                          <span>{ord.shipping_address.phone}</span>
                        </div>
                      </td>
                      <td>{formatDate(ord.created_at)}</td>
                      <td><strong>{formatCurrency(ord.total_amount)}</strong></td>
                      <td>
                        <span className={`${styles.statusLabel} ${styles['status' + ord.status]}`}>
                          {ord.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Low Stock Alerts Panel */}
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <h3>Low Stock Warnings (&lt; 5)</h3>
            <Link href="/admin/products" className={styles.panelLink}>
              Update Stock &rarr;
            </Link>
          </div>

          {lowStockItems.length === 0 ? (
            <p className={styles.emptyText} style={{ color: 'var(--success)' }}>
              ✓ All products are fully stocked!
            </p>
          ) : (
            <div className={styles.alertList}>
              {lowStockItems.map((item) => (
                <div key={item.id} className={styles.alertCard}>
                  <div className={styles.alertDetails}>
                    <strong>{item.name}</strong>
                    <span>Color: {item.color} | Size: {item.size}</span>
                  </div>
                  <span className={item.stock === 0 ? styles.stockBadgeOut : styles.stockBadgeLow}>
                    {item.stock === 0 ? 'Out of Stock' : `${item.stock} left`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
