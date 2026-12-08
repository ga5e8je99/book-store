'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { API_BASE } from '../lib/api';

export default function Topbar() {
  const pathname = usePathname();
  // 'checking' | 'ok' | 'down': a real request to the store API, re-checked every 30s.
  const [apiState, setApiState] = useState('checking');

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/settings`, { cache: 'no-store' });
        if (!cancelled) setApiState(res.ok ? 'ok' : 'down');
      } catch {
        if (!cancelled) setApiState('down');
      }
    };
    check();
    const t = setInterval(check, 30000);
    return () => { cancelled = true; clearInterval(t); };
  }, []);

  const getPageTitle = () => {
    switch (pathname) {
      case '/': return { title: 'Dashboard Overview', icon: 'fa-chart-pie' };
      case '/books': return { title: 'Books Catalog Management', icon: 'fa-book' };
      case '/orders': return { title: 'Orders & Sales Transactions', icon: 'fa-shopping-cart' };
      case '/users': return { title: 'Registered Customers', icon: 'fa-users' };
      case '/settings': return { title: 'Store Settings & Promo Codes', icon: 'fa-sliders-h' };
      default: return { title: 'Admin Console', icon: 'fa-tachometer-alt' };
    }
  };

  const current = getPageTitle();

  return (
    <header className="dashboard-topbar">
      <div className="topbar-title-area">
        <h2>
          <i className={`fas ${current.icon}`} style={{ color: 'var(--primary)' }}></i>
          {current.title}
        </h2>
      </div>

      <div className="topbar-actions">
        {/* Store API connection status (checked, not assumed) */}
        <div className="live-indicator">
          <span
            className={apiState === 'ok' ? 'pulse-dot-green' : undefined}
            style={apiState === 'ok' ? undefined : { width: 8, height: 8, borderRadius: '50%', display: 'inline-block', background: apiState === 'down' ? 'var(--danger)' : 'var(--text-muted)' }}
          ></span>
          <span>{apiState === 'ok' ? 'Store API connected' : apiState === 'down' ? 'Store API unreachable' : 'Checking store API...'}</span>
        </div>

        {/* Admin User Profile */}
        <div className="admin-avatar-box">
          <div className="admin-avatar">A</div>
          <div>
            <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-main)' }}>Admin</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Dashboard</div>
          </div>
        </div>
      </div>
    </header>
  );
}

