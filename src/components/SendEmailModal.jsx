import React, { useState, useEffect, useMemo, useRef } from 'react';
import * as XLSX from 'xlsx';
import {
  X,
  Send,
  Plus,
  Users,
  FileSpreadsheet,
  AtSign,
  Upload,
  Download,
  Search,
  Trash2,
} from 'lucide-react';
import RichEmailEditor, { resolveTokensInHtml } from './RichEmailEditor';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function extractEmail(contactInfo = '') {
  const match = contactInfo.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  return match ? match[0] : '';
}

// Finds the column key in a row object matching any of the candidate names
function findColumn(headers, candidates) {
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z]/g, '');
  for (const cand of candidates) {
    const hit = headers.find((h) => norm(h) === cand);
    if (hit) return hit;
  }
  for (const cand of candidates) {
    const hit = headers.find((h) => norm(h).includes(cand));
    if (hit) return hit;
  }
  return null;
}

function downloadSampleExcel() {
  const ws = XLSX.utils.aoa_to_sheet([
    ['Name', 'Email', 'Company', 'City'],
    ['Dr. Rahul Sharma', 'rahul@example.com', 'Apex Dental', 'Mumbai'],
    ['Priya Verma', 'priya@example.com', 'Smile Clinic', 'Delhi'],
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Recipients');
  XLSX.writeFile(wb, 'dbvertex_bulk_email_sample.xlsx');
}

export default function SendEmailModal({
  isOpen,
  onClose,
  onSend,
  clients = [],
  templates = [],
  onOpenCreateTemplate,
  user = null,
  preselectedIds = [],
  replyTo = null,
}) {
  const [mode, setMode] = useState('clients'); // 'clients' | 'excel' | 'manual'

  // Select clients mode
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [clientSearch, setClientSearch] = useState('');

  // Excel mode
  const [excelRows, setExcelRows] = useState([]);
  const [excelFileName, setExcelFileName] = useState('');
  const [excelInfo, setExcelInfo] = useState('');
  const [registerAsClients, setRegisterAsClients] = useState(true);
  const fileInputRef = useRef(null);

  // Manual mode
  const [manualEmail, setManualEmail] = useState('');
  const [manualName, setManualName] = useState('');

  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (replyTo?.email) {
      setMode('manual');
      setSelectedIds(new Set());
      setManualEmail(replyTo.email || '');
      setManualName(replyTo.name || '');
      setSubject(replyTo.subject || '');
    } else {
      setMode('clients');
      setSelectedIds(new Set(preselectedIds));
      setManualEmail('');
      setManualName('');
      setSubject('');
    }
    setClientSearch('');
    setExcelRows([]);
    setExcelFileName('');
    setExcelInfo('');
    setRegisterAsClients(true);
    setBody('');
    setError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const clientsWithEmail = useMemo(
    () =>
      clients.map((c) => ({ ...c, _email: extractEmail(c.contactInfo || '') })),
    [clients]
  );

  const visibleClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return clientsWithEmail;
    return clientsWithEmail.filter((c) =>
      [c.clientName, c.companyName, c.cityName, c._email]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [clientsWithEmail, clientSearch]);

  if (!isOpen) return null;

  const allTemplates = templates.filter((t) => t.isActive !== false);

  const selectableVisible = visibleClients.filter((c) => c._email);
  const allVisibleSelected =
    selectableVisible.length > 0 &&
    selectableVisible.every((c) => selectedIds.has(c._id));

  const toggleClient = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) selectableVisible.forEach((c) => next.delete(c._id));
      else selectableVisible.forEach((c) => next.add(c._id));
      return next;
    });
  };

  const handleExcelUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
      if (!rows.length) {
        setError('The Excel file is empty.');
        return;
      }

      const headers = Object.keys(rows[0]);
      const emailCol = findColumn(headers, ['email', 'emailid', 'emailaddress', 'mail']);
      const nameCol = findColumn(headers, ['name', 'clientname', 'fullname']);
      const companyCol = findColumn(headers, ['company', 'companyname']);
      const cityCol = findColumn(headers, ['city', 'cityname']);

      if (!emailCol) {
        setError('Could not find an "Email" column in the Excel file. Please add headers: Name, Email.');
        return;
      }

      const seen = new Set();
      let invalid = 0;
      let duplicates = 0;
      const parsed = [];
      rows.forEach((r) => {
        const email = String(r[emailCol] || '').trim().toLowerCase();
        if (!EMAIL_REGEX.test(email)) {
          invalid += 1;
          return;
        }
        if (seen.has(email)) {
          duplicates += 1;
          return;
        }
        seen.add(email);
        parsed.push({
          email,
          name: nameCol ? String(r[nameCol] || '').trim() : '',
          company: companyCol ? String(r[companyCol] || '').trim() : '',
          city: cityCol ? String(r[cityCol] || '').trim() : '',
        });
      });

      setExcelRows(parsed);
      setExcelFileName(file.name);
      setExcelInfo(
        `${parsed.length} valid recipients loaded` +
          (invalid ? ` • ${invalid} invalid emails skipped` : '') +
          (duplicates ? ` • ${duplicates} duplicates removed` : '')
      );
    } catch (err) {
      setError(`Failed to read Excel file: ${err.message}`);
    }
  };

  const removeExcelRow = (email) => {
    setExcelRows((prev) => prev.filter((r) => r.email !== email));
  };

  // Build the recipient list for the current mode
  const getRecipients = () => {
    if (mode === 'clients') {
      return clientsWithEmail
        .filter((c) => selectedIds.has(c._id) && c._email)
        .map((c) => ({ clientId: c._id, clientName: c.clientName, toEmail: c._email, client: c }));
    }
    if (mode === 'excel') {
      return excelRows.map((r) => {
        const existing = clientsWithEmail.find((c) => c._email.toLowerCase() === r.email);
        return {
          clientId: existing?._id || null,
          clientName: r.name || existing?.clientName || '',
          toEmail: r.email,
          client: existing || {
            clientName: r.name,
            companyName: r.company,
            cityName: r.city,
            contactInfo: r.email,
          },
        };
      });
    }
    const email = manualEmail.trim();
    if (!email) return [];
    const existing = clientsWithEmail.find((c) => c._email.toLowerCase() === email.toLowerCase());
    return [
      {
        clientId: existing?._id || null,
        clientName: manualName.trim() || existing?.clientName || '',
        toEmail: email,
        client: existing || { clientName: manualName.trim(), contactInfo: email },
      },
    ];
  };

  const recipients = getRecipients();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const plain = body.replace(/<[^>]*>/g, '').trim();
    if (!recipients.length) {
      setError(
        mode === 'clients'
          ? 'Please select at least one client.'
          : mode === 'excel'
          ? 'Please upload an Excel file with Name and Email columns.'
          : 'Please enter a recipient email.'
      );
      return;
    }
    if (mode === 'manual' && !EMAIL_REGEX.test(manualEmail.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!subject.trim() || !plain) {
      setError('Please enter subject and message.');
      return;
    }

    setSending(true);
    setError('');
    try {
      // Personalize tokens per recipient
      const payload = recipients.map((r) => ({
        clientId: r.clientId,
        clientName: r.clientName,
        toEmail: r.toEmail,
        subject: resolveTokensInHtml(subject.trim(), r.client),
        body: resolveTokensInHtml(body, r.client),
      }));

      const importRows =
        mode === 'excel' && registerAsClients
          ? excelRows
              .filter((r) => r.name)
              .map((r) => ({
                clientName: r.name,
                email: r.email,
                companyName: r.company,
                cityName: r.city,
              }))
          : null;

      await onSend(payload, importRows);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to send email.');
    } finally {
      setSending(false);
    }
  };

  const tabStyle = (active) => ({
    flex: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: '8px 10px',
    border: 'none',
    borderRadius: 6,
    fontSize: 12.5,
    fontWeight: 600,
    fontFamily: 'inherit',
    cursor: 'pointer',
    background: active ? '#ffffff' : 'transparent',
    color: active ? '#0f172a' : '#64748b',
    boxShadow: active ? '0 1px 3px rgba(15,23,42,0.1)' : 'none',
  });

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-window" style={{ maxWidth: 820 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            <Send size={15} />
            Compose & Send Email
          </h2>
          <button type="button" className="modal-close" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}
        >
          <div className="modal-content">
            {error && <div className="alert-error">{error}</div>}

            {/* Recipient mode tabs */}
            <div className="form-section-title">1. Recipients</div>
            <div
              style={{
                display: 'flex',
                gap: 4,
                background: '#f1f5f9',
                padding: 4,
                borderRadius: 8,
                marginBottom: 12,
              }}
            >
              <button type="button" style={tabStyle(mode === 'clients')} onClick={() => setMode('clients')}>
                <Users size={14} /> Select Clients
              </button>
              <button type="button" style={tabStyle(mode === 'excel')} onClick={() => setMode('excel')}>
                <FileSpreadsheet size={14} /> Upload Excel (Bulk)
              </button>
              <button type="button" style={tabStyle(mode === 'manual')} onClick={() => setMode('manual')}>
                <AtSign size={14} /> Manual Email
              </button>
            </div>

            {/* SELECT CLIENTS */}
            {mode === 'clients' && selectedIds.size > 0 && (
              <div className="chosen-box">
                <div className="chosen-title">
                  Chosen Recipients ({selectedIds.size})
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: '2px 8px', fontSize: 11 }}
                    onClick={() => setSelectedIds(new Set())}
                  >
                    Clear all
                  </button>
                </div>
                <div className="chosen-chips">
                  {clientsWithEmail
                    .filter((c) => selectedIds.has(c._id))
                    .map((c) => (
                      <span key={c._id} className="chosen-chip">
                        <strong>{c.clientName}</strong>
                        <span style={{ color: '#475569' }}>&lt;{c._email}&gt;</span>
                        <button
                          type="button"
                          onClick={() => toggleClient(c._id)}
                          title="Remove recipient"
                        >
                          <X size={11} />
                        </button>
                      </span>
                    ))}
                </div>
              </div>
            )}
            {mode === 'clients' && (
              <div className="recipient-box">
                <div className="recipient-box-header">
                  <label className="recipient-check-label">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleAllVisible}
                      disabled={!selectableVisible.length}
                    />
                    Select All
                  </label>
                  <div className="search-box" style={{ width: 230 }}>
                    <Search size={13} />
                    <input
                      type="text"
                      placeholder="Search clients..."
                      value={clientSearch}
                      onChange={(e) => setClientSearch(e.target.value)}
                    />
                  </div>
                  <span className="badge badge-yes">{selectedIds.size} selected</span>
                </div>
                <div className="recipient-list">
                  {!visibleClients.length ? (
                    <div className="recipient-empty">No clients found.</div>
                  ) : (
                    visibleClients.map((c) => (
                      <label
                        key={c._id}
                        className={`recipient-row ${!c._email ? 'disabled' : ''}`}
                        title={!c._email ? 'No email found in No./Email field' : ''}
                      >
                        <input
                          type="checkbox"
                          checked={selectedIds.has(c._id)}
                          onChange={() => toggleClient(c._id)}
                          disabled={!c._email}
                        />
                        <span style={{ fontWeight: 600, minWidth: 150 }}>{c.clientName}</span>
                        <span style={{ color: '#64748b', flex: 1 }}>
                          {c._email || 'No email'}
                        </span>
                        <span style={{ color: '#94a3b8' }}>{c.companyName}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* UPLOAD EXCEL */}
            {mode === 'excel' && (
              <div className="recipient-box">
                <div className="recipient-box-header">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    style={{ display: 'none' }}
                    onChange={handleExcelUpload}
                  />
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={13} />
                    {excelFileName ? 'Change File' : 'Upload Excel / CSV'}
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={downloadSampleExcel}>
                    <Download size={13} />
                    Sample File
                  </button>
                  {excelFileName && (
                    <span style={{ fontSize: 12, color: '#334155', fontWeight: 600 }}>
                      📄 {excelFileName}
                    </span>
                  )}
                </div>

                {excelInfo && (
                  <div style={{ padding: '6px 12px', fontSize: 12, color: '#15803d', background: '#f0fdf4' }}>
                    {excelInfo}
                  </div>
                )}

                <div className="recipient-list">
                  {!excelRows.length ? (
                    <div className="recipient-empty">
                      Upload an Excel file with columns <strong>Name</strong> and <strong>Email</strong>{' '}
                      (optional: Company, City).
                    </div>
                  ) : (
                    <table className="email-table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Company</th>
                          <th style={{ width: 40 }}></th>
                        </tr>
                      </thead>
                      <tbody>
                        {excelRows.map((r, i) => (
                          <tr key={r.email}>
                            <td style={{ color: '#94a3b8' }}>{i + 1}</td>
                            <td style={{ fontWeight: 600 }}>{r.name || '—'}</td>
                            <td>{r.email}</td>
                            <td>{r.company || '—'}</td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-danger-ghost btn-icon"
                                onClick={() => removeExcelRow(r.email)}
                                title="Remove"
                              >
                                <Trash2 size={12} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                <label
                  className="recipient-check-label"
                  style={{ padding: '9px 12px', borderTop: '1px solid #e2e8f0' }}
                >
                  <input
                    type="checkbox"
                    checked={registerAsClients}
                    onChange={(e) => setRegisterAsClients(e.target.checked)}
                  />
                  Also register these as clients in Client Info (existing emails are skipped)
                </label>
              </div>
            )}

            {/* MANUAL */}
            {mode === 'manual' && (
              <div className="form-grid-2">
                <div className="field">
                  <label>Recipient Name</label>
                  <input
                    type="text"
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    placeholder="e.g. Rahul Sharma"
                  />
                </div>
                <div className="field">
                  <label>To Email *</label>
                  <input
                    type="email"
                    value={manualEmail}
                    onChange={(e) => setManualEmail(e.target.value)}
                    placeholder="client@example.com"
                  />
                </div>
              </div>
            )}

            {/* MESSAGE */}
            <div className="form-section-title">2. Message</div>
            <div className="template-chips">
              <span style={{ fontSize: 11, fontWeight: 600, color: '#64748b' }}>Templates:</span>
              {allTemplates.map((tpl) => (
                <button
                  key={tpl._id}
                  type="button"
                  className="chip"
                  onClick={() => {
                    setSubject(tpl.subject || '');
                    setBody(tpl.body || '');
                  }}
                >
                  {tpl.name}
                </button>
              ))}
              {onOpenCreateTemplate && (
                <button
                  type="button"
                  className="chip"
                  style={{
                    borderColor: '#2563eb',
                    color: '#2563eb',
                    background: '#eff6ff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                  }}
                  onClick={onOpenCreateTemplate}
                >
                  <Plus size={11} />
                  Create Template
                </button>
              )}
            </div>

            <div className="field" style={{ marginBottom: 11 }}>
              <label>Subject *</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Email subject line"
              />
            </div>

            <div className="field">
              <label>Message * (tokens are personalized for each recipient)</label>
              <RichEmailEditor
                value={body}
                onChange={setBody}
                user={user}
                placeholder="Write your email message here..."
              />
            </div>
          </div>

          <div className="modal-footer">
            <span style={{ marginRight: 'auto', fontSize: 12, color: '#475569', fontWeight: 600 }}>
              Recipients: {recipients.length}
            </span>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-emerald" disabled={sending}>
              <Send size={14} />
              {sending
                ? 'Sending...'
                : recipients.length > 1
                ? `Send to ${recipients.length} Recipients`
                : 'Send Email'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
