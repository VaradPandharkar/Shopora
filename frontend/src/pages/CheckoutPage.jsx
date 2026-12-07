import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../api/client.js';
import { Alert } from '../components/Alert.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { formatINR } from '../utils/currency.js';

const PHONE_REGEX = /^[+\d][\d\s\-()]{6,24}$/;

export function CheckoutPage() {
  const { user } = useAuth();
  const { cart, refreshCart } = useCart();

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [shippingAddress, setShippingAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [phone, setPhone] = useState('');
  const [billingSameAsShipping, setBillingSameAsShipping] = useState(true);
  const [billingAddress, setBillingAddress] = useState('');
  const [billingCity, setBillingCity] = useState('');
  const [billingPostalCode, setBillingPostalCode] = useState('');

  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const validate = () => {
    const errs = {};
    if (customerName.trim().length < 2 || customerName.trim().length > 100) {
      errs.customerName = 'Full name must be between 2 and 100 characters.';
    }
    if (shippingAddress.trim().length < 5 || shippingAddress.trim().length > 200) {
      errs.shippingAddress = 'Shipping address must be between 5 and 200 characters.';
    }
    if (city.trim().length < 2 || city.trim().length > 80) {
      errs.city = 'City must be between 2 and 80 characters.';
    }
    if (postalCode.trim().length < 3 || postalCode.trim().length > 20) {
      errs.postalCode = 'PIN / Postal code must be between 3 and 20 characters.';
    }
    if (!PHONE_REGEX.test(phone.trim())) {
      errs.phone = 'Please enter a valid phone number.';
    }
    if (!billingSameAsShipping) {
      if (billingAddress.trim().length < 5 || billingAddress.trim().length > 200) {
        errs.billingAddress = 'Billing address must be between 5 and 200 characters.';
      }
      if (billingCity.trim().length < 2 || billingCity.trim().length > 80) {
        errs.billingCity = 'Billing city must be between 2 and 80 characters.';
      }
      if (billingPostalCode.trim().length < 3 || billingPostalCode.trim().length > 20) {
        errs.billingPostalCode = 'Billing postal code must be between 3 and 20 characters.';
      }
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const errs = validate();
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const data = await apiFetch('/orders', {
        method: 'POST',
        body: {
          customerName: customerName.trim(),
          shippingAddress: shippingAddress.trim(),
          city: city.trim(),
          postalCode: postalCode.trim(),
          phone: phone.trim(),
          ...(billingSameAsShipping
            ? {}
            : {
                billingAddress: billingAddress.trim(),
                billingCity: billingCity.trim(),
                billingPostalCode: billingPostalCode.trim(),
              }),
        },
      });
      setConfirmedOrder(data.order);
      await refreshCart();
    } catch (err) {
      setError(err.message || 'Unable to place order.');
      if (err.details) setFieldErrors(err.details);
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="container">
        <div className="card card-body" style={{ maxWidth: 680, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--success)' }}>
            <CheckCircle2 size={28} />
            <h1 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: '1.8rem' }}>
              Order #{confirmedOrder.id} Confirmed
            </h1>
          </div>
          <p style={{ color: 'var(--text-muted)' }}>
            Thank you, {confirmedOrder.customer_name}. Your order is now{' '}
            <strong>{confirmedOrder.status}</strong> and will be shipped to{' '}
            {confirmedOrder.shipping_address}, {confirmedOrder.city} {confirmedOrder.postal_code}.
          </p>
          <p className="checkout-billing-summary">
            Billing address: {confirmedOrder.billing_address || confirmedOrder.shipping_address},{' '}
            {confirmedOrder.billing_city || confirmedOrder.city}{' '}
            {confirmedOrder.billing_postal_code || confirmedOrder.postal_code}
          </p>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14, marginTop: 14 }}>
            <h3 style={{ marginTop: 0 }}>Items Ordered</h3>
            {confirmedOrder.items.map((item) => (
              <div key={item.id} className="summary-row">
                <span>
                  {item.product_name} × {item.quantity}
                </span>
                <span>{formatINR(item.lineTotal)}</span>
              </div>
            ))}
            <div className="summary-row summary-total">
              <span>Total Amount</span>
              <span>{formatINR(confirmedOrder.total_amount)}</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, marginTop: 18, flexWrap: 'wrap' }}>
            <Link to="/orders" className="btn btn-primary">
              View My Orders
            </Link>
            <Link to="/" className="btn btn-secondary">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="container">
        <div className="card empty-state">
          <p>Your shopping bag is empty. Add items before checking out.</p>
          <Link to="/" className="btn btn-primary">
            Explore Collection
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Checkout</h1>
          <p className="page-subtitle">Enter your delivery details to place your order.</p>
        </div>
      </div>

      <Alert type="error" message={error} />

      <div className="two-col-layout">
        <form className="card card-body" onSubmit={handleSubmit} noValidate>
          <h2 style={{ marginTop: 0, fontFamily: 'var(--font-serif)', fontSize: '1.45rem' }}>
            Delivery Information
          </h2>

          <div className="form-group">
            <label htmlFor="checkout-name" className="form-label">
              Recipient Full Name
            </label>
            <input
              id="checkout-name"
              type="text"
              className={`form-control ${fieldErrors.customerName ? 'has-error' : ''}`}
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
            />
            {fieldErrors.customerName && (
              <span className="field-error">{fieldErrors.customerName}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="checkout-address" className="form-label">
              Street Address
            </label>
            <input
              id="checkout-address"
              type="text"
              className={`form-control ${fieldErrors.shippingAddress ? 'has-error' : ''}`}
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder="42 Indiranagar 100ft Road, Apt 3B"
            />
            {fieldErrors.shippingAddress && (
              <span className="field-error">{fieldErrors.shippingAddress}</span>
            )}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="checkout-city" className="form-label">
                City
              </label>
              <input
                id="checkout-city"
                type="text"
                className={`form-control ${fieldErrors.city ? 'has-error' : ''}`}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Bengaluru"
              />
              {fieldErrors.city && (
                <span className="field-error">{fieldErrors.city}</span>
              )}
            </div>

            <label className="checkbox-row" htmlFor="billing-same">
              <input
                id="billing-same"
                type="checkbox"
                checked={billingSameAsShipping}
                onChange={(e) => setBillingSameAsShipping(e.target.checked)}
              />
              <span>Billing address is the same as delivery address</span>
            </label>

            {!billingSameAsShipping && (
              <div className="billing-fields">
                <h3>Billing address</h3>
                <div className="form-group">
                  <label htmlFor="billing-address" className="form-label">Street Address</label>
                  <input
                    id="billing-address"
                    className={`form-control ${fieldErrors.billingAddress ? 'has-error' : ''}`}
                    value={billingAddress}
                    onChange={(e) => setBillingAddress(e.target.value)}
                  />
                  {fieldErrors.billingAddress && (
                    <span className="field-error">{fieldErrors.billingAddress}</span>
                  )}
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="billing-city" className="form-label">City</label>
                    <input
                      id="billing-city"
                      className={`form-control ${fieldErrors.billingCity ? 'has-error' : ''}`}
                      value={billingCity}
                      onChange={(e) => setBillingCity(e.target.value)}
                    />
                    {fieldErrors.billingCity && (
                      <span className="field-error">{fieldErrors.billingCity}</span>
                    )}
                  </div>
                  <div className="form-group">
                    <label htmlFor="billing-postal" className="form-label">PIN / Postal Code</label>
                    <input
                      id="billing-postal"
                      className={`form-control ${fieldErrors.billingPostalCode ? 'has-error' : ''}`}
                      value={billingPostalCode}
                      onChange={(e) => setBillingPostalCode(e.target.value)}
                    />
                    {fieldErrors.billingPostalCode && (
                      <span className="field-error">{fieldErrors.billingPostalCode}</span>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="form-group">
              <label htmlFor="checkout-postal" className="form-label">
                PIN / Postal Code
              </label>
              <input
                id="checkout-postal"
                type="text"
                className={`form-control ${fieldErrors.postalCode ? 'has-error' : ''}`}
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="560038"
              />
              {fieldErrors.postalCode && (
                <span className="field-error">{fieldErrors.postalCode}</span>
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="checkout-phone" className="form-label">
              Phone Number
            </label>
            <input
              id="checkout-phone"
              type="tel"
              className={`form-control ${fieldErrors.phone ? 'has-error' : ''}`}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
            />
            {fieldErrors.phone && (
              <span className="field-error">{fieldErrors.phone}</span>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
            style={{ width: '100%' }}
          >
            {submitting
              ? 'Placing Order...'
              : `Place Order (${formatINR(cart.subtotal)})`}
          </button>
        </form>

        <aside className="card card-body">
          <h2 style={{ marginTop: 0, fontFamily: 'var(--font-serif)', fontSize: '1.45rem' }}>
            Order Summary
          </h2>
          {cart.items.map((item) => (
            <div key={item.product_id} className="summary-row">
              <span>
                {item.name} × {item.quantity}
              </span>
              <span>{formatINR(item.lineTotal)}</span>
            </div>
          ))}
          <div className="summary-row">
            <span>Shipping</span>
            <span style={{ color: 'var(--success)', fontWeight: 600 }}>Free</span>
          </div>
          <div className="summary-row summary-total">
            <span>Total</span>
            <span>{formatINR(cart.subtotal)}</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
