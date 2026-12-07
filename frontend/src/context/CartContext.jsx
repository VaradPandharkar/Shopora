import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch } from '../api/client.js';
import { useAuth } from './AuthContext.jsx';

const CartContext = createContext(null);

const EMPTY_CART = { items: [], itemCount: 0, subtotal: 0 };

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      setError('');
      return;
    }

    setLoading(true);
    try {
      const data = await apiFetch('/cart');
      setCart(data);
      setError('');
    } catch (requestError) {
      setError(requestError.message || 'Unable to load your shopping cart.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addItem = async (productId, quantity = 1) => {
    const data = await apiFetch('/cart', {
      method: 'POST',
      body: { productId, quantity },
    });
    setCart(data);
    setError('');
    return data;
  };

  const updateItemQuantity = async (productId, quantity) => {
    const data = await apiFetch(`/cart/${productId}`, {
      method: 'PUT',
      body: { quantity },
    });
    setCart(data);
    setError('');
    return data;
  };

  const removeItem = async (productId) => {
    const data = await apiFetch(`/cart/${productId}`, {
      method: 'DELETE',
    });
    setCart(data);
    setError('');
    return data;
  };

  const clearCart = async () => {
    const data = await apiFetch('/cart', { method: 'DELETE' });
    setCart(data);
    setError('');
    return data;
  };

  const resetLocalCart = () => {
    setCart(EMPTY_CART);
    setError('');
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        error,
        refreshCart,
        addItem,
        updateItemQuantity,
        removeItem,
        clearCart,
        resetLocalCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return ctx;
}
