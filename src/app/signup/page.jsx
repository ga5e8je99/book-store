'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

export default function SignupPage() {
  const router = useRouter();
  const { login } = useAuth();
  const { showToast } = useCart();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== passwordConfirm) {
      setError('Passwords do not match. Please verify.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, passwordConfirm })
      });

      const data = await response.json();

      if (response.ok && (data.status === 'success' || data.success)) {
        const userData = data.data?.result || data.user || { name, email };
        login(userData);
        showToast(`Welcome to BookStore, <b>${name}</b>!`);
        router.push('/');
      } else {
        setError(data.message || 'Registration failed. Try a different email.');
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
          <h2 className="auth-title">Create Account</h2>
          <p className="auth-subtitle">Sign up for a JWT-backed account.</p>

          {error && (
            <div style={{
              background: 'var(--danger-bg)',
              color: 'var(--danger)',
              border: '1px solid var(--danger-line)',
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
              <label className="form-label-custom">Full Name</label>
              <input
                type="text"
                required
                className="form-control-custom"
                placeholder="Alex Morgan"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="form-group-custom">
              <label className="form-label-custom">Email Address</label>
              <input
                type="email"
                required
                className="form-control-custom"
                placeholder="alex@example.com"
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
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="form-group-custom">
              <label className="form-label-custom">Confirm Password</label>
              <input
                type="password"
                required
                className="form-control-custom"
                placeholder="Re-type your password"
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-auth-submit"
            >
              {loading ? (
                <>
                  <i className="fas fa-spinner fa-spin"></i> Creating Account...
                </>
              ) : (
                'Create Your Account'
              )}
            </button>
          </form>

          <div className="auth-switch-text">
            Already have an account? <Link href="/login">Sign in instead</Link>
          </div>
        </div>

        {/* Right Visual Column */}
        <div className="auth-visual-column">
          <div className="auth-mark" aria-hidden="true">
            <svg viewBox="0 0 150 108" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="0" y="26" width="22" height="74" rx="1.5" fill="var(--accent)" />
              <rect x="18" y="26" width="2" height="74" fill="rgba(255,255,255,0.35)" />
              <rect x="4" y="56" width="14" height="2" fill="rgba(21, 51, 82,0.45)" />
              <rect x="25" y="10" width="20" height="90" rx="1.5" fill="rgba(255, 251, 243, 0.92)" />
              <rect x="41" y="10" width="2" height="90" fill="rgba(255,255,255,0.28)" />
              <rect x="29" y="40" width="12" height="2" fill="rgba(21,51,82,0.45)" />
              <rect x="48" y="34" width="24" height="66" rx="1.5" fill="rgba(57, 154, 170,0.45)" />
              <rect x="68" y="34" width="2" height="66" fill="rgba(255,255,255,0.3)" />
              <rect x="52" y="66" width="16" height="2" fill="rgba(255,255,255,0.55)" />
              <rect x="75" y="18" width="21" height="82" rx="1.5" fill="rgba(57, 154, 170,0.22)" />
              <rect x="92" y="18" width="2" height="82" fill="rgba(255,255,255,0.25)" />
              <rect x="124" y="12" width="22" height="88" rx="1.5" fill="var(--accent-cyan)" />
              <rect x="142" y="12" width="2" height="88" fill="rgba(255,255,255,0.3)" />
              <rect x="128" y="44" width="14" height="2" fill="rgba(21,51,82,0.5)" />
              <g transform="rotate(16 100 100)">
                <rect x="100" y="24" width="19" height="76" rx="1.5" fill="rgba(57, 154, 170,0.62)" />
                <rect x="115" y="24" width="2" height="76" fill="rgba(255,255,255,0.32)" />
                <rect x="104" y="52" width="11" height="2" fill="rgba(255,255,255,0.55)" />
              </g>
              <path d="M0 100.5h150" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
              <path d="M0 106.5h80" stroke="rgba(57, 154, 170,0.6)" strokeWidth="1" />
            </svg>
          </div>
          <span className="auth-eyebrow">New account</span>
          <h3 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '8px' }}>
            A Haven for Readers
          </h3>
          <p style={{ color: 'var(--on-dark-muted)', fontSize: '0.9rem', maxWidth: '280px', margin: 0 }}>
            Enjoy customized reading suggestions, seasonal discounts, and fast doorstep shipping on every release.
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
