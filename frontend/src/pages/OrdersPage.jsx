import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api/client.js';
import { Alert } from '../components/Alert.jsx';
import { formatINR } from '../utils/currency.js';

export function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    let active = true;
    apiFetch('/orders/my')
      .then((data) => {
        if (active) setOrders(data.orders);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load orders.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleCancelOrder = async (order) => {
    if (!window.confirm(`Cancel order #${order.id}? The available stock will be restored.`)) {
      return;
    }

    setError('');
    setSuccess('');
    setCancellingId(order.id);
    try {
      const data = await apiFetch(`/orders/${order.id}/cancel`, { method: 'PATCH' });
      setOrders((current) =>
        current.map((item) => (item.id === order.id ? data.order : item))
      );
      setSuccess(`Order #${order.id} has been cancelled.`);
    } catch (requestError) {
      setError(requestError.message || 'Unable to cancel this order.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Orders</h1>
          <p className="page-subtitle">Track your placed orders and shipping status.</p>
        </div>
      </div>

      <Alert type="error" message={error} />
      <Alert type="success" message={success} />

      {loading ? (
        <div className="empty-state">Loading orders...</div>
      ) : orders.length === 0 ? (
        <div className="card empty-state">
          <p>You have not placed any orders yet.</p>
          <Link to="/" className="btn btn-primary">
            Explore Collection
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {orders.map((order) => (
            <div key={order.id} className="card card-body">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                  marginBottom: 12,
                }}
              >
                <div>
                  <strong>Order #{order.id}</strong>{' '}
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                    · {new Date(order.created_at + 'Z').toLocaleString('en-IN')}
                  </span>
                </div>
                <span className={`status-badge status-${order.status}`}>
                  {order.status}
                </span>
                {['pending', 'processing'].includes(order.status) && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={cancellingId === order.id}
                    onClick={() => handleCancelOrder(order)}
                  >
                    {cancellingId === order.id ? 'Cancelling...' : 'Cancel order'}
                  </button>
                )}
              </div>

              <p style={{ margin: '0 0 12px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Ship to: {order.customer_name}, {order.shipping_address}, {order.city}{' '}
                {order.postal_code} ({order.phone})
              </p>
              <p style={{ margin: '0 0 12px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Bill to: {order.billing_address || order.shipping_address},{' '}
                {order.billing_city || order.city}{' '}
                {order.billing_postal_code || order.postal_code}
              </p>

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                {order.items.map((item) => (
                  <div key={item.id} className="summary-row">
                    <span>
                      {item.product_name} × {item.quantity} ({formatINR(item.unit_price)} each)
                    </span>
                    <span>{formatINR(item.lineTotal)}</span>
                  </div>
                ))}
                <div className="summary-row summary-total" style={{ marginBottom: 0 }}>
                  <span>Total</span>
                  <span>{formatINR(order.total_amount)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
