
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';

const API_URL =
  process.env.REACT_APP_API_URL ||
  'https://paw-pals-backend.vercel.app';

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // =========================
  // Check Logged-in User
  // =========================
  useEffect(() => {
    const checkAuth = async () => {
      setLoading(true);

      try {
        const res = await fetch(`${API_URL}/api/auth/me`, {
          method: 'GET',
          credentials: 'include'
        });

        if (res.ok) {
          const data = await res.json();
          setUser(data.user || data);
        } else {
          setUser(null);
        }
      } catch (err) {
        console.error('Error checking authentication:', err);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, [location.pathname]);

  // =========================
  // Logout
  // =========================
  const handleLogout = async () => {
    try {
      const res = await fetch(`${API_URL}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include'
      });

      if (res.ok) {
        setUser(null);
        alert('Logged out successfully!');
        navigate('/login');
      } else {
        alert('Logout failed. Please try again.');
      }
    } catch (err) {
      console.error('Logout error:', err);
      alert('Error connecting to backend server');
    }
  };

  return (
    <nav className="navbar">
      <Link to="/" style={{ textDecoration: 'none' }}>
        <h2>PawPals 🐾</h2>
      </Link>

      <div className="nav-links">
        <Link to="/">Home</Link>

        {!loading && (
          user ? (
            <>
              <Link to="/submit-pet">Rehome a Pet</Link>

              {user.role === 'admin' && (
                <Link to="/admin">Admin Dashboard</Link>
              )}

              <button
                className="btn-logout"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Login</Link>
              <Link to="/register">Register</Link>
            </>
          )
        )}
      </div>
    </nav>
  );
}

export default Navbar;
