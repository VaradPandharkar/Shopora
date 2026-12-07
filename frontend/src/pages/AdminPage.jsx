import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../api/client.js';
import { Alert } from '../components/Alert.jsx';
import { formatINR } from '../utils/currency.js';

const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
const COLLECTION_TAGS = ['', 'Featured', 'New Arrival', 'Popular'];

const EMPTY_FORM = {
  name: '',
  category: '',
  price: '',
  originalPrice: '',
  stock: '',
  imageUrl: '',
  imagesText: '',
  collectionTag: '',
  description: '',
};

export function AdminPage() {
  const [activeTab, setActiveTab] = useState('products');

  // Products state
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productForm, setProductForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [productFieldErrors, setProductFieldErrors] = useState({});
  const [productSaving, setProductSaving] = useState(false);

  // Orders state
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');

  // Customer directory state
  const [customers, setCustomers] = useState([]);
  const [customersLoading, setCustomersLoading] = useState(true);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadProducts = useCallback(async () => {
    setProductsLoading(true);
    try {
      const data = await apiFetch('/products');
      setProducts(data.products);
    } catch (err) {
      setError(err.message || 'Failed to load products.');
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const loadOrders = useCallback(async (status = 'all') => {
    setOrdersLoading(true);
    try {
      const query = status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : '';
      const data = await apiFetch(`/orders${query}`);
      setOrders(data.orders);
    } catch (err) {
      setError(err.message || 'Failed to load orders.');
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  const loadCustomers = useCallback(async () => {
    setCustomersLoading(true);
    try {
      const data = await apiFetch('/users');
      setCustomers(data.users);
    } catch (err) {
      setError(err.message || 'Failed to load registered users.');
    } finally {
      setCustomersLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
    loadOrders('all');
    loadCustomers();
  }, [loadProducts, loadOrders, loadCustomers]);

  const validateProductForm = () => {
    const errs = {};
    if (productForm.name.trim().length < 2 || productForm.name.trim().length > 120) {
      errs.name = 'Name must be between 2 and 120 characters.';
    }
    if (productForm.category.trim().length < 2 || productForm.category.trim().length > 60) {
      errs.category = 'Category must be between 2 and 60 characters.';
    }
    const price = Number(productForm.price);
    if (productForm.price === '' || !Number.isFinite(price) || price < 0) {
      errs.price = 'Selling price (₹) must be a valid non-negative number.';
    }
    if (productForm.originalPrice !== '') {
      const orig = Number(productForm.originalPrice);
      if (!Number.isFinite(orig) || orig < 0) {
        errs.originalPrice = 'MRP (₹) must be a valid non-negative number.';
      } else if (Number.isFinite(price) && orig > 0 && orig < price) {
        errs.originalPrice = 'MRP (₹) must be greater than or equal to selling price.';
      }
    }
    const stock = Number(productForm.stock);
    if (productForm.stock === '' || !Number.isInteger(stock) || stock < 0) {
      errs.stock = 'Stock must be a non-negative whole number.';
    }
    if (
      productForm.description.trim().length < 10 ||
      productForm.description.trim().length > 2000
    ) {
      errs.description = 'Description must be between 10 and 2000 characters.';
    }
    return errs;
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const errs = validateProductForm();
    setProductFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setProductSaving(true);
    const payload = {
      name: productForm.name.trim(),
      category: productForm.category.trim(),
      price: Number(productForm.price),
      originalPrice:
        productForm.originalPrice === '' ? null : Number(productForm.originalPrice),
      stock: Number(productForm.stock),
      imageUrl: productForm.imageUrl.trim(),
      images: productForm.imagesText,
      collectionTag: productForm.collectionTag,
      description: productForm.description.trim(),
    };

    try {
      if (editingId) {
        await apiFetch(`/products/${editingId}`, {
          method: 'PUT',
          body: payload,
        });
        setSuccess('Product updated successfully.');
      } else {
        await apiFetch('/products', {
          method: 'POST',
          body: payload,
        });
        setSuccess('Product created successfully.');
      }
      setProductForm(EMPTY_FORM);
      setEditingId(null);
      setProductFieldErrors({});
      await loadProducts();
    } catch (err) {
      setError(err.message || 'Failed to save product.');
      if (err.details) setProductFieldErrors(err.details);
    } finally {
      setProductSaving(false);
    }
  };

  const handleStartEdit = (product) => {
    setError('');
    setSuccess('');
    setProductFieldErrors({});
    setEditingId(product.id);
    const extraImages = (product.images || []).filter((img) => img !== product.image_url);
    setProductForm({
      name: product.name,
      category: product.category,
      price: String(product.price),
      originalPrice:
        product.original_price !== null && product.original_price !== undefined
          ? String(product.original_price)
          : '',
      stock: String(product.stock),
      imageUrl: product.image_url || '',
      imagesText: extraImages.join(', '),
      collectionTag: product.collection_tag || '',
      description: product.description,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setProductForm(EMPTY_FORM);
    setProductFieldErrors({});
  };

  const handleDeleteProduct = async (product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) {
      return;
    }
    setError('');
    setSuccess('');
    try {
      await apiFetch(`/products/${product.id}`, { method: 'DELETE' });
      if (editingId === product.id) {
        handleCancelEdit();
      }
      setSuccess(`Deleted "${product.name}".`);
      await loadProducts();
    } catch (err) {
      setError(err.message || 'Failed to delete product.');
    }
  };

  const handleOrderStatusChange = async (orderId, nextStatus) => {
    setError('');
    setSuccess('');
    try {
      const data = await apiFetch(`/orders/${orderId}/status`, {
        method: 'PATCH',
        body: { status: nextStatus },
      });
      setOrders((prev) =>
        prev.map((order) => (order.id === orderId ? data.order : order))
      );
      setSuccess(`Order #${orderId} updated to "${nextStatus}".`);
    } catch (err) {
      setError(err.message || 'Failed to update order status.');
    }
  };

  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="page-subtitle">
            Manage store inventory in INR (₹) and process customer orders.
          </p>
        </div>
        <div className="card" style={{ padding: '12px 18px' }}>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
            Active Order Revenue
          </div>
          <div style={{ fontSize: '1.3rem', fontWeight: 700 }}>
            {formatINR(totalRevenue)}
          </div>
        </div>
      </div>

      <div className="tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'products'}
          className={`tab-btn ${activeTab === 'products' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('products');
            setError('');
            setSuccess('');
          }}
        >
          Products ({products.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'orders'}
          className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('orders');
            setError('');
            setSuccess('');
          }}
        >
          Customer Orders ({orders.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'customers'}
          className={`tab-btn ${activeTab === 'customers' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('customers');
            setError('');
            setSuccess('');
          }}
        >
          Registered Users ({customers.length})
        </button>
      </div>

      <Alert type="error" message={error} />
      <Alert type="success" message={success} />

      {activeTab === 'products' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <form className="card card-body" onSubmit={handleProductSubmit} noValidate>
            <h2 style={{ marginTop: 0, fontFamily: 'var(--font-serif)', fontSize: '1.45rem' }}>
              {editingId ? `Edit Product #${editingId}` : 'Add New Product'}
            </h2>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="prod-name" className="form-label">
                  Product Name
                </label>
                <input
                  id="prod-name"
                  type="text"
                  className={`form-control ${productFieldErrors.name ? 'has-error' : ''}`}
                  value={productForm.name}
                  onChange={(e) =>
                    setProductForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                />
                {productFieldErrors.name && (
                  <span className="field-error">{productFieldErrors.name}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="prod-category" className="form-label">
                  Category
                </label>
                <input
                  id="prod-category"
                  type="text"
                  className={`form-control ${productFieldErrors.category ? 'has-error' : ''}`}
                  list="product-categories"
                  value={productForm.category}
                  onChange={(e) =>
                    setProductForm((prev) => ({ ...prev, category: e.target.value }))
                  }
                  placeholder="e.g. Men's Apparel, Footwear, Accessories"
                />
                <datalist id="product-categories">
                  {[...new Set(products.map((product) => product.category))].map((category) => (
                    <option key={category} value={category} />
                  ))}
                </datalist>
                {productFieldErrors.category && (
                  <span className="field-error">{productFieldErrors.category}</span>
                )}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="prod-price" className="form-label">
                  Selling Price (₹)
                </label>
                <input
                  id="prod-price"
                  type="number"
                  min="0"
                  step="1"
                  className={`form-control ${productFieldErrors.price ? 'has-error' : ''}`}
                  value={productForm.price}
                  onChange={(e) =>
                    setProductForm((prev) => ({ ...prev, price: e.target.value }))
                  }
                  placeholder="1299"
                />
                {productFieldErrors.price && (
                  <span className="field-error">{productFieldErrors.price}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="prod-orig-price" className="form-label">
                  MRP / Original Price (₹, optional)
                </label>
                <input
                  id="prod-orig-price"
                  type="number"
                  min="0"
                  step="1"
                  className={`form-control ${productFieldErrors.originalPrice ? 'has-error' : ''}`}
                  value={productForm.originalPrice}
                  onChange={(e) =>
                    setProductForm((prev) => ({ ...prev, originalPrice: e.target.value }))
                  }
                  placeholder="1799"
                />
                {productFieldErrors.originalPrice && (
                  <span className="field-error">{productFieldErrors.originalPrice}</span>
                )}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="prod-stock" className="form-label">
                  Stock Quantity
                </label>
                <input
                  id="prod-stock"
                  type="number"
                  min="0"
                  step="1"
                  className={`form-control ${productFieldErrors.stock ? 'has-error' : ''}`}
                  value={productForm.stock}
                  onChange={(e) =>
                    setProductForm((prev) => ({ ...prev, stock: e.target.value }))
                  }
                />
                {productFieldErrors.stock && (
                  <span className="field-error">{productFieldErrors.stock}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="prod-tag" className="form-label">
                  Homepage Section Tag (optional)
                </label>
                <select
                  id="prod-tag"
                  className="form-control"
                  value={productForm.collectionTag}
                  onChange={(e) =>
                    setProductForm((prev) => ({ ...prev, collectionTag: e.target.value }))
                  }
                >
                  {COLLECTION_TAGS.map((tag) => (
                    <option key={tag || 'none'} value={tag}>
                      {tag || 'Standard Catalog'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="prod-image" className="form-label">
                  Primary Image URL (optional)
                </label>
                <input
                  id="prod-image"
                  type="text"
                  className={`form-control ${productFieldErrors.imageUrl ? 'has-error' : ''}`}
                  value={productForm.imageUrl}
                  onChange={(e) =>
                    setProductForm((prev) => ({ ...prev, imageUrl: e.target.value }))
                  }
                  placeholder="/images/tshirt-men-1.jpg or https://..."
                />
                {productFieldErrors.imageUrl && (
                  <span className="field-error">{productFieldErrors.imageUrl}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="prod-gallery" className="form-label">
                  Additional Gallery Image URLs (comma-separated, optional)
                </label>
                <input
                  id="prod-gallery"
                  type="text"
                  className={`form-control ${productFieldErrors.images ? 'has-error' : ''}`}
                  value={productForm.imagesText}
                  onChange={(e) =>
                    setProductForm((prev) => ({ ...prev, imagesText: e.target.value }))
                  }
                  placeholder="/images/tshirt-men-2.jpg, /images/tshirt-olive.jpg"
                />
                {productFieldErrors.images && (
                  <span className="field-error">{productFieldErrors.images}</span>
                )}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="prod-desc" className="form-label">
                Description
              </label>
              <textarea
                id="prod-desc"
                rows={3}
                className={`form-control ${productFieldErrors.description ? 'has-error' : ''}`}
                value={productForm.description}
                onChange={(e) =>
                  setProductForm((prev) => ({ ...prev, description: e.target.value }))
                }
              />
              {productFieldErrors.description && (
                <span className="field-error">{productFieldErrors.description}</span>
              )}
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" className="btn btn-primary" disabled={productSaving}>
                <Plus size={16} />
                <span>
                  {productSaving
                    ? 'Saving...'
                    : editingId
                      ? 'Update Product'
                      : 'Add Product'}
                </span>
              </button>
              {editingId && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleCancelEdit}
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>

          <div className="card">
            <div className="table-wrap">
              {productsLoading ? (
                <div className="empty-state">Loading products...</div>
              ) : products.length === 0 ? (
                <div className="empty-state">No products found.</div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Price (INR)</th>
                      <th>Stock</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((product) => (
                      <tr key={product.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <img
                              src={product.image_url || '/images/placeholder.svg'}
                              alt={product.name}
                              style={{
                                width: 46,
                                height: 58,
                                objectFit: 'cover',
                                borderRadius: 6,
                              }}
                              onError={(e) => {
                                e.currentTarget.src = '/images/placeholder.svg';
                              }}
                            />
                            <div>
                              <div style={{ fontWeight: 600 }}>{product.name}</div>
                              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                ID #{product.id}
                                {product.collection_tag ? ` · ${product.collection_tag}` : ''}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>{product.category}</td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{formatINR(product.price)}</div>
                          {product.original_price > product.price && (
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textDecoration: 'line-through' }}>
                              {formatINR(product.original_price)}
                            </div>
                          )}
                        </td>
                        <td>
                          <span
                            className={`stock-pill ${
                              product.stock > 0 ? 'stock-in' : 'stock-out'
                            }`}
                          >
                            {product.stock}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleStartEdit(product)}
                            >
                              <Pencil size={14} /> Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteProduct(product)}
                            >
                              <Trash2 size={14} /> Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      ) : activeTab === 'orders' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card card-body" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <label htmlFor="order-status-filter" className="form-label" style={{ margin: 0 }}>
              Filter by Status:
            </label>
            <select
              id="order-status-filter"
              className="form-control"
              style={{ maxWidth: 220 }}
              value={statusFilter}
              onChange={(e) => {
                const next = e.target.value;
                setStatusFilter(next);
                loadOrders(next);
              }}
            >
              <option value="all">All Orders</option>
              {ORDER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st.charAt(0).toUpperCase() + st.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {ordersLoading ? (
            <div className="empty-state">Loading customer orders...</div>
          ) : orders.length === 0 ? (
            <div className="card empty-state">No customer orders found.</div>
          ) : (
            orders.map((order) => (
              <div key={order.id} className="card card-body">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 12,
                    marginBottom: 10,
                  }}
                >
                  <div>
                    <strong>Order #{order.id}</strong>{' '}
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                      · {order.account_name} ({order.account_email}) ·{' '}
                      {new Date(order.created_at + 'Z').toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className={`status-badge status-${order.status}`}>
                      {order.status}
                    </span>
                    <select
                      aria-label={`Update status for order #${order.id}`}
                      className="form-control"
                      style={{ width: 150, padding: '6px 10px' }}
                      value={order.status}
                      disabled={order.status === 'cancelled'}
                      onChange={(e) =>
                        handleOrderStatusChange(order.id, e.target.value)
                      }
                    >
                      {ORDER_STATUSES
                        .filter((status) =>
                          status !== 'cancelled' || ['pending', 'processing'].includes(order.status)
                        )
                        .map((st) => (
                          <option key={st} value={st}>
                            {st.charAt(0).toUpperCase() + st.slice(1)}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <p style={{ margin: '0 0 12px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Shipping: {order.customer_name}, {order.shipping_address}, {order.city}{' '}
                  {order.postal_code} · Tel: {order.phone}
                </p>
                <p style={{ margin: '0 0 12px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Billing: {order.billing_address || order.shipping_address},{' '}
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
                    <span>Order Total</span>
                    <span>{formatINR(order.total_amount)}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            {customersLoading ? (
              <div className="empty-state">Loading registered users...</div>
            ) : customers.length === 0 ? (
              <div className="empty-state">No registered users found.</div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Email</th>
                    <th>Account type</th>
                    <th>Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((customer) => (
                    <tr key={customer.id}>
                      <td>{customer.name}</td>
                      <td>{customer.email}</td>
                      <td>{customer.role}</td>
                      <td>{new Date(`${customer.created_at}Z`).toLocaleDateString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
