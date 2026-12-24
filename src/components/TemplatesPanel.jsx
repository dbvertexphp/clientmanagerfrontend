import React from 'react';
import { FileText, Plus, Pencil, Trash2 } from 'lucide-react';

export default function TemplatesPanel({
  templates,
  onCreate,
  onEdit,
  onDelete,
  onToggleStatus,
}) {
  const activeCount = templates.filter((t) => t.isActive !== false).length;
  return (
    <div className="sent-email-drawer full">
      <div className="drawer-header">
        <div className="drawer-title">
          <FileText size={14} color="#2563eb" />
          <span>Email Templates (email_templates)</span>
          <span
            className="badge"
            style={{ background: '#dbeafe', color: '#1d4ed8', fontSize: 10.5 }}
          >
            {templates.length}
          </span>
          <span style={{ fontSize: 11, color: '#64748b', fontWeight: 500 }}>
            {activeCount} active • {templates.length - activeCount} inactive
          </span>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          style={{ padding: '4px 10px', fontSize: 11.5 }}
          onClick={onCreate}
        >
          <Plus size={13} />
          Create Template
        </button>
      </div>

      <div className="drawer-body" style={{ padding: 14 }}>
        {!templates.length ? (
          <div className="empty-state">
            <FileText size={36} strokeWidth={1.5} color="#94a3b8" />
            <h3>No custom email templates yet</h3>
            <p>
              Create reusable email templates with <code>{'{{name}}'}</code> and{' '}
              <code>{'{{company}}'}</code> placeholders to speed up outreach.
            </p>
            <button type="button" className="btn btn-primary" onClick={onCreate}>
              <Plus size={14} />
              Create First Template
            </button>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
              gap: 12,
            }}
          >
            {templates.map((tpl) => (
              <div
                key={tpl._id}
                style={{
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  padding: 14,
                  background: tpl.isActive === false ? '#f8fafc' : '#ffffff',
                  opacity: tpl.isActive === false ? 0.7 : 1,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      marginBottom: 6,
                    }}
                  >
                    <strong style={{ fontSize: 13.5, color: '#0f172a' }}>
                      {tpl.name}
                    </strong>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        title="Edit Template"
                        onClick={() => onEdit(tpl)}
                      >
                        <Pencil size={13} color="#2563eb" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-ghost btn-icon"
                        title="Delete Template"
                        onClick={() => onDelete(tpl)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: '#334155',
                      marginBottom: 6,
                    }}
                  >
                    Subject: {tpl.subject}
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: '#64748b',
                      maxHeight: 110,
                      overflow: 'hidden',
                      lineHeight: 1.5,
                    }}
                    dangerouslySetInnerHTML={{ __html: tpl.body }}
                  />
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderTop: '1px solid #f1f5f9',
                    paddingTop: 10,
                  }}
                >
                  <span
                    className={`badge ${
                      tpl.isActive === false ? 'badge-pending' : 'badge-interested'
                    }`}
                  >
                    {tpl.isActive === false ? 'Inactive' : 'Active'}
                  </span>
                  <label
                    className="toggle-switch"
                    title={
                      tpl.isActive === false
                        ? 'Click to activate'
                        : 'Click to deactivate'
                    }
                  >
                    <input
                      type="checkbox"
                      checked={tpl.isActive !== false}
                      onChange={(e) => onToggleStatus(tpl, e.target.checked)}
                    />
                    <span className="toggle-slider" />
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
