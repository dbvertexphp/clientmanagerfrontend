import React, { useState, useEffect } from 'react';
import { X, FileText, Save } from 'lucide-react';
import RichEmailEditor from './RichEmailEditor';

export default function TemplateModal({
  isOpen,
  onClose,
  onSave,
  initialData,
  user = null,
}) {
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialData) {
      setName(initialData.name || '');
      setSubject(initialData.subject || '');
      setBody(initialData.body || '');
    } else {
      setName('');
      setSubject('');
      setBody('');
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const plain = body.replace(/<[^>]*>/g, '').trim();
    if (!name.trim() || !subject.trim() || !plain) {
      setError('Template name, subject, and message body are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({ name: name.trim(), subject: subject.trim(), body });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save template.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-window" style={{ maxWidth: 740 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            <FileText size={15} />
            {initialData ? 'Edit Email Template' : 'Create Email Template'}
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

            <div className="form-grid-2" style={{ marginBottom: 12 }}>
              <div className="field">
                <label>Template Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Dental Clinic Cold Outreach"
                  required
                />
              </div>

              <div className="field">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <label>Email Subject *</label>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      type="button"
                      className="chip"
                      style={{ padding: '1px 7px', fontSize: 10.5, borderColor: '#10b981', color: '#047857', background: '#ecfdf5' }}
                      onClick={() => setSubject((prev) => `${prev}${prev ? ' ' : ''}{{name}}`)}
                      title="Insert Client Name in Subject"
                    >
                      + Client Name
                    </button>
                    <button
                      type="button"
                      className="chip"
                      style={{ padding: '1px 7px', fontSize: 10.5 }}
                      onClick={() => setSubject((prev) => `${prev}${prev ? ' ' : ''}{{company}}`)}
                      title="Insert Company Name in Subject"
                    >
                      + Company
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Hello {{name}}, quick idea for {{company}}"
                  required
                />
              </div>
            </div>

            <div className="field">
              <label>
                Message *{' '}
                <span style={{ fontWeight: 400, color: '#6b7280', fontSize: 11.5 }}>
                  (Click <strong>+ CLIENT NAME</strong> or <strong>INSERT TOKEN</strong> below to auto-fill each client&apos;s name)
                </span>
              </label>
              <RichEmailEditor
                value={body}
                onChange={setBody}
                user={user}
                placeholder="Write your template message... Use INSERT TOKEN for dynamic client fields."
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={14} />
              {saving ? 'Saving...' : initialData ? 'Update Template' : 'Save Template'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
