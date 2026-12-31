import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { Alert, Spinner, EmptyRow, StatusBadge, confirmDialog } from '@/components/ui';
import { ApiError } from '@/components/Layout';

const emptyForm = {
  name: '',
  description: '',
  duration_months: 1,
  total_fees: 0,
  is_active: true,
};

export default function Courses() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    api
      .get('/courses')
      .then((res) => {
        if (res.data?.success) setRows(res.data.data);
        else setError({ message: 'Could not load courses.' });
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
    setForm({
      name: row.name,
      description: row.description || '',
      duration_months: row.duration_months,
      total_fees: row.total_fees,
      is_active: row.is_active === 1,
    });
    setShowModal(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = editId ? await api.put(`/courses/${editId}`, form) : await api.post('/courses', form);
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
    if (!confirmDialog(`Delete the course "${row.name}"? This cannot be undone.`)) return;
    try {
      const res = await api.delete(`/courses/${row.id}`);
      if (res.data?.success) {
        setMessage(res.data.message);
        load();
      }
    } catch (err) {
      setError(err);
    }
  };

  const toggle = async (row) => {
    try {
      const res = await api.put(`/courses/${row.id}`, {
        name: row.name,
        description: row.description || '',
        duration_months: row.duration_months,
        total_fees: row.total_fees,
        is_active: row.is_active === 1 ? 0 : 1,
      });
      if (res.data?.success) {
        setMessage(`Course "${row.name}" is now ${row.is_active === 1 ? 'inactive' : 'active'}.`);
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
        <span className="text-muted small">{rows.length} course(s)</span>
        <button className="btn btn-lda" onClick={openAdd}>
          <i className="bi bi-plus-circle me-2" />Add Course
        </button>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="table-container">
          <table className="table mb-0">
            <thead>
              <tr>
                <th>Course Name</th>
                <th>Duration</th>
                <th>Total Fees</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && <EmptyRow colSpan={5} />}
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <div className="fw-semibold">{row.name}</div>
                    {row.description && <div className="text-muted small">{row.description}</div>}
                  </td>
                  <td>{row.duration_months} month(s)</td>
                  <td className="fw-semibold">
                    Rs. {Number(row.total_fees).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td><StatusBadge active={row.is_active === 1} /></td>
                  <td className="text-end text-nowrap">
                    <button className="btn btn-sm btn-outline-primary me-1" onClick={() => openEdit(row)}>
                      <i className="bi bi-pencil" />
                    </button>
                    <button
                      className={`btn btn-sm me-1 ${row.is_active === 1 ? 'btn-outline-warning' : 'btn-outline-success'}`}
                      onClick={() => toggle(row)}
                    >
                      <i className={`bi ${row.is_active === 1 ? 'bi-pause-circle' : 'bi-play-circle'}`} />
                    </button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => remove(row)}>
                      <i className="bi bi-trash" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="modal d-block" tabIndex={-1} style={{ background: 'rgba(0,0,0,0.4)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <form onSubmit={save}>
                <div className="modal-header">
                  <h5 className="modal-title">{editId ? 'Edit Course' : 'Add Course'}</h5>
                  <button type="button" className="btn-close" onClick={() => setShowModal(false)} />
                </div>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Course Name *</label>
                    <input
                      className="form-control"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </div>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">Duration (months) *</label>
                      <input
                        type="number"
                        min="1"
                        max="36"
                        className="form-control"
                        required
                        value={form.duration_months}
                        onChange={(e) => setForm({ ...form, duration_months: Number(e.target.value) })}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Total Fees (Rs.) *</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        className="form-control"
                        required
                        value={form.total_fees}
                        onChange={(e) => setForm({ ...form, total_fees: Number(e.target.value) })}
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label">Description</label>
                      <textarea
                        className="form-control"
                        rows={2}
                        value={form.description}
                        onChange={(e) => setForm({ ...form, description: e.target.value })}
                      />
                    </div>
                    <div className="col-12">
                      <div className="form-check form-switch">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          id="courseActive"
                          checked={form.is_active}
                          onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                        />
                        <label className="form-check-label" htmlFor="courseActive">Active</label>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-lda" disabled={saving}>
                    {saving ? 'Saving...' : editId ? 'Update Course' : 'Add Course'}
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
