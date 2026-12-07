import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LogOut,
  Menu,
  Package,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cart, resetLocalCart } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    resetLocalCart();
    setMenuOpen(false);
    navigate('/');
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <div className="announcement-bar">
        Complimentary Pan-India Shipping on Orders Above ₹1,999 · New Season Edit Live
      </div>
      <header className="navbar">
        <div className="container navbar-inner">
          <Link to="/" className="brand" onClick={closeMenu}>
            <span className="brand-mark">
              <ShoppingBag size={17} />
            </span>
            <span>SHOPORA</span>
          </Link>

          <button
            type="button"
            className="menu-toggle"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <nav className={`nav-links ${menuOpen ? 'open' : ''}`}>
            <NavLink to="/" end className="nav-link" onClick={closeMenu}>
              Shop All
            </NavLink>

            <NavLink to="/cart" className="nav-link" onClick={closeMenu}>
              <ShoppingCart size={17} />
              <span>Cart</span>
              {isAuthenticated && cart.itemCount > 0 && (
                <span className="cart-badge">{cart.itemCount}</span>
              )}
            </NavLink>

            {isAuthenticated && (
              <NavLink to="/orders" className="nav-link" onClick={closeMenu}>
                <Package size={17} />
                <span>My Orders</span>
              </NavLink>
            )}

            {isAuthenticated && (
              <NavLink to="/profile" className="nav-link" onClick={closeMenu}>
                <User size={17} />
                <span>Account</span>
              </NavLink>
            )}

            {isAdmin && (
              <NavLink to="/admin" className="nav-link" onClick={closeMenu}>
                <ShieldCheck size={17} />
                <span>Admin</span>
              </NavLink>
            )}

            {isAuthenticated ? (
              <>
                <span className="nav-user">
                  <User size={15} />
                  <span>{user.name}</span>
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleLogout}
                >
                  <LogOut size={15} />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className="nav-link" onClick={closeMenu}>
                  Login
                </NavLink>
                <NavLink
                  to="/register"
                  className="btn btn-primary btn-sm"
                  onClick={closeMenu}
                >
                  Create Account
                </NavLink>
              </>
            )}
          </nav>
        </div>
      </header>
    </>
  );
}
