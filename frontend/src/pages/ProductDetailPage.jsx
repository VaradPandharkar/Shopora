import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Truck,
} from 'lucide-react';
import { apiFetch } from '../api/client.js';
import { Alert } from '../components/Alert.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { formatINR, getDiscountPercent } from '../utils/currency.js';

export function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();

  const [product, setProduct] = useState(null);
  const [selectedImage, setSelectedImage] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setSuccess('');
    setQuantity(1);

    apiFetch(`/products/${id}`)
      .then((data) => {
        if (active) {
          setProduct(data.product);
          const gallery =
            data.product.images?.length > 0
              ? data.product.images
              : [data.product.image_url || '/images/placeholder.svg'];
          setSelectedImage(gallery[0]);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Product not found.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleAddToCart = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/products/${id}` } });
      return;
    }

    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > product.stock) {
      setError(`Please select a quantity between 1 and ${product.stock}.`);
      return;
    }

    setSubmitting(true);
    try {
      await addItem(product.id, qty);
      setSuccess(`Added ${qty} unit(s) to your shopping cart.`);
    } catch (err) {
      setError(err.message || 'Failed to add product to cart.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container">
        <div className="card detail-layout">
          <div className="skeleton-box" style={{ aspectRatio: '3 / 4', borderRadius: 14 }} />
          <div style={{ display: 'grid', gap: 14, alignContent: 'start' }}>
            <div className="skeleton-box" style={{ height: 14, width: '30%', borderRadius: 6 }} />
            <div className="skeleton-box" style={{ height: 34, width: '80%', borderRadius: 8 }} />
            <div className="skeleton-box" style={{ height: 28, width: '40%', borderRadius: 8 }} />
            <div className="skeleton-box" style={{ height: 96, width: '100%', borderRadius: 8 }} />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container">
        <Alert type="error" message={error || 'Product not found.'} />
        <Link to="/" className="btn btn-secondary">
          <ArrowLeft size={16} /> Back to Catalog
        </Link>
      </div>
    );
  }

  const outOfStock = product.stock <= 0;
  const discountPct = getDiscountPercent(product.price, product.original_price);
  const galleryImages =
    product.images && product.images.length > 0
      ? product.images
      : [product.image_url || '/images/placeholder.svg'];

  return (
    <div className="container">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <span>{product.category}</span>
        <span>/</span>
        <span style={{ color: 'var(--text)', fontWeight: 600 }}>{product.name}</span>
      </nav>

      <div className="card detail-layout">
        <div className="gallery-column">
          <div className="detail-image">
            <img
              src={selectedImage || galleryImages[0]}
              alt={product.name}
              onError={(e) => {
                e.currentTarget.src = '/images/placeholder.svg';
              }}
            />
          </div>

          {galleryImages.length > 1 && (
            <div className="gallery-thumbs" role="group" aria-label="Product gallery">
              {galleryImages.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  className={`gallery-thumb-btn ${
                    selectedImage === imgUrl ? 'active' : ''
                  }`}
                  onClick={() => setSelectedImage(imgUrl)}
                  aria-label={`View photo ${idx + 1} of ${product.name}`}
                >
                  <img
                    src={imgUrl}
                    alt={`${product.name} view ${idx + 1}`}
                    onError={(e) => {
                      e.currentTarget.src = '/images/placeholder.svg';
                    }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="detail-info">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="product-category">{product.category}</span>
            {product.collection_tag && (
              <span className="badge-pill badge-collection" style={{ border: '1px solid var(--border)' }}>
                {product.collection_tag}
              </span>
            )}
          </div>

          <h1 className="page-title">{product.name}</h1>

          <div className="detail-price-block">
            <span className="detail-price">{formatINR(product.price)}</span>
            {discountPct > 0 && (
              <>
                <span className="detail-mrp">
                  {formatINR(product.original_price)}
                </span>
                <span className="badge-pill badge-discount">{discountPct}% OFF</span>
              </>
            )}
          </div>

          <div>
            <span className={`stock-pill ${outOfStock ? 'stock-out' : 'stock-in'}`}>
              {outOfStock ? 'Out of stock' : `${product.stock} units available in stock`}
            </span>
          </div>

          <p style={{ color: 'var(--text-muted)', margin: '6px 0 8px', lineHeight: 1.7 }}>
            {product.description}
          </p>

          <Alert type="error" message={error} />
          <Alert type="success" message={success} />

          <form onSubmit={handleAddToCart} className="qty-row">
            <div className="qty-stepper" aria-label="Quantity selector">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={outOfStock || quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, Number(q) - 1))}
              >
                <Minus size={15} />
              </button>
              <span>{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={outOfStock || quantity >= product.stock}
                onClick={() =>
                  setQuantity((q) => Math.min(product.stock, Number(q) + 1))
                }
              >
                <Plus size={15} />
              </button>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={outOfStock || submitting}
            >
              <ShoppingCart size={17} />
              <span>
                {outOfStock
                  ? 'Currently Out of Stock'
                  : submitting
                    ? 'Adding to Cart...'
                    : `Add to Cart · ${formatINR(Number(product.price) * Number(quantity))}`}
              </span>
            </button>

            {success && (
              <Link to="/cart" className="btn btn-secondary">
                View Cart
              </Link>
            )}
          </form>

          <div className="detail-assurances">
            <div className="assurance-item">
              <Truck size={17} />
              <span>Complimentary Pan-India delivery on orders above ₹1,999</span>
            </div>
            <div className="assurance-item">
              <RotateCcw size={17} />
              <span>7-day hassle-free exchange &amp; return policy</span>
            </div>
            <div className="assurance-item">
              <ShieldCheck size={17} />
              <span>100% authentic quality-checked products</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
