import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { apiFetch } from '../api/client.js';
import { Alert } from '../components/Alert.jsx';
import { ProductCard } from '../components/ProductCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

function ProductSkeletonGrid() {
  return (
    <div className="product-grid" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: 8 }).map((_, idx) => (
        <div key={idx} className="skeleton-card">
          <div className="skeleton-box" style={{ aspectRatio: '3 / 4' }} />
          <div style={{ padding: 18, display: 'grid', gap: 10 }}>
            <div className="skeleton-box" style={{ height: 12, width: '40%', borderRadius: 6 }} />
            <div className="skeleton-box" style={{ height: 18, width: '85%', borderRadius: 6 }} />
            <div className="skeleton-box" style={{ height: 16, width: '50%', borderRadius: 6 }} />
            <div className="skeleton-box" style={{ height: 38, width: '100%', borderRadius: 999 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [allCatalogSnapshot, setAllCatalogSnapshot] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [addingId, setAddingId] = useState(null);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('newest');

  const isFiltering = Boolean(
    search.trim() || category !== 'all' || minPrice !== '' || maxPrice !== '' || sort !== 'newest'
  );

  const fetchProducts = useCallback(async (filters) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (filters.search.trim()) params.set('search', filters.search.trim());
      if (filters.category && filters.category !== 'all') {
        params.set('category', filters.category);
      }
      if (filters.minPrice !== '') params.set('minPrice', filters.minPrice);
      if (filters.maxPrice !== '') params.set('maxPrice', filters.maxPrice);
      if (filters.sort && filters.sort !== 'newest') params.set('sort', filters.sort);

      const query = params.toString();
      const data = await apiFetch(`/products${query ? `?${query}` : ''}`);
      setProducts(data.products);
      setCategories(data.categories);
      if (!query) {
        setAllCatalogSnapshot(data.products);
      }
    } catch (err) {
      setError(err.message || 'Failed to load products.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts({ search, category, minPrice, maxPrice, sort });
    }, 180);
    return () => clearTimeout(timer);
  }, [search, category, minPrice, maxPrice, sort, fetchProducts]);

  const handleResetFilters = () => {
    setSearch('');
    setCategory('all');
    setMinPrice('');
    setMaxPrice('');
    setSort('newest');
  };

  const scrollToCatalog = () => {
    const el = document.getElementById('catalog');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSelectCategoryTile = (cat) => {
    setCategory((prev) => (prev === cat ? 'all' : cat));
    scrollToCatalog();
  };

  const handleAddToCart = async (productId) => {
    setFeedback('');
    setError('');
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/' } });
      return;
    }

    setAddingId(productId);
    try {
      await addItem(productId, 1);
      setFeedback('Item added to your shopping cart.');
    } catch (err) {
      setError(err.message || 'Could not add item to cart.');
    } finally {
      setAddingId(null);
    }
  };

  const categoryTiles = useMemo(() => {
    const source = allCatalogSnapshot.length > 0 ? allCatalogSnapshot : products;
    const seen = new Map();
    for (const item of source) {
      if (!seen.has(item.category)) {
        seen.set(item.category, item.image_url || '/images/placeholder.svg');
      }
    }
    return categories.map((cat) => ({
      name: cat,
      image: seen.get(cat) || '/images/placeholder.svg',
    }));
  }, [categories, allCatalogSnapshot, products]);

  const featuredProducts = useMemo(
    () => allCatalogSnapshot.filter((p) => p.collection_tag === 'Featured').slice(0, 4),
    [allCatalogSnapshot]
  );

  const newArrivals = useMemo(
    () => allCatalogSnapshot.filter((p) => p.collection_tag === 'New Arrival').slice(0, 4),
    [allCatalogSnapshot]
  );

  const popularProducts = useMemo(
    () => allCatalogSnapshot.filter((p) => p.collection_tag === 'Popular').slice(0, 4),
    [allCatalogSnapshot]
  );

  return (
    <div className="container">
      {/* Hero Banner */}
      <section className="hero-section" aria-label="Seasonal collection spotlight">
        <img
          src="/images/hero-banner.jpg"
          alt="Shopora contemporary menswear and womenswear collection"
          className="hero-bg-img"
        />
        <div className="hero-overlay" />
        <div className="hero-content">
          <span className="hero-eyebrow">New Season Edit &apos;26</span>
          <h1 className="hero-title">Elevated Wardrobe &amp; Everyday Living</h1>
          <p className="hero-subtitle">
            Discover tailored organic apparel, handcrafted leather footwear, and studio essentials crafted for modern Indian wardrobes.
          </p>
          <div className="hero-actions">
            <button type="button" className="btn btn-primary" onClick={scrollToCatalog}>
              <span>Shop Collection</span>
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setCategory('Outerwear');
                scrollToCatalog();
              }}
            >
              Explore Outerwear
            </button>
          </div>
        </div>
      </section>

      <Alert type="error" message={error} />
      <Alert type="success" message={feedback} />

      {/* Shop by Category */}
      {categoryTiles.length > 0 && (
        <section className="store-section" aria-label="Shop by category">
          <div className="section-header">
            <div>
              <span className="section-eyebrow">Curated Departments</span>
              <h2 className="section-title">Shop by Category</h2>
            </div>
            {category !== 'all' && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setCategory('all')}
              >
                Show All Categories
              </button>
            )}
          </div>

          <div className="category-grid">
            {categoryTiles.map((cat) => (
              <button
                key={cat.name}
                type="button"
                className={`category-tile ${category === cat.name ? 'active' : ''}`}
                onClick={() => handleSelectCategoryTile(cat.name)}
              >
                <div className="category-tile-img">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src = '/images/placeholder.svg';
                    }}
                  />
                </div>
                <div className="category-tile-label">
                  <span>{cat.name}</span>
                  <ArrowRight size={14} />
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Curated Showcase Sections when browsing full storefront */}
      {!isFiltering && !loading && (
        <>
          {featuredProducts.length > 0 && (
            <section className="store-section" aria-label="Featured products">
              <div className="section-header">
                <div>
                  <span className="section-eyebrow">Editor&apos;s Selection</span>
                  <h2 className="section-title">Featured Pieces</h2>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={scrollToCatalog}
                >
                  View All <ArrowRight size={14} />
                </button>
              </div>
              <div className="product-grid">
                {featuredProducts.map((product) => (
                  <ProductCard
                    key={`featured-${product.id}`}
                    product={product}
                    onAddToCart={handleAddToCart}
                    addingId={addingId}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Editorial Promo Banner */}
          <section className="promo-banner" aria-label="Storefront boutique highlight">
            <img
              src="/images/promo-banner.jpg"
              alt="Shopora tailored apparel rack"
              loading="lazy"
            />
            <div className="promo-banner-content">
              <span className="section-eyebrow" style={{ color: '#e6c5a8' }}>
                Crafted Essentials
              </span>
              <h2 className="promo-banner-title">
                Timeless Fits &amp; Everyday Luxury — Starting at ₹1,299
              </h2>
              <p style={{ margin: '0 0 20px', color: '#e8e2d8' }}>
                Heavyweight organic cotton tees, selvedge denim, and artisanal accessories priced transparently in INR.
              </p>
              <button
                type="button"
                className="btn btn-accent"
                onClick={() => {
                  setCategory("Men's Apparel");
                  scrollToCatalog();
                }}
              >
                Explore Apparel
              </button>
            </div>
          </section>

          {newArrivals.length > 0 && (
            <section className="store-section" aria-label="New arrivals">
              <div className="section-header">
                <div>
                  <span className="section-eyebrow">Just Dropped</span>
                  <h2 className="section-title">New Arrivals</h2>
                </div>
              </div>
              <div className="product-grid">
                {newArrivals.map((product) => (
                  <ProductCard
                    key={`new-${product.id}`}
                    product={product}
                    onAddToCart={handleAddToCart}
                    addingId={addingId}
                  />
                ))}
              </div>
            </section>
          )}

          {popularProducts.length > 0 && (
            <section className="store-section" aria-label="Popular products">
              <div className="section-header">
                <div>
                  <span className="section-eyebrow">Customer Favorites</span>
                  <h2 className="section-title">Popular Right Now</h2>
                </div>
              </div>
              <div className="product-grid">
                {popularProducts.map((product) => (
                  <ProductCard
                    key={`popular-${product.id}`}
                    product={product}
                    onAddToCart={handleAddToCart}
                    addingId={addingId}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Full Interactive Catalog with Search & Filters */}
      <section id="catalog" className="store-section" aria-label="Complete catalog">
        <div className="page-header">
          <div>
            <span className="section-eyebrow">Browse All</span>
            <h2 className="page-title">
              {category === 'all' ? 'Complete Collection' : category}
            </h2>
            <p className="page-subtitle">
              {loading
                ? 'Loading products...'
                : `${products.length} item${products.length === 1 ? '' : 's'} available`}
            </p>
          </div>
        </div>

        <div className="card filters-bar" role="search" aria-label="Search and filter products">
          <div className="filter-field">
            <label htmlFor="search-input">Search</label>
            <div className="search-input-wrap">
              <Search size={16} />
              <input
                id="search-input"
                type="search"
                className="form-control"
                placeholder="Search tees, jackets, sneakers..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="filter-field">
            <label htmlFor="category-select">Category</label>
            <select
              id="category-select"
              className="form-control"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="min-price">Min Price (₹)</label>
            <input
              id="min-price"
              type="number"
              min="0"
              step="1"
              className="form-control"
              placeholder="₹0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
            />
          </div>

          <div className="filter-field">
            <label htmlFor="max-price">Max Price (₹)</label>
            <input
              id="max-price"
              type="number"
              min="0"
              step="1"
              className="form-control"
              placeholder="Any ₹"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
            />
          </div>

          <div className="filter-field">
            <label htmlFor="sort-select">Sort By</label>
            <select
              id="sort-select"
              className="form-control"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="newest">Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleResetFilters}
          >
            Reset
          </button>
        </div>

        {loading ? (
          <ProductSkeletonGrid />
        ) : products.length === 0 ? (
          <div className="card empty-state">
            <h3 style={{ marginTop: 0 }}>No products found</h3>
            <p>No products matched your current search or price filter.</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleResetFilters}
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={handleAddToCart}
                addingId={addingId}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
