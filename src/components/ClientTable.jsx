import React from 'react';
import { ExternalLink, Pencil, Trash2, Users } from 'lucide-react';

function ensureHttp(url) {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  return `https://${url}`;
}

function getStatusBadgeClass(status = '') {
  const s = status.toLowerCase();
  if (s === 'interested') return 'badge badge-interested';
  if (s === 'follow up') return 'badge badge-followup';
  if (s === 'not interested') return 'badge badge-not-interested';
  if (s === 'converted') return 'badge badge-converted';
  return 'badge badge-pending';
}

function getInviteBadgeClass(val = '') {
  const v = val.toLowerCase();
  if (v === 'yes' || v === 'accepted') return 'badge badge-yes';
  return 'badge badge-no';
}

function LinkCell({ url, label }) {
  if (!url) return <span style={{ color: '#cbd5e1' }}>—</span>;
  return (
    <a
      href={ensureHttp(url)}
      target="_blank"
      rel="noreferrer"
      className="cell-link"
      title={url}
    >
      {label || 'Open'}
      <ExternalLink size={11} />
    </a>
  );
}

export default function ClientTable({
  clients,
  loading,
  onEdit,
  onDelete,
  selectionMode = false,
  selectedIds = new Set(),
  onSelectionChange = () => {},
}) {
  const extractEmail = (s = '') =>
    (s.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/) || [''])[0];
  const selectable = clients.filter((c) => extractEmail(c.contactInfo || ''));
  const allSelected =
    selectable.length > 0 && selectable.every((c) => selectedIds.has(c._id));

  const toggleOne = (id) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onSelectionChange(next);
  };

  const toggleAll = () => {
    const next = new Set(selectedIds);
    if (allSelected) selectable.forEach((c) => next.delete(c._id));
    else selectable.forEach((c) => next.add(c._id));
    onSelectionChange(next);
  };

  if (loading) {
    return (
      <div className="table-pane">
        <div className="empty-state">
          <p>Loading client_info records from MongoDB...</p>
        </div>
      </div>
    );
  }

  if (!clients.length) {
    return (
      <div className="table-pane">
        <div className="empty-state">
          <Users size={36} strokeWidth={1.5} color="#94a3b8" />
          <h3>No clients found in client_info</h3>
          <p>Use "Add Client" in Quick Actions on the left sidebar to add a client.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="table-pane">
      <table className="crm-table">
        <thead>
          <tr>
            <th className="sticky-col" style={{ minWidth: 165 }}>
              {selectionMode && (
                <input
                  type="checkbox"
                  className="row-check"
                  checked={allSelected}
                  onChange={toggleAll}
                  title="Select all clients with email"
                />
              )}
              Client Name
            </th>
            <th>City Name</th>
            <th>Section</th>
            <th>LinkedIn Profile URL</th>
            <th>Company Name</th>
            <th>No. / Email</th>
            <th>Website Link</th>
            <th>Social Site Link</th>
            <th>Sent Invitation</th>
            <th>Post Link</th>
            <th>Comment</th>
            <th>Likes</th>
            <th>Client Interested / Reply</th>
            <th>Outreach Date</th>
            <th>Next Follow Up</th>
            <th>Interested Status</th>
            <th>Past</th>
            <th>Final Comment</th>
            <th style={{ textAlign: 'center' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {clients.map((c) => {
            const hasEmail = Boolean(extractEmail(c.contactInfo || ''));
            const isSelected = selectedIds.has(c._id);
            return (
            <tr key={c._id} className={selectionMode && isSelected ? 'row-selected' : ''}>
              <td className="sticky-col" title={c.clientName} style={{ fontWeight: 600 }}>
                {selectionMode && (
                  <input
                    type="checkbox"
                    className="row-check"
                    checked={isSelected}
                    disabled={!hasEmail}
                    onChange={() => toggleOne(c._id)}
                    title={hasEmail ? 'Select for email' : 'No email in No./Email field'}
                  />
                )}
                {c.clientName}
              </td>
              <td title={c.cityName}>{c.cityName || '—'}</td>
              <td title={c.section}>{c.section || '—'}</td>
              <td>
                <LinkCell url={c.linkedinProfileUrl} label="LinkedIn" />
              </td>
              <td title={c.companyName}>{c.companyName || '—'}</td>
              <td title={c.contactInfo}>{c.contactInfo || '—'}</td>
              <td>
                <LinkCell url={c.websiteLink} label="Website" />
              </td>
              <td>
                <LinkCell url={c.socialSiteLink} label="Social" />
              </td>
              <td>
                <span className={getInviteBadgeClass(c.sentInvitation)}>
                  {c.sentInvitation || 'No'}
                </span>
              </td>
              <td>
                <LinkCell url={c.postLink} label="View Post" />
              </td>
              <td title={c.postComment}>{c.postComment || '—'}</td>
              <td title={c.likes}>{c.likes || '—'}</td>
              <td title={c.clientInterestedOrReply}>
                {c.clientInterestedOrReply || '—'}
              </td>
              <td>{c.outreachDate || '—'}</td>
              <td>{c.nextFollowUp || '—'}</td>
              <td>
                <span className={getStatusBadgeClass(c.interestedStatus)}>
                  {c.interestedStatus || 'Pending'}
                </span>
              </td>
              <td title={c.past}>{c.past || '—'}</td>
              <td title={c.finalComment}>{c.finalComment || '—'}</td>
              <td>
                <div className="row-actions" style={{ justifyContent: 'center' }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    title="Edit Client"
                    onClick={() => onEdit(c)}
                  >
                    <Pencil size={14} color="#2563eb" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger-ghost btn-icon"
                    title="Delete Client"
                    onClick={() => onDelete(c)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </td>
            </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
