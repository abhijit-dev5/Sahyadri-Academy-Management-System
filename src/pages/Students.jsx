import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { Alert, Spinner, EmptyRow, StatusBadge, confirmDialog } from '@/components/ui';
import { ApiError } from '@/components/Layout';

const CATEGORIES = ['Army', 'Police', 'Study Room', 'Both'];
const emptyForm = {
  full_name: '',
  mobile: '',
  email: '',
  address: '',
  category: 'Army',
  admission_date: new Date().toISOString().slice(0, 10),
  is_active: true,
};

export default function Students() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [viewStudent, setViewStudent] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    const params = {};
    if (search.trim()) params.search = search.trim();
    if (category) params.category = category;
    if (status) params.status = status;
    api
      .get('/students', { params })
      .then((res) => {
        if (res.data?.success) setRows(res.data.data);
        else setError({ message: res.data?.message || 'Could not load students.' });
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
      full_name: row.full_name,
      mobile: row.mobile,
      email: row.email || '',
      address: row.address || '',
      category: row.category,
      admission_date: row.admission_date,
      is_active: row.is_active === 1,
    });
    setShowModal(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = editId
        ? await api.put(`/students/${editId}`, form)
        : await api.post('/students', form);
      if (res.data?.success) {
        setMessage(res.data.message);
        setShowModal(false);
        load();
      } else {
        setError({ response: { data: { message: res.data?.message || 'Could not save.' } } });
      }
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row) => {
    const mode = window.prompt(
      `Delete ${row.full_name} (${row.student_code})?\nType DELETE to remove permanently, or type CANCEL.`,
      ''
    );
    if (mode === 'DELETE') {
      try {
        const res = await api.delete(`/students/${row.id}`);
        if (res.data?.success) {
          setMessage(res.data.message);
          load();
        }
      } catch (err) {
        setError(err);
      }
    } else if (mode !== null) {
      const res = await api.put(`/students/${row.id}`, {
        ...form,
        ...row,
        is_active: 0,
        admission_date: row.admission_date,
      });
      if (res.data?.success) {
        setMessage(`${row.full_name} marked as inactive.`);
        load();
      }
    }
  };

  const toggleActive = async (row) => {
    try {
      const res = await api.put(`/students/${row.id}`, {
        full_name: row.full_name,
        mobile: row.mobile,
        email: row.email || '',
        address: row.address || '',
        category: row.category,
        admission_date: row.admission_date,
        is_active: row.is_active === 1 ? 0 : 1,
      });
      if (res.data?.success) {
        setMessage(`${row.full_name} is now ${row.is_active === 1 ? 'inactive' : 'active'}.`);
        load();
      }
    } catch (err) {
      setError(err);
    }
  };

  const view = (row) => setViewStudent(row);

  return (
    <>
      {message && <Alert type="success" message={message} onClose={() => setMessage('')} />}
      <ApiError error={error} />

      <div className="card mb-3">
        <div className="card-body">
          <div className="row g-2 align-items-end">
            <div className="col-md-4">
              <label className="form-label">Search</label>
              <input
                className="form-control"
                placeholder="Name, mobile or student ID (e.g. STU0001)"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && load()}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label">Category</label>
              <select className="form-select" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">All categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label">Status</label>
              <select className="form-select" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">All</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="col-md-2 d-flex gap-2">
              <button className="btn btn-lda flex-fill" onClick={load}>
                <i className="bi bi-search me-1" /> Search
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="d-flex justify-content-between align-items-center mb-3">
        <span className="text-muted small">{rows.length} student(s) found</span>
        <button className="btn btn-lda" onClick={openAdd}>
          <i className="bi bi-person-plus me-2" />Add Student
        </button>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="table-container">
          <table className="table mb-0">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Full Name</th>
                <th>Mobile</th>
                <th>Category</th>
                <th>Admission Date</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && <EmptyRow colSpan={7} />}
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="fw-semibold text-lda">{row.student_code}</td>
                  <td>{row.full_name}</td>
                  <td>{row.mobile}</td>
                  <td>
                    <span className="badge badge-lda bg-lda-light text-lda">{row.category}</span>
                  </td>
                  <td>{row.admission_date}</td>
                  <td>
                    <StatusBadge active={row.is_active === 1} />
                  </td>
                  <td className="text-end text-nowrap">
                    <button className="btn btn-sm btn-outline-secondary me-1" onClick={() => view(row)} title="View">
                      <i className="bi bi-eye" />
                    </button>
                    <button className="btn btn-sm btn-outline-primary me-1" onClick={() => openEdit(row)} title="Edit">
                      <i className="bi bi-pencil" />
                    </button>
                    <button
                      className={`btn btn-sm me-1 ${row.is_active === 1 ? 'btn-outline-warning' : 'btn-outline-success'}`}
                      onClick={() => toggleActive(row)}
                      title={row.is_active === 1 ? 'Deactivate' : 'Activate'}
                    >
                      <i className={`bi ${row.is_active === 1 ? 'bi-pause-circle' : 'bi-play-circle'}`} />
                    </button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => remove(row)} title="Delete">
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
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content">
              <form onSubmit={save}>
                <div className="modal-header">
                  <h5 className="modal-title">{editId ? 'Edit Student' : 'Add New Student'}</h5>
                  <button type="button" className="btn-close" onClick={() => setShowModal(false)} />
                </div>
                <div className="modal-body">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">Full Name *</label>
                      <input
                        className="form-control"
                        required
                        value={form.full_name}
                        onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Mobile Number *</label>
                      <input
                        className="form-control"
                        required
                        value={form.mobile}
                        onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Email</label>
                      <input
                        type="email"
                        className="form-control"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                      />
                    </div>
                    <div className="col-md-6">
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
                    <div className="col-md-6">
                      <label className="form-label">Admission Date *</label>
                      <input
                        type="date"
                        className="form-control"
                        required
                        value={form.admission_date}
                        onChange={(e) => setForm({ ...form, admission_date: e.target.value })}
                      />
                    </div>
                    <div className="col-md-6 d-flex align-items-end">
                      <div className="form-check form-switch">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          id="activeSwitch"
                          checked={form.is_active}
                          onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                        />
                        <label className="form-check-label" htmlFor="activeSwitch">Active</label>
                      </div>
                    </div>
                    <div className="col-12">
                      <label className="form-label">Address</label>
                      <textarea
                        className="form-control"
                        rows={2}
                        value={form.address}
                        onChange={(e) => setForm({ ...form, address: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-lda" disabled={saving}>
                    {saving ? 'Saving...' : editId ? 'Update Student' : 'Register Student'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {viewStudent && (
        <div className="modal d-block" tabIndex={-1} style={{ background: 'rgba(0,0,0,0.4)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Student Profile</h5>
                <button type="button" className="btn-close" onClick={() => setViewStudent(null)} />
              </div>
              <div className="modal-body">
                <table className="table table-sm mb-0">
                  <tbody>
                    <tr><th style={{ width: '40%' }}>Student ID</th><td className="fw-semibold text-lda">{viewStudent.student_code}</td></tr>
                    <tr><th>Full Name</th><td>{viewStudent.full_name}</td></tr>
                    <tr><th>Mobile</th><td>{viewStudent.mobile}</td></tr>
                    <tr><th>Email</th><td>{viewStudent.email || '-'}</td></tr>
                    <tr><th>Address</th><td>{viewStudent.address || '-'}</td></tr>
                    <tr><th>Category</th><td>{viewStudent.category}</td></tr>
                    <tr><th>Admission Date</th><td>{viewStudent.admission_date}</td></tr>
                    <tr><th>Status</th><td><StatusBadge active={viewStudent.is_active === 1} /></td></tr>
                  </tbody>
                </table>
              </div>
              <div className="modal-footer">
                <button className="btn btn-outline-secondary" onClick={() => setViewStudent(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
