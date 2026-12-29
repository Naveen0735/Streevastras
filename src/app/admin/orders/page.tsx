'use client';

import React, { useState, useEffect } from 'react';
import { Order } from '@/lib/types';
import styles from './Orders.module.css';

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filters states
  const [statusFilter, setStatusFilter] = useState('All');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    if (statusFilter === 'All') {
      setFilteredOrders(orders);
    } else {
      setFilteredOrders(orders.filter(o => o.status === statusFilter));
    }
  }, [statusFilter, orders]);

  const fetchOrders = async () => {
    try {
      const res = await fetch('/api/orders');
      const data = await res.json();
      if (data.success) {
        setOrders(data.orders);
        setFilteredOrders(data.orders);
      }
    } catch (e) {
      setErrorMsg('Failed to load orders.');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (orderId: string, newStatus: Order['status']) => {
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });

      if (res.ok) {
        setSuccessMsg(`Order ${orderId} status updated to ${newStatus}.`);
        fetchOrders();
      } else {
        const err = await res.json();
        setErrorMsg(err.error || 'Failed to update order status.');
      }
    } catch (e) {
      setErrorMsg('Failed to update status.');
    }
  };

  const toggleExpandOrder = (id: string) => {
    setExpandedOrderId(expandedOrderId === id ? null : id);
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
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const statusOptions = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2>Orders Management Desk</h2>
        
        {/* Status Filter */}
        <div className={styles.filterRow}>
          <label htmlFor="statusFilter">Filter by Status:</label>
          <select 
            id="statusFilter"
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value)}
            className={styles.statusSelect}
          >
            <option value="All">All Orders</option>
            {statusOptions.map(st => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </div>
      </div>

      {successMsg && <div className={styles.successAlert}>{successMsg}</div>}
      {errorMsg && <div className={styles.errorAlert}>{errorMsg}</div>}

      {loading ? (
        <p>Loading orders ledger...</p>
      ) : filteredOrders.length === 0 ? (
        <div className={styles.empty}>
          <p>No orders found matching status: <strong>{statusFilter}</strong></p>
        </div>
      ) : (
        <div className={styles.orderList}>
          {filteredOrders.map((order) => {
            const isExpanded = expandedOrderId === order.id;
            
            return (
              <div key={order.id} className={styles.orderCard}>
                {/* Collapsed view header */}
                <div className={styles.cardSummary} onClick={() => toggleExpandOrder(order.id)}>
                  <div className={styles.summaryLeft}>
                    <span className={styles.refCode}>{order.id}</span>
                    <div className={styles.buyerBrief}>
                      <strong>{order.shipping_address.name}</strong>
                      <span>{formatDate(order.created_at)}</span>
                    </div>
                  </div>

                  <div className={styles.summaryRight}>
                    <strong className={styles.orderTotal}>{formatCurrency(order.total_amount)}</strong>
                    <div onClick={(e) => e.stopPropagation()}>
                      <select
                        value={order.status}
                        onChange={(e) => handleStatusChange(order.id, e.target.value as Order['status'])}
                        className={`${styles.statusSelectInline} ${styles['status' + order.status]}`}
                      >
                        {statusOptions.map(st => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </div>
                    <span className={styles.arrowIcon}>{isExpanded ? '▲' : '▼'}</span>
                  </div>
                </div>

                {/* Expanded details view */}
                {isExpanded && (
                  <div className={styles.cardDetails}>
                    <div className={styles.detailsGrid}>
                      {/* Shipping details */}
                      <div className={styles.gridCol}>
                        <h4>Shipping Address & Contact</h4>
                        <p style={{ marginTop: '8px', lineHeight: 1.6 }}>
                          <strong>Recipient:</strong> {order.shipping_address.name}<br />
                          <strong>Address:</strong> {order.shipping_address.address_line},<br />
                          {order.shipping_address.city}, {order.shipping_address.state} - {order.shipping_address.pincode}<br />
                          <strong>Phone:</strong> {order.shipping_address.phone}<br />
                          <strong>Email:</strong> {order.shipping_address.email || order.guest_email || 'N/A'}
                        </p>
                      </div>

                      {/* Transaction info */}
                      <div className={styles.gridCol}>
                        <h4>Payment Details</h4>
                        <p style={{ marginTop: '8px', lineHeight: 1.6 }}>
                          <strong>Gateway method:</strong> {order.payment_details?.method || 'Simulated Demo'}<br />
                          <strong>Transaction ID:</strong> <code>{order.payment_details?.transaction_id || 'N/A'}</code><br />
                          <strong>Payment Status:</strong>{' '}
                          <span
                            style={{
                              color: order.payment_status === 'Paid' ? 'var(--success)' : 'var(--warning)',
                              fontWeight: 'bold',
                            }}
                          >
                            {order.payment_status.toUpperCase()}
                          </span>
                          <br />
                          <strong>Combo discounts:</strong> {formatCurrency(order.discount_amount)}
                        </p>
                      </div>
                    </div>

                    {/* Order items */}
                    <div className={styles.itemsTableWrapper}>
                      <h4>Ordered Boutique Items</h4>
                      <table className={styles.itemsTable}>
                        <thead>
                          <tr>
                            <th>Item Details</th>
                            <th>Color / Size</th>
                            <th>Unit Price</th>
                            <th>Qty</th>
                            <th>Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {order.items?.map((item) => (
                            <tr key={item.id}>
                              <td><strong>{item.product_name}</strong></td>
                              <td>{item.variant_color} / {item.variant_size}</td>
                              <td>{formatCurrency(item.price_at_purchase)}</td>
                              <td>{item.quantity}</td>
                              <td><strong>{formatCurrency(item.price_at_purchase * item.quantity)}</strong></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
