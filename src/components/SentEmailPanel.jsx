import React, { useState, useMemo } from 'react';
import {
  Mail,
  ChevronUp,
  ChevronDown,
  Trash2,
  CheckCircle2,
  Clock,
  Calendar,
  RotateCcw,
} from 'lucide-react';

function getTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function toDateStr(iso) {
  if (!iso) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function SentEmailPanel({
  emails,
  isOpen,
  onToggle,
  onDelete,
  fullMode = false,
}) {
  const today = getTodayStr();
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'today' | 'range'
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const todayCount = useMemo(
    () => emails.filter((em) => toDateStr(em.createdAt) === today).length,
    [emails, today]
  );

  const filteredEmails = useMemo(() => {
    if (filterMode === 'all' && !fromDate && !toDate) return emails;
    return emails.filter((em) => {
      const d = toDateStr(em.createdAt);
      if (!d) return false;
      if (filterMode === 'today') return d === today;
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      return true;
    });
  }, [emails, filterMode, fromDate, toDate, today]);

  const selectToday = () => {
    setFilterMode('today');
    setFromDate(today);
    setToDate(today);
  };

  const selectAll = () => {
    setFilterMode('all');
    setFromDate('');
    setToDate('');
  };

  const handleFromChange = (val) => {
    setFromDate(val);
    setFilterMode(val || toDate ? 'range' : 'all');
  };

  const handleToChange = (val) => {
    setToDate(val);
    setFilterMode(fromDate || val ? 'range' : 'all');
  };

  const containerClass = fullMode
    ? 'sent-email-drawer full'
    : `sent-email-drawer ${isOpen ? 'open' : 'collapsed'}`;

  return (
    <div className={containerClass}>
      <div className="drawer-header" style={{ flexWrap: 'wrap', height: 'auto', minHeight: 38, padding: '6px 14px', gap: 10 }}>
        <div
          className="drawer-title"
          onClick={!fullMode ? onToggle : undefined}
          title={!fullMode ? 'Click to expand or collapse Sent Emails' : undefined}
        >
          <Mail size={14} color="#059669" />
          <span>Sent Emails</span>
          <span
            className="badge"
            style={{ background: '#dcfce7', color: '#15803d', fontSize: 10.5 }}
          >
            {filteredEmails.length} / {emails.length}
          </span>
          <span
            className="badge"
            style={{ background: '#eff6ff', color: '#1d4ed8', fontSize: 10.5 }}
          >
            Today: {todayCount}
          </span>
          {!fullMode &&
            (isOpen ? <ChevronDown size={14} /> : <ChevronUp size={14} />)}
        </div>

        {(isOpen || fullMode) && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              flexWrap: 'wrap',
            }}
          >
            <Calendar size={13} color="#64748b" />
            <button
              type="button"
              className={`btn ${filterMode === 'today' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '4px 9px', fontSize: 11.5 }}
              onClick={selectToday}
            >
              Today ({todayCount})
            </button>
            <button
              type="button"
              className={`btn ${filterMode === 'all' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '4px 9px', fontSize: 11.5 }}
              onClick={selectAll}
            >
              All ({emails.length})
            </button>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11.5, color: '#475569', fontWeight: 600 }}>
              From:
              <input
                type="date"
                className="filter-select"
                style={{ padding: '3px 6px', fontSize: 11.5 }}
                value={fromDate}
                onChange={(e) => handleFromChange(e.target.value)}
              />
            </label>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11.5, color: '#475569', fontWeight: 600 }}>
              To:
              <input
                type="date"
                className="filter-select"
                style={{ padding: '3px 6px', fontSize: 11.5 }}
                value={toDate}
                onChange={(e) => handleToChange(e.target.value)}
              />
            </label>

            {(fromDate || toDate) && (
              <button
                type="button"
                className="btn btn-ghost"
                style={{ padding: '4px 7px', fontSize: 11.5 }}
                onClick={selectAll}
                title="Reset filter"
              >
                <RotateCcw size={12} />
                Reset
              </button>
            )}
          </div>
        )}
      </div>

      {(isOpen || fullMode) && (
        <div className="drawer-body">
          {!filteredEmails.length ? (
            <div
              style={{
                padding: '28px 16px',
                textAlign: 'center',
                color: '#64748b',
                fontSize: 12.5,
              }}
            >
              {emails.length
                ? 'No emails found for the selected date filter.'
                : 'No emails sent yet. Use Send Email from Quick Actions in the left sidebar.'}
            </div>
          ) : (
            <table className="email-table">
              <thead>
                <tr>
                  <th>To Email</th>
                  <th>Client</th>
                  <th>Subject</th>
                  <th>Message Preview</th>
                  <th>Status</th>
                  <th>Sent At</th>
                  <th style={{ width: 48 }}></th>
                </tr>
              </thead>
              <tbody>
                {filteredEmails.map((em) => (
                  <tr key={em._id}>
                    <td style={{ fontWeight: 600 }}>{em.toEmail}</td>
                    <td>{em.clientName || '—'}</td>
                    <td style={{ fontWeight: 500 }}>{em.subject}</td>
                    <td
                      style={{
                        maxWidth: 280,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        color: '#475569',
                      }}
                      title={(em.body || '').replace(/<[^>]*>/g, ' ').trim()}
                    >
                      {(em.body || '').replace(/<[^>]*>/g, ' ').trim()}
                    </td>
                    <td>
                      <span
                        className="badge"
                        style={{
                          background:
                            em.status === 'Failed' ? '#fee2e2' : '#dcfce7',
                          color: em.status === 'Failed' ? '#b91c1c' : '#15803d',
                          gap: 4,
                        }}
                      >
                        {em.status === 'Failed' ? (
                          <Clock size={11} />
                        ) : (
                          <CheckCircle2 size={11} />
                        )}
                        {em.status}
                      </span>
                    </td>
                    <td style={{ color: '#64748b', whiteSpace: 'nowrap' }}>
                      {formatDateTime(em.createdAt)}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger-ghost btn-icon"
                        title="Delete email log"
                        onClick={() => onDelete(em._id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
