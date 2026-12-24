import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  BarChart3,
  Table2,
  RotateCcw,
} from 'lucide-react';

function getTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function toDateStr(isoOrDate) {
  if (!isoOrDate) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrDate)) return isoOrDate;
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function isWithinRange(dateStr, fromDate, toDate) {
  if (!fromDate && !toDate) return true;
  if (!dateStr) return false;
  if (fromDate && dateStr < fromDate) return false;
  if (toDate && dateStr > toDate) return false;
  return true;
}

export default function DashboardPanel({
  clients = [],
  emails = [],
  templates = [],
  onNavigate = () => {},
}) {
  const today = getTodayStr();
  const [mode, setMode] = useState('all'); // 'all' | 'today' | 'custom'
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [tableSearch, setTableSearch] = useState('');

  const handleSelectToday = () => {
    setMode('today');
    setFromDate(today);
    setToDate(today);
  };

  const handleSelectAll = () => {
    setMode('all');
    setFromDate('');
    setToDate('');
  };

  const handleFromChange = (val) => {
    setFromDate(val);
    setMode(val || toDate ? 'custom' : 'all');
  };

  const handleToChange = (val) => {
    setToDate(val);
    setMode(fromDate || val ? 'custom' : 'all');
  };

  const filteredClients = useMemo(() => {
    return clients.filter((c) => {
      const recordDate = toDateStr(c.createdAt) || toDateStr(c.outreachDate);
      return isWithinRange(recordDate, fromDate, toDate);
    });
  }, [clients, fromDate, toDate]);

  const filteredEmails = useMemo(() => {
    return emails.filter((e) => {
      const recordDate = toDateStr(e.createdAt);
      return isWithinRange(recordDate, fromDate, toDate);
    });
  }, [emails, fromDate, toDate]);

  const sentTodayCount = useMemo(
    () => emails.filter((e) => toDateStr(e.createdAt) === today).length,
    [emails, today]
  );

  // Last 7 days email counts for Area Chart
  const last7Days = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const key = `${y}-${m}-${day}`;
      const label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      const count = emails.filter((e) => toDateStr(e.createdAt) === key).length;
      days.push({ key, label, count });
    }
    return days;
  }, [emails]);

  // Clients by Status for Bar Chart
  const barData = useMemo(() => {
    const statuses = ['Interested', 'Follow Up', 'Converted', 'Pending', 'Not Interested'];
    const rows = statuses.map((st) => ({
      label: st,
      count: filteredClients.filter((c) => (c.interestedStatus || 'Pending') === st).length,
    }));
    const max = Math.max(1, ...rows.map((r) => r.count));
    return { rows, max };
  }, [filteredClients]);

  // Searchable DataTable rows
  const tableRows = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    if (!q) return filteredClients;
    return filteredClients.filter((c) =>
      [c.clientName, c.companyName, c.cityName, c.contactInfo, c.interestedStatus]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [filteredClients, tableSearch]);

  // Area Chart SVG points
  const areaMax = Math.max(1, ...last7Days.map((d) => d.count));
  const chartW = 460;
  const chartH = 155;
  const padX = 28;
  const padY = 18;
  const points = last7Days.map((d, idx) => {
    const x = padX + (idx * (chartW - padX * 2)) / 6;
    const y = chartH - padY - (d.count / areaMax) * (chartH - padY * 2);
    return { ...d, x, y };
  });
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${chartH - padY} L ${points[0].x} ${chartH - padY} Z`;

  return (
    <div className="sb-dashboard">
      <h1 className="sb-h1">Dashboard</h1>

      {/* Classic SB Admin Gray Breadcrumb + Date Filter */}
      <div className="sb-breadcrumb">
        <span>Dashboard</span>
        <div className="sb-filter-row">
          <button
            type="button"
            className={`btn ${mode === 'today' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={handleSelectToday}
          >
            Today
          </button>
          <button
            type="button"
            className={`btn ${mode === 'all' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={handleSelectAll}
          >
            All Time
          </button>
          <input
            type="date"
            className="filter-select"
            style={{ padding: '4px 8px', fontSize: 12 }}
            value={fromDate}
            onChange={(e) => handleFromChange(e.target.value)}
            title="From date"
          />
          <span style={{ color: '#6c757d', fontSize: 12 }}>to</span>
          <input
            type="date"
            className="filter-select"
            style={{ padding: '4px 8px', fontSize: 12 }}
            value={toDate}
            onChange={(e) => handleToChange(e.target.value)}
            title="To date"
          />
          {(fromDate || toDate) && (
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '4px 8px' }}
              onClick={handleSelectAll}
              title="Reset date filter"
            >
              <RotateCcw size={12} />
            </button>
          )}
        </div>
      </div>

      {/* 4 Signature SB Admin Colored Cards */}
      <div className="sb-cards-grid">
        <div className="sb-color-card primary" onClick={() => onNavigate('clients')}>
          <div className="sb-color-card-body">
            <span>Total Clients</span>
            <strong>{filteredClients.length}</strong>
          </div>
          <div className="sb-color-card-footer">
            <span>View Details</span>
          </div>
        </div>

        <div className="sb-color-card warning" onClick={() => onNavigate('emails')}>
          <div className="sb-color-card-body">
            <span>Sent Today</span>
            <strong>{sentTodayCount}</strong>
          </div>
          <div className="sb-color-card-footer">
            <span>View Details</span>
          </div>
        </div>

        <div className="sb-color-card success" onClick={() => onNavigate('emails')}>
          <div className="sb-color-card-body">
            <span>Sent Emails</span>
            <strong>{filteredEmails.length}</strong>
          </div>
          <div className="sb-color-card-footer">
            <span>View Details</span>
          </div>
        </div>

        <div className="sb-color-card danger" onClick={() => onNavigate('templates')}>
          <div className="sb-color-card-body">
            <span>Active Templates</span>
            <strong>{templates.filter((t) => t.isActive !== false).length}</strong>
          </div>
          <div className="sb-color-card-footer">
            <span>View Details</span>
          </div>
        </div>
      </div>

      {/* 2 Side-by-Side Chart Cards */}
      <div className="sb-charts-grid">
        {/* Area Chart */}
        <div className="sb-card">
          <div className="sb-card-header">
            <TrendingUp size={15} />
            <span>Emails Sent (Last 7 Days)</span>
          </div>
          <div className="sb-card-body">
            <svg
              viewBox={`0 0 ${chartW} ${chartH + 22}`}
              style={{ width: '100%', height: 195, display: 'block' }}
            >
              {[0, 0.5, 1].map((t) => {
                const y = chartH - padY - t * (chartH - padY * 2);
                return (
                  <line
                    key={t}
                    x1={padX}
                    x2={chartW - padX}
                    y1={y}
                    y2={y}
                    stroke="#e9ecef"
                    strokeWidth="1"
                  />
                );
              })}
              <path d={areaPath} fill="rgba(13, 110, 253, 0.18)" />
              <path d={linePath} fill="none" stroke="#0d6efd" strokeWidth="2.5" />
              {points.map((p) => (
                <g key={p.key}>
                  <circle cx={p.x} cy={p.y} r="4" fill="#0d6efd" stroke="#ffffff" strokeWidth="1.5" />
                  <text
                    x={p.x}
                    y={chartH + 8}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#6c757d"
                  >
                    {p.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* Bar Chart */}
        <div className="sb-card">
          <div className="sb-card-header">
            <BarChart3 size={15} />
            <span>Clients by Status</span>
          </div>
          <div className="sb-card-body">
            <div className="sb-bar-chart">
              {barData.rows.map((r) => (
                <div key={r.label} className="sb-bar-col">
                  <div className="sb-bar-val">{r.count}</div>
                  <div className="sb-bar-track-v">
                    <div
                      className="sb-bar-fill-v"
                      style={{
                        height: `${Math.max(4, Math.round((r.count / barData.max) * 100))}%`,
                      }}
                    />
                  </div>
                  <div className="sb-bar-lbl" title={r.label}>
                    {r.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom DataTable Card */}
      <div className="sb-card">
        <div className="sb-card-header">
          <Table2 size={15} />
          <span>Clients Table ({tableRows.length})</span>
        </div>
        <div className="sb-card-body">
          <div className="sb-datatable-top">
            <span style={{ fontSize: 12.5, color: '#6c757d' }}>
              Showing {Math.min(10, tableRows.length)} of {tableRows.length} entries
            </span>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
              Search:
              <input
                type="text"
                className="filter-select"
                style={{ padding: '4px 8px', width: 190 }}
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Filter table..."
              />
            </label>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="sb-table">
              <thead>
                <tr>
                  <th>Client Name</th>
                  <th>Company</th>
                  <th>City</th>
                  <th>No. / Email</th>
                  <th>Outreach Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {!tableRows.length ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', color: '#6c757d', padding: 24 }}>
                      No matching clients found.
                    </td>
                  </tr>
                ) : (
                  tableRows.slice(0, 10).map((c) => (
                    <tr key={c._id}>
                      <td style={{ fontWeight: 600 }}>{c.clientName}</td>
                      <td>{c.companyName || '—'}</td>
                      <td>{c.cityName || '—'}</td>
                      <td>{c.contactInfo || '—'}</td>
                      <td>{c.outreachDate || '—'}</td>
                      <td>{c.interestedStatus || 'Pending'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
