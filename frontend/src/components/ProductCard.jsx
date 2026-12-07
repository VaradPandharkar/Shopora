import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { formatINR, getDiscountPercent } from '../utils/currency.js';

export function ProductCard({ product, onAddToCart, addingId }) {
  const imageSrc = product.image_url || '/images/placeholder.svg';
  const outOfStock = product.stock <= 0;
  const isAdding = addingId === product.id;
  const discountPct = getDiscountPercent(product.price, product.original_price);

  return (
    <article className="product-card">
      <div className="product-thumb-wrap">
        <Link to={`/products/${product.id}`} className="product-thumb">
          <img
            src={imageSrc}
            alt={product.name}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = '/images/placeholder.svg';
            }}
          />
        </Link>

        {(product.collection_tag || discountPct > 0) && (
          <div className="product-badges">
            {product.collection_tag ? (
              <span className="badge-pill badge-collection">
                {product.collection_tag}
              </span>
            ) : (
              <span />
            )}
            {discountPct > 0 && (
              <span className="badge-pill badge-discount">{discountPct}% OFF</span>
            )}
          </div>
        )}
      </div>

      <div className="product-card-body">
        <span className="product-category">{product.category}</span>
        <Link to={`/products/${product.id}`}>
          <h3 className="product-title">{product.name}</h3>
        </Link>

        <div className="product-price-row">
          <span className="product-price">{formatINR(product.price)}</span>
          {discountPct > 0 && (
            <>
              <span className="product-mrp">
                {formatINR(product.original_price)}
              </span>
              <span className="product-save">
                Save {formatINR(Number(product.original_price) - Number(product.price))}
              </span>
            </>
          )}
        </div>

        <div className="product-meta-row">
          <span className={`stock-pill ${outOfStock ? 'stock-out' : 'stock-in'}`}>
            {outOfStock ? 'Out of stock' : `${product.stock} in stock`}
          </span>
        </div>

        <div className="product-card-actions">
          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%' }}
            disabled={outOfStock || isAdding}
            onClick={() => onAddToCart(product.id)}
          >
            <ShoppingBag size={15} />
            <span>
              {outOfStock
                ? 'Out of Stock'
                : isAdding
                  ? 'Adding...'
                  : 'Add to Cart'}
            </span>
          </button>
        </div>
      </div>
    </article>
  );
}
