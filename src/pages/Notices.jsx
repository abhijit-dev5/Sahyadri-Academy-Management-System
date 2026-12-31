import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { Alert, Spinner, EmptyRow, confirmDialog } from '@/components/ui';
import { ApiError } from '@/components/Layout';

const CATEGORIES = ['Lecture Schedule', 'Holiday', 'Academy Announcement', 'Examination', 'Physical Training', 'General Notice'];
const BADGE_COLORS = {
  'Lecture Schedule': 'primary',
  Holiday: 'warning',
  'Academy Announcement': 'info',
  Examination: 'danger',
  'Physical Training': 'success',
  'General Notice': 'secondary',
};

const emptyForm = { title: '', description: '', category: 'General Notice' };

export default function Notices() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    const params = category ? { category } : {};
    api
      .get('/notices', { params })
      .then((res) => {
        if (res.data?.success) setRows(res.data.data);
      })
      .catch((err) => setError(err))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const openAdd = () => {
    setEditId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = (row) => {
    setEditId(row.id);
    setForm({ title: row.title, description: row.description, category: row.category });
    setShowModal(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = editId ? await api.put(`/notices/${editId}`, form) : await api.post('/notices', form);
      if (res.data?.success) {
        setMessage(res.data.message);
        setShowModal(false);
        load();
      }
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row) => {
    if (!confirmDialog(`Delete the notice "${row.title}"?`)) return;
    try {
      const res = await api.delete(`/notices/${row.id}`);
      if (res.data?.success) {
        setMessage(res.data.message);
        load();
      }
    } catch (err) {
      setError(err);
    }
  };

  return (
    <>
      {message && <Alert type="success" message={message} onClose={() => setMessage('')} />}
      <ApiError error={error} />

      <div className="d-flex justify-content-between align-items-center mb-3">
        <span className="text-muted small">{rows.length} notice(s)</span>
        <button className="btn btn-lda" onClick={openAdd}>
          <i className="bi bi-megaphone me-2" />Publish Notice
        </button>
      </div>

      <div className="card mb-3">
        <div className="card-body">
          <div className="row g-2 align-items-end">
            <div className="col-md-6">
              <label className="form-label">Filter by category</label>
              <select className="form-select" value={category} onChange={(e) => { setCategory(e.target.value); }}>
                <option value="">All categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <button className="btn btn-lda w-100" onClick={load}>
                <i className="bi bi-funnel me-1" /> Apply
              </button>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="row g-3">
          {rows.length === 0 && (
            <div className="col-12">
              <div className="table-container p-4 text-center text-muted">No notices published yet.</div>
            </div>
          )}
          {rows.map((row) => (
            <div className="col-md-6 col-xl-4" key={row.id}>
              <div className="card h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <span className={`badge badge-lda bg-${BADGE_COLORS[row.category] || 'secondary'}-subtle text-${BADGE_COLORS[row.category] || 'secondary'}`}>
                      {row.category}
                    </span>
                    <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                      <i className="bi bi-calendar3 me-1" />
                      {new Date(row.published_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </div>
                  </div>
                  <h6 className="fw-bold mb-1">{row.title}</h6>
                  <p className="text-muted mb-0" style={{ fontSize: '0.86rem' }}>{row.description}</p>
                </div>
                <div className="card-footer bg-white border-top-0 d-flex justify-content-end gap-1">
                  <button className="btn btn-sm btn-outline-primary" onClick={() => openEdit(row)}>
                    <i className="bi bi-pencil" />
                  </button>
                  <button className="btn btn-sm btn-outline-danger" onClick={() => remove(row)}>
                    <i className="bi bi-trash" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal d-block" tabIndex={-1} style={{ background: 'rgba(0,0,0,0.4)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <form onSubmit={save}>
                <div className="modal-header">
                  <h5 className="modal-title">{editId ? 'Edit Notice' : 'Publish Notice'}</h5>
                  <button type="button" className="btn-close" onClick={() => setShowModal(false)} />
                </div>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Title *</label>
                    <input
                      className="form-control"
                      required
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Category *</label>
                    <select
                      className="form-select"
                      required
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-1">
                    <label className="form-label">Description *</label>
                    <textarea
                      className="form-control"
                      rows={4}
                      required
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-lda" disabled={saving}>
                    {saving ? 'Saving...' : editId ? 'Update Notice' : 'Publish'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
