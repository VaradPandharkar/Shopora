import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { Alert } from '../components/Alert.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { formatINR } from '../utils/currency.js';

export function CartPage() {
  const { isAuthenticated } = useAuth();
  const { cart, loading, error: cartError, updateItemQuantity, removeItem, clearCart } = useCart();
  const [error, setError] = useState('');
  const [busyProductId, setBusyProductId] = useState(null);

  if (!isAuthenticated) {
    return (
      <div className="container">
        <div className="card empty-state">
          <ShoppingCart size={38} style={{ margin: '0 auto 12px', color: 'var(--accent)' }} />
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.75rem', margin: '0 0 8px' }}>
            Sign in to view your shopping bag
          </h2>
          <p>Your cart items are securely saved to your account across devices.</p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 18 }}>
            <Link to="/login" state={{ from: '/cart' }} className="btn btn-primary">
              Sign In
            </Link>
            <Link to="/register" className="btn btn-secondary">
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleQuantityChange = async (productId, nextQty) => {
    setError('');
    if (nextQty < 1) return;
    setBusyProductId(productId);
    try {
      await updateItemQuantity(productId, nextQty);
    } catch (err) {
      setError(err.message || 'Failed to update quantity.');
    } finally {
      setBusyProductId(null);
    }
  };

  const handleRemove = async (productId) => {
    setError('');
    setBusyProductId(productId);
    try {
      await removeItem(productId);
    } catch (err) {
      setError(err.message || 'Failed to remove item.');
    } finally {
      setBusyProductId(null);
    }
  };

  const handleClear = async () => {
    setError('');
    try {
      await clearCart();
    } catch (err) {
      setError(err.message || 'Failed to clear cart.');
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Shopping Bag</h1>
          <p className="page-subtitle">
            Review your selected items before proceeding to checkout.
          </p>
        </div>
        {cart.items.length > 0 && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleClear}>
            Clear Bag
          </button>
        )}
      </div>

      <Alert type="error" message={error || cartError} />

      {loading ? (
        <div className="empty-state">Loading your shopping bag...</div>
      ) : cart.items.length === 0 ? (
        <div className="card empty-state">
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.65rem', marginTop: 0 }}>
            Your shopping bag is empty
          </h2>
          <p>Explore our latest apparel, footwear, and lifestyle pieces.</p>
          <Link to="/" className="btn btn-primary">
            Explore Collection
          </Link>
        </div>
      ) : (
        <div className="two-col-layout">
          <div className="card cart-list">
            {cart.items.map((item) => {
              const busy = busyProductId === item.product_id;
              return (
                <div key={item.product_id} className="cart-item">
                  <img
                    src={item.image_url || '/images/placeholder.svg'}
                    alt={item.name}
                    className="cart-item-img"
                    onError={(e) => {
                      e.currentTarget.src = '/images/placeholder.svg';
                    }}
                  />

                  <div>
                    <Link
                      to={`/products/${item.product_id}`}
                      style={{ fontWeight: 600, fontSize: '1.03rem' }}
                    >
                      {item.name}
                    </Link>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: 4 }}>
                      {formatINR(item.price)} each · {item.stock} available
                    </div>
                  </div>

                  <div className="cart-item-actions">
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        aria-label={`Decrease quantity of ${item.name}`}
                        disabled={busy || item.quantity <= 1}
                        onClick={() =>
                          handleQuantityChange(item.product_id, item.quantity - 1)
                        }
                      >
                        <Minus size={14} />
                      </button>
                      <span
                        style={{
                          minWidth: 28,
                          textAlign: 'center',
                          fontWeight: 600,
                        }}
                      >
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        aria-label={`Increase quantity of ${item.name}`}
                        disabled={busy || item.quantity >= item.stock}
                        onClick={() =>
                          handleQuantityChange(item.product_id, item.quantity + 1)
                        }
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <div style={{ minWidth: 92, textAlign: 'right', fontWeight: 700 }}>
                      {formatINR(item.lineTotal)}
                    </div>

                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label={`Remove ${item.name}`}
                      disabled={busy}
                      onClick={() => handleRemove(item.product_id)}
                    >
                      <Trash2 size={16} color="var(--danger)" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="card card-body">
            <h2 style={{ marginTop: 0, fontFamily: 'var(--font-serif)', fontSize: '1.5rem' }}>
              Order Summary
            </h2>
            <div className="summary-row">
              <span>Items ({cart.itemCount})</span>
              <span>{formatINR(cart.subtotal)}</span>
            </div>
            <div className="summary-row">
              <span>Shipping</span>
              <span style={{ color: 'var(--success)', fontWeight: 600 }}>Free</span>
            </div>
            <div className="summary-row summary-total">
              <span>Total</span>
              <span>{formatINR(cart.subtotal)}</span>
            </div>

            <Link
              to="/checkout"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: 14 }}
            >
              Proceed to Checkout
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
