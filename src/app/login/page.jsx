'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const { showToast } = useCart();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (response.ok && (data.status === 'success' || data.success)) {
        const userData = data.data?.result || data.user || { name: email.split('@')[0], email };
        login(userData);
        showToast(`Welcome back, <b>${userData.name || 'Reader'}</b>!`);
        router.push('/');
      } else {
        setError(data.message || 'Invalid email or password.');
      }
    } catch (err) {
      setError('Connection failure. Please check your network.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '1rem 1.5rem 4rem' }}>
      <div className="auth-page-wrapper">
        {/* Left Form Column */}
        <div className="auth-form-column">
          <h2 className="auth-title">Welcome Back</h2>
          <p className="auth-subtitle">Log in to access your digital bookshelf and order history.</p>

          {error && (
            <div style={{
              background: '#fee2e2',
              color: '#b91c1c',
              border: '1px solid #f87171',
              padding: '10px 14px',
              borderRadius: '8px',
              marginBottom: '18px',
              fontSize: '0.88rem'
            }}>
              <i className="fas fa-exclamation-circle me-1"></i> {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group-custom">
              <label className="form-label-custom">Email Address</label>
              <input
                type="email"
                required
                className="form-control-custom"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group-custom">
              <label className="form-label-custom">Password</label>
              <input
                type="password"
                required
                className="form-control-custom"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-auth-submit"
            >
              {loading ? (
                <>
                  <i className="fas fa-spinner fa-spin"></i> Signing In...
                </>
              ) : (
                'Sign In to Account'
              )}
            </button>
          </form>

          <div className="auth-switch-text">
            Don&apos;t have an account yet? <Link href="/signup">Sign up for free</Link>
          </div>
        </div>

        {/* Right Visual Column */}
        <div className="auth-visual-column">
          <div className="auth-mark" aria-hidden="true">
            <svg viewBox="0 0 220 120" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="0" y="30" width="12" height="70" rx="1.5" fill="#00baa7" />
              <rect x="17" y="16" width="10" height="84" rx="1.5" fill="#00776e" />
              <rect x="32" y="40" width="13" height="60" rx="1.5" fill="rgba(0,186,167,0.45)" />
              <rect x="50" y="8" width="11" height="92" rx="1.5" fill="rgba(0,186,167,0.22)" />
              <rect x="66" y="26" width="10" height="74" rx="1.5" fill="#00776e" />
              <g transform="rotate(12 92 100)">
                <rect x="84" y="22" width="10" height="78" rx="1.5" fill="rgba(0,186,167,0.62)" />
              </g>
              <path d="M0 108h220" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
              <path d="M0 116h110" stroke="rgba(0,186,167,0.6)" strokeWidth="1" />
            </svg>
          </div>
          <span className="auth-eyebrow">Member access</span>
          <h3 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '8px' }}>
            Unlimited Stories Await
          </h3>
          <p style={{ color: '#93a0b8', fontSize: '0.9rem', maxWidth: '280px', margin: 0 }}>
            Unlock exclusive literary member perks, personalized author recommendations, and order tracking.
          </p>
          <div className="auth-meta">
            <span>BookStore</span>
            <span>Cairo &middot; EG</span>
          </div>
        </div>
      </div>
    </div>
  );
}

