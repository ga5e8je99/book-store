'use client';

import React, { useState, useMemo } from 'react';
import { API_BASE } from '../lib/api';

export default function AnalyticsCharts({ orders = [], users = [], books = [] }) {
  const [activeTab, setActiveTab] = useState('revenue'); // 'revenue' | 'users'
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [timeframe, setTimeframe] = useState(String(new Date().getFullYear()));

  // Month names
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // Years that have data, plus the current year. Nothing here is hard-coded.
  const years = useMemo(() => {
    const set = new Set([String(new Date().getFullYear())]);
    [...orders, ...users].forEach((r) => {
      if (r.createdAt) set.add(String(new Date(r.createdAt).getFullYear()));
    });
    return [...set].sort().reverse();
  }, [orders, users]);

  // Every figure below is computed from the orders and users returned by the API.
  const monthlyData = useMemo(() => {
    const year = Number(timeframe);
    const months = monthNames.map((month) => ({ month, revenue: 0, orders: 0, newUsers: 0 }));
    orders.forEach((o) => {
      if (!o.createdAt) return;
      const d = new Date(o.createdAt);
      if (d.getFullYear() !== year) return;
      months[d.getMonth()].revenue += Number(o.amount) || 0;
      months[d.getMonth()].orders += 1;
    });
    let running = users.filter((u) => u.createdAt && new Date(u.createdAt).getFullYear() < year).length;
    users.forEach((u) => {
      if (!u.createdAt) return;
      const d = new Date(u.createdAt);
      if (d.getFullYear() === year) months[d.getMonth()].newUsers += 1;
    });
    return months.map((m) => {
      running += m.newUsers;
      return { ...m, cumulativeUsers: running };
    });
  }, [orders, users, timeframe]);

  const totalAnnualRevenue = useMemo(() => monthlyData.reduce((acc, m) => acc + m.revenue, 0), [monthlyData]);
  const totalAnnualOrders = useMemo(() => monthlyData.reduce((acc, m) => acc + m.orders, 0), [monthlyData]);
  const maxRevenue = useMemo(() => Math.max(0, ...monthlyData.map((m) => m.revenue)), [monthlyData]);
  const maxUsers = useMemo(() => Math.max(0, ...monthlyData.map((m) => m.cumulativeUsers)), [monthlyData]);
  const currentTotalUsers = monthlyData[monthlyData.length - 1]?.cumulativeUsers || 0;
  const bestMonth = useMemo(() => {
    const top = monthlyData.reduce((best, m) => (m.revenue > best.revenue ? m : best), monthlyData[0]);
    return top && top.revenue > 0 ? top : null;
  }, [monthlyData]);

  // Best sellers: units sold per title, summed from the items of real orders in the selected year.
  const bestSellers = useMemo(() => {
    const year = Number(timeframe);
    const byTitle = new Map();
    orders.forEach((o) => {
      if (!o.createdAt || new Date(o.createdAt).getFullYear() !== year) return;
      (Array.isArray(o.items) ? o.items : []).forEach((it) => {
        const qty = Number(it.quantity) || 1;
        const price = Number(it.price) || 0;
        const key = it.id || it.title;
        const cur = byTitle.get(key) || { id: key, title: it.title, price, unitsSold: 0, revenue: 0, image: it.image };
        cur.unitsSold += qty;
        cur.revenue += qty * price;
        byTitle.set(key, cur);
      });
    });
    return [...byTitle.values()]
      .map((b) => {
        const cat = books.find((x) => x.id === b.id || x.title === b.title);
        return { ...b, author: cat?.author || '', image: b.image || cat?.image || '' };
      })
      .sort((x, y) => y.unitsSold - x.unitsSold)
      .slice(0, 5);
  }, [orders, books, timeframe]);

  const topSellerMaxRevenue = Math.max(1, ...bestSellers.map((b) => b.revenue));

  return (
    <div style={{ marginBottom: '2.5rem' }}>
      {/* Top Section Header with Controls */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem',
        marginBottom: '1.25rem'
      }}>
        <div>
          <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '10px', margin: 0 }}>
            <i className="fas fa-chart-line" style={{ color: 'var(--primary)' }}></i>
            Annual Performance &amp; Analytics ({timeframe})
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: '4px 0 0' }}>
            Revenue, customer growth, and top sellers, computed from recorded orders and accounts.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {/* Chart View Switcher */}
          <div style={{
            background: 'var(--border-card)',
            padding: '4px',
            borderRadius: '8px',
            display: 'flex',
            border: '1px solid var(--border-strong)'
          }}>
            <button
              type="button"
              onClick={() => setActiveTab('revenue')}
              style={{
                background: activeTab === 'revenue' ? 'var(--primary)' : 'transparent',
                color: activeTab === 'revenue' ? '#ffffff' : 'var(--text-muted)',
                border: 'none',
                padding: '6px 14px',
                borderRadius: '6px',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.15s ease'
              }}
            >
              <i className="fas fa-dollar-sign"></i> Revenue
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('users')}
              style={{
                background: activeTab === 'users' ? 'var(--primary)' : 'transparent',
                color: activeTab === 'users' ? '#ffffff' : 'var(--text-muted)',
                border: 'none',
                padding: '6px 14px',
                borderRadius: '6px',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.15s ease'
              }}
            >
              <i className="fas fa-users"></i> User Growth
            </button>
          </div>

          <select
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value)}
            style={{
              background: 'var(--border-card)',
              border: '1px solid var(--border-strong)',
              color: 'var(--text-main)',
              padding: '7px 12px',
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            {years.map((y) => (
              <option key={y} value={y}>Year {y}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Charts & Analytics Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem', alignItems: 'stretch' }}>
        
        {/* Left Column: Interactive 12-Month Chart */}
        <div className="panel-card" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column' }}>
          
          {/* Card Top Highlights */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid var(--border-card)',
            paddingBottom: '1rem',
            marginBottom: '1.25rem',
            flexWrap: 'wrap',
            gap: '12px'
          }}>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em' }}>
                {activeTab === 'revenue' ? 'TOTAL REVENUE' : 'TOTAL REGISTERED READERS'}
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: activeTab === 'revenue' ? 'var(--primary)' : 'var(--primary)', marginTop: '2px' }}>
                {activeTab === 'revenue' ? `$${totalAnnualRevenue.toLocaleString()}` : `${currentTotalUsers.toLocaleString()} Users`}
              </div>
            </div>

            {/* Legend Keys */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', fontSize: '0.82rem' }}>
              {activeTab === 'revenue' ? (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-body)' }}>
                    <div style={{ width: '12px', height: '12px', background: 'var(--primary-solid)', borderRadius: '3px' }}></div>
                    <span>Gross Revenue</span>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-body)' }}>
                    <div style={{ width: '12px', height: '12px', background: 'var(--primary-solid)', borderRadius: '3px' }}></div>
                    <span>Cumulative Readers</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-body)' }}>
                    <div style={{ width: '12px', height: '12px', background: 'var(--text-muted)', borderRadius: '3px' }}></div>
                    <span>Monthly New Signups</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* SVG Responsive Chart Canvas */}
          <div style={{ position: 'relative', flex: 1, minHeight: '260px', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
            
            {/* Background Grid Lines */}
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: '30px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              pointerEvents: 'none',
              opacity: 0.15
            }}>
              <div style={{ borderBottom: '1px dashed #ffffff', width: '100%' }}></div>
              <div style={{ borderBottom: '1px dashed #ffffff', width: '100%' }}></div>
              <div style={{ borderBottom: '1px dashed #ffffff', width: '100%' }}></div>
              <div style={{ borderBottom: '1px dashed #ffffff', width: '100%' }}></div>
            </div>

            {/* Bars Container (12 Months) */}
            <div style={{
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              height: '220px',
              padding: '0 8px',
              position: 'relative',
              zIndex: 2,
              gap: '8px'
            }}>
              {monthlyData.map((item, index) => {
                const isHovered = hoveredIndex === index;
                const value = activeTab === 'revenue' ? item.revenue : item.cumulativeUsers;
                const maxVal = activeTab === 'revenue' ? maxRevenue : maxUsers;
                const heightPercent = maxVal > 0 ? Math.max(2, Math.round((value / (maxVal * 1.1)) * 100)) : 0;
                
                return (
                  <div
                    key={item.month}
                    onMouseEnter={() => setHoveredIndex(index)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    style={{
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      height: '100%',
                      justifyContent: 'flex-end',
                      cursor: 'pointer',
                      position: 'relative'
                    }}
                  >
                    {/* Hover Floating Tooltip */}
                    {isHovered && (
                      <div style={{
                        position: 'absolute',
                        bottom: `${heightPercent + 10}%`,
                        background: 'var(--dark)',
                        border: '1px solid var(--primary)',
                        borderRadius: '8px',
                        padding: '8px 12px',
                        boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
                        zIndex: 20,
                        whiteSpace: 'nowrap',
                        pointerEvents: 'none',
                        transform: 'translateX(-50%)',
                        left: '50%'
                      }}>
                        <div style={{ fontWeight: 800, color: 'var(--text-main)', fontSize: '0.85rem', marginBottom: '4px' }}>
                          {item.month} {timeframe}
                        </div>
                        {activeTab === 'revenue' ? (
                          <>
                            <div style={{ color: 'var(--primary)', fontWeight: 700, fontSize: '0.8rem' }}>
                              Revenue: ${item.revenue.toLocaleString()}
                            </div>
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem', marginTop: '2px' }}>
                              Orders: {item.orders}
                            </div>
                          </>
                        ) : (
                          <>
                            <div style={{ color: 'var(--primary)', fontWeight: 700, fontSize: '0.8rem' }}>
                              Total Readers: {item.cumulativeUsers}
                            </div>
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                              New Signups: +{item.newUsers}
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    {/* Bar Stack */}
                    <div style={{
                      width: '100%',
                      maxWidth: '34px',
                      height: `${heightPercent}%`,
                      background: isHovered ? 'var(--primary)' : 'var(--primary)',
                      borderRadius: '6px 6px 0 0',
                      position: 'relative',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'flex-end',
                      transition: 'all 0.2s ease',
                      border: isHovered ? '1px solid var(--primary)' : 'none'
                    }}>
                    </div>

                    {/* X-Axis Month Label */}
                    <div style={{
                      marginTop: '8px',
                      fontSize: '0.75rem',
                      fontWeight: isHovered ? 800 : 600,
                      color: isHovered ? '#ffffff' : 'var(--text-muted)',
                      transition: 'color 0.2s ease'
                    }}>
                      {item.month}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Summary KPI Strip */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '12px',
            marginTop: '1.25rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border-card)'
          }}>
            <div style={{ background: 'var(--bg-app)', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-card)' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>BEST MONTH</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '2px' }}>
                {bestMonth ? `${bestMonth.month} ($${bestMonth.revenue.toLocaleString()})` : 'No orders yet'}
              </div>
            </div>

            <div style={{ background: 'var(--bg-app)', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-card)' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>MONTHLY AVG. REVENUE</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--primary)', marginTop: '2px' }}>
                ${Math.round(totalAnnualRevenue / 12).toLocaleString()} / mo
              </div>
            </div>

            <div style={{ background: 'var(--bg-app)', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-card)' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>TOTAL ORDERS</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--warning-accent)', marginTop: '2px' }}>
                {totalAnnualOrders.toLocaleString()} Orders
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Best Sellers  */}
        <div className="panel-card" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid var(--border-card)',
            paddingBottom: '1rem',
            marginBottom: '1rem'
          }}>
            <div>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <i className="fas fa-crown" style={{ color: 'var(--warning-accent)' }}></i>
                Best Sellers Ranking
              </h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.78rem', margin: '3px 0 0' }}>
                Titles ranked by units sold in recorded orders.
              </p>
            </div>

            <span className="badge-status badge-warning" style={{ fontSize: '0.72rem' }}>
              Top 5
            </span>
          </div>

          {/* Ranked List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', flex: 1 }}>
            {bestSellers.length === 0 && (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '2rem 0' }}>No sales recorded for {timeframe}.</div>
            )}
            {bestSellers.map((book, idx) => {
              const sharePercent = Math.round((book.revenue / topSellerMaxRevenue) * 100);
              const rankColor = idx === 0 ? 'var(--warning)' : idx === 1 ? 'var(--border-strong)' : idx === 2 ? '#b45309' : 'var(--border-strong)';
              const rankBadge = `#${idx + 1}`;

              return (
                <div
                  key={book.id}
                  style={{
                    background: 'var(--bg-app)',
                    border: '1px solid var(--border-card)',
                    borderRadius: '10px',
                    padding: '10px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {/* Rank Badge */}
                  <div style={{
                    width: '26px',
                    height: '26px',
                    borderRadius: '6px',
                    background: rankColor,
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: '0.78rem',
                    flexShrink: 0
                  }}>
                    {rankBadge}
                  </div>

                  {/* Book Image */}
                  <img
                    src={book.image && book.image.startsWith('/') ? API_BASE + book.image : book.image}
                    alt={book.title}
                    style={{
                      width: '36px',
                      height: '48px',
                      objectFit: 'cover',
                      borderRadius: '4px',
                      background: 'var(--border-card)',
                      flexShrink: 0
                    }}
                  />

                  {/* Title & Stats */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontWeight: 700,
                      color: 'var(--text-main)',
                      fontSize: '0.85rem',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}>
                      {book.title}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span>{book.author}</span>
                      <span>&bull;</span>
                      <span style={{ color: 'var(--primary)', fontWeight: 600 }}>${book.price.toFixed(2)}</span>
                    </div>

                    {/* Progress Bar of Sales Volume */}
                    <div style={{
                      height: '5px',
                      background: 'var(--border-card)',
                      borderRadius: '999px',
                      marginTop: '6px',
                      overflow: 'hidden'
                    }}>
                      <div style={{
                        height: '100%',
                        width: `${sharePercent}%`,
                        background: idx === 0 ? 'var(--warning-accent)' : 'var(--primary)',
                        borderRadius: '999px'
                      }}></div>
                    </div>
                  </div>

                  {/* Units & Revenue */}
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontWeight: 800, color: 'var(--primary)', fontSize: '0.88rem' }}>
                      ${book.revenue.toLocaleString()}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                      {book.unitsSold} sold
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
