
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const API_URL =
  process.env.REACT_APP_API_URL ||
  'https://paw-pals-backend.vercel.app';

export default function Navbar() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // =========================
  // Check Logged-in User
  // =========================
  useEffect(() => {
    const checkAuth = async () => {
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
  }, []);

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
    <nav
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        padding: '15px 30px',
        background: '#2e7d32',
        color: '#fff'
      }}
    >
      <h2>PawPals</h2>

      <div>
        <Link
          to="/"
          style={{
            color: '#fff',
            marginRight: '15px',
            textDecoration: 'none'
          }}
        >
          Home
        </Link>

        {!loading && (
          user ? (
            <>
              <Link
                to="/add-pet"
                style={{
                  color: '#fff',
                  marginRight: '15px',
                  textDecoration: 'none'
                }}
              >
                Add Pet
              </Link>

              <button
                onClick={handleLogout}
                style={{
                  background: '#d32f2f',
                  color: '#fff',
                  border: 'none',
                  padding: '6px 12px',
                  cursor: 'pointer',
                  borderRadius: '4px'
                }}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                style={{
                  color: '#fff',
                  marginRight: '15px',
                  textDecoration: 'none'
                }}
              >
                Login
              </Link>

              <Link
                to="/register"
                style={{
                  color: '#fff',
                  textDecoration: 'none'
                }}
              >
                Register
              </Link>
            </>
          )
        )}
      </div>
    </nav>
  );
}
