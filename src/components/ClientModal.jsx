import React, { useState, useEffect } from 'react';
import { X, UserPlus, Save } from 'lucide-react';

const EMPTY_CLIENT = {
  cityName: '',
  section: '',
  clientName: '',
  linkedinProfileUrl: '',
  companyName: '',
  contactInfo: '',
  websiteLink: '',
  socialSiteLink: '',
  sentInvitation: 'No',
  postLink: '',
  postComment: '',
  likes: '',
  clientInterestedOrReply: '',
  outreachDate: '',
  nextFollowUp: '',
  interestedStatus: 'Pending',
  past: '',
  finalComment: '',
};

export default function ClientModal({ isOpen, onClose, onSave, initialData }) {
  const [form, setForm] = useState(EMPTY_CLIENT);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialData) {
      setForm({ ...EMPTY_CLIENT, ...initialData });
    } else {
      setForm({
        ...EMPTY_CLIENT,
        outreachDate: new Date().toISOString().slice(0, 10),
      });
    }
    setError('');
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.clientName.trim()) {
      setError('Client Name is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave(form);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save client.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-window" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            <UserPlus size={15} />
            {initialData ? 'Edit Client Record' : 'Add New Client (client_info)'}
          </h2>
          <button type="button" className="modal-close" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
          <div className="modal-content">
            {error && <div className="alert-error">{error}</div>}

            <div className="form-section-title">1. Client & Company Information</div>
            <div className="form-grid-3">
              <div className="field">
                <label>Client Name *</label>
                <input
                  name="clientName"
                  value={form.clientName}
                  onChange={handleChange}
                  placeholder="e.g. Dr. Rahul Sharma"
                  required
                />
              </div>
              <div className="field">
                <label>Company Name</label>
                <input
                  name="companyName"
                  value={form.companyName}
                  onChange={handleChange}
                  placeholder="e.g. Apex Dental Care"
                />
              </div>
              <div className="field">
                <label>No. / Email</label>
                <input
                  name="contactInfo"
                  value={form.contactInfo}
                  onChange={handleChange}
                  placeholder="Phone or Email"
                />
              </div>
              <div className="field">
                <label>City Name</label>
                <input
                  name="cityName"
                  value={form.cityName}
                  onChange={handleChange}
                  placeholder="e.g. Mumbai"
                />
              </div>
              <div className="field">
                <label>Section</label>
                <input
                  name="section"
                  value={form.section}
                  onChange={handleChange}
                  placeholder="e.g. Dental / Healthcare / SaaS"
                />
              </div>
              <div className="field">
                <label>Interested Status</label>
                <select
                  name="interestedStatus"
                  value={form.interestedStatus}
                  onChange={handleChange}
                >
                  <option value="Pending">Pending</option>
                  <option value="Interested">Interested</option>
                  <option value="Follow Up">Follow Up</option>
                  <option value="Converted">Converted</option>
                  <option value="Not Interested">Not Interested</option>
                </select>
              </div>
            </div>

            <div className="form-section-title">2. Profiles & Website Links</div>
            <div className="form-grid-3">
              <div className="field">
                <label>LinkedIn Profile URL</label>
                <input
                  name="linkedinProfileUrl"
                  value={form.linkedinProfileUrl}
                  onChange={handleChange}
                  placeholder="https://linkedin.com/in/..."
                />
              </div>
              <div className="field">
                <label>Website Link</label>
                <input
                  name="websiteLink"
                  value={form.websiteLink}
                  onChange={handleChange}
                  placeholder="https://company.com"
                />
              </div>
              <div className="field">
                <label>Social Site Link</label>
                <input
                  name="socialSiteLink"
                  value={form.socialSiteLink}
                  onChange={handleChange}
                  placeholder="Instagram / X / Facebook URL"
                />
              </div>
            </div>

            <div className="form-section-title">3. Engagement & LinkedIn Activity</div>
            <div className="form-grid-3">
              <div className="field">
                <label>Sent Invitation</label>
                <select
                  name="sentInvitation"
                  value={form.sentInvitation}
                  onChange={handleChange}
                >
                  <option value="No">No</option>
                  <option value="Yes">Yes</option>
                  <option value="Accepted">Accepted</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
              <div className="field">
                <label>Post Link</label>
                <input
                  name="postLink"
                  value={form.postLink}
                  onChange={handleChange}
                  placeholder="https://linkedin.com/posts/..."
                />
              </div>
              <div className="field">
                <label>Likes</label>
                <input
                  name="likes"
                  value={form.likes}
                  onChange={handleChange}
                  placeholder="e.g. Yes / 12 likes"
                />
              </div>
            </div>
            <div className="form-grid-2" style={{ marginTop: 11 }}>
              <div className="field">
                <label>Post Comment</label>
                <input
                  name="postComment"
                  value={form.postComment}
                  onChange={handleChange}
                  placeholder="Comment made on their post"
                />
              </div>
              <div className="field">
                <label>Client Interested or Reply</label>
                <input
                  name="clientInterestedOrReply"
                  value={form.clientInterestedOrReply}
                  onChange={handleChange}
                  placeholder="e.g. Replied asking for pricing"
                />
              </div>
            </div>

            <div className="form-section-title">4. Outreach Dates, Past & Final Comment</div>
            <div className="form-grid-3">
              <div className="field">
                <label>Outreach Date</label>
                <input
                  type="date"
                  name="outreachDate"
                  value={form.outreachDate}
                  onChange={handleChange}
                />
              </div>
              <div className="field">
                <label>Next Follow Up</label>
                <input
                  type="date"
                  name="nextFollowUp"
                  value={form.nextFollowUp}
                  onChange={handleChange}
                />
              </div>
              <div className="field">
                <label>Past</label>
                <input
                  name="past"
                  value={form.past}
                  onChange={handleChange}
                  placeholder="Previous interaction / history"
                />
              </div>
            </div>
            <div className="field" style={{ marginTop: 11 }}>
              <label>Comment (Final Remarks)</label>
              <textarea
                name="finalComment"
                value={form.finalComment}
                onChange={handleChange}
                placeholder="Additional notes or remarks about this client..."
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={14} />
              {saving ? 'Saving...' : initialData ? 'Update Client' : 'Save Client'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
