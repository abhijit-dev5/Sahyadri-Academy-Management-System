import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { Alert, Spinner, EmptyRow, StatusBadge, confirmDialog } from '@/components/ui';
import { ApiError } from '@/components/Layout';

const emptyMember = { student_id: '', seat_no: '', start_date: new Date().toISOString().slice(0, 10), end_date: '', monthly_fees: 0 };

export default function StudyRoom() {
  const [members, setMembers] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  const [today, setToday] = useState([]);
  const [showMember, setShowMember] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(emptyMember);
  const [saving, setSaving] = useState(false);

  // quick entry / exit
  const [entryStudent, setEntryStudent] = useState('');

  // per-member history
  const [historyMember, setHistoryMember] = useState(null);
  const [history, setHistory] = useState([]);

  const load = () => {
    setLoading(true);
    const params = {};
    if (search.trim()) params.search = search.trim();
    if (status) params.status = status;
    Promise.all([api.get('/study-room', { params }), api.get('/study-room/attendance/today'), api.get('/students')])
      .then(([m, t, s]) => {
        if (m.data?.success) setMembers(m.data.data);
        if (t.data?.success) setToday(t.data.data);
        if (s.data?.success) setStudents(s.data.data);
      })
      .catch((err) => setError(err))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const openAdd = () => {
    setEditId(null);
    setForm(emptyMember);
    setShowMember(true);
  };

  const openEdit = (row) => {
    setEditId(row.id);
    setForm({
      student_id: String(row.student_id),
      seat_no: row.seat_no || '',
      start_date: row.start_date,
      end_date: row.end_date || '',
      monthly_fees: row.monthly_fees,
    });
    setShowMember(true);
  };

  const saveMember = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = { ...form, student_id: Number(form.student_id) };
      const res = editId ? await api.put(`/study-room/${editId}`, body) : await api.post('/study-room', body);
      if (res.data?.success) {
        setMessage(res.data.message);
        setShowMember(false);
        load();
      }
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  const markEntry = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/study-room/attendance', { student_id: Number(entryStudent) });
      if (res.data?.success) {
        setMessage(res.data.message);
        setEntryStudent('');
        load();
      }
    } catch (err) {
      setError(err);
    }
  };

  const markExit = async (row) => {
    try {
      const res = await api.post('/study-room/attendance', {
        student_id: row.student_id,
        exit: true,
        entry_date: new Date().toISOString().slice(0, 10),
      });
      if (res.data?.success) {
        setMessage(res.data.message);
        load();
      }
    } catch (err) {
      setError(err);
    }
  };

  const removeMember = async (row) => {
    if (!confirmDialog(`Remove ${row.full_name} from the study room? Their attendance history will also be removed.`)) return;
    try {
      // Membership removal is done by deactivating (end date set + inactive).
      const res = await api.put(`/study-room/${row.id}`, {
        seat_no: row.seat_no || '',
        start_date: row.start_date,
        end_date: new Date().toISOString().slice(0, 10),
        monthly_fees: row.monthly_fees,
        is_active: false,
      });
      if (res.data?.success) {
        setMessage(`${row.full_name} removed from the study room (marked inactive).`);
        load();
      }
    } catch (err) {
      setError(err);
    }
  };

  const openHistory = async (row) => {
    setHistoryMember(row);
    try {
      const res = await api.get(`/study-room/attendance/${row.student_id}`);
      if (res.data?.success) setHistory(res.data.data);
    } catch (err) {
      setError(err);
    }
  };

  return (
    <>
      {message && <Alert type="success" message={message} onClose={() => setMessage('')} />}
      <ApiError error={error} />

      {/* Quick entry / exit */}
      <div className="card mb-4">
        <div className="card-header">Record Study Room Entry (First Floor)</div>
        <div className="card-body">
          <form onSubmit={markEntry} className="row g-2 align-items-end">
            <div className="col-md-6">
              <label className="form-label">Student (search by name or ID)</label>
              <select className="form-select" required value={entryStudent} onChange={(e) => setEntryStudent(e.target.value)}>
                <option value="">Select student</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.student_code} - {s.full_name} ({s.category})
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <button type="submit" className="btn btn-lda w-100">
                <i className="bi bi-box-arrow-in-right me-1" /> Record Entry
              </button>
            </div>
          </form>

          <h6 className="fw-bold text-muted mt-4 mb-2">TODAY IN THE STUDY ROOM</h6>
          <div className="table-container" style={{ boxShadow: 'none' }}>
            <table className="table table-sm mb-0">
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Name</th>
                  <th>Entry Time</th>
                  <th>Exit Time</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {today.length === 0 && <EmptyRow colSpan={5} text="No entries recorded today yet." />}
                {today.map((r) => (
                  <tr key={r.id}>
                    <td className="fw-semibold text-lda">{r.student_code}</td>
                    <td>{r.full_name}</td>
                    <td>{r.entry_time?.slice(0, 5)}</td>
                    <td>{r.exit_time ? r.exit_time.slice(0, 5) : <span className="badge badge-lda bg-success-subtle text-success">Inside</span>}</td>
                    <td className="text-end">
                      {!r.exit_time && (
                        <button className="btn btn-sm btn-outline-primary" onClick={() => markExit(r)}>
                          <i className="bi bi-box-arrow-right me-1" /> Record Exit
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Members */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h6 className="fw-bold text-muted mb-0">STUDY ROOM MEMBERS</h6>
        <button className="btn btn-lda btn-sm" onClick={openAdd}>
          <i className="bi bi-person-plus me-1" /> Add Member
        </button>
      </div>

      <div className="card mb-3">
        <div className="card-body">
          <div className="row g-2 align-items-end">
            <div className="col-md-6">
              <label className="form-label">Search member</label>
              <input
                className="form-control"
                placeholder="Name, Student ID or mobile"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && load()}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label">Status</label>
              <select className="form-select" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">All</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="col-md-3">
              <button className="btn btn-lda w-100" onClick={load}>
                <i className="bi bi-search me-1" /> Search
              </button>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="table-container">
          <table className="table mb-0">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Name</th>
                <th>Seat</th>
                <th>Period</th>
                <th>Monthly Fees</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.length === 0 && <EmptyRow colSpan={7} text="No study room members yet." />}
              {members.map((row) => (
                <tr key={row.id}>
                  <td className="fw-semibold text-lda">{row.student_code}</td>
                  <td>{row.full_name}</td>
                  <td>{row.seat_no || '-'}</td>
                  <td className="text-nowrap">
                    {row.start_date} {row.end_date ? `to ${row.end_date}` : ''}
                  </td>
                  <td>Rs. {Number(row.monthly_fees).toLocaleString('en-IN')}</td>
                  <td><StatusBadge active={row.is_active === 1} /></td>
                  <td className="text-end text-nowrap">
                    <button className="btn btn-sm btn-outline-secondary me-1" onClick={() => openHistory(row)} title="Attendance history">
                      <i className="bi bi-clock-history" />
                    </button>
                    <button className="btn btn-sm btn-outline-primary me-1" onClick={() => openEdit(row)}>
                      <i className="bi bi-pencil" />
                    </button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => removeMember(row)}>
                      <i className="bi bi-person-dash" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / edit member modal */}
      {showMember && (
        <div className="modal d-block" tabIndex={-1} style={{ background: 'rgba(0,0,0,0.4)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <form onSubmit={saveMember}>
                <div className="modal-header">
                  <h5 className="modal-title">{editId ? 'Edit Membership' : 'Add Study Room Member'}</h5>
                  <button type="button" className="btn-close" onClick={() => setShowMember(false)} />
                </div>
                <div className="modal-body">
                  {!editId && (
                    <div className="mb-3">
                      <label className="form-label">Student *</label>
                      <select
                        className="form-select"
                        required
                        value={form.student_id}
                        onChange={(e) => setForm({ ...form, student_id: e.target.value })}
                      >
                        <option value="">Select student</option>
                        {students.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.student_code} - {s.full_name} ({s.category})
                          </option>
                        ))}
                      </select>
                      <div className="form-text">
                        Academy students can also use the study room. Register new students in the Students module first.
                      </div>
                    </div>
                  )}
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">Seat Number</label>
                      <input
                        className="form-control"
                        value={form.seat_no}
                        onChange={(e) => setForm({ ...form, seat_no: e.target.value })}
                        placeholder="e.g. S12"
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Monthly Fees *</label>
                      <input
                        type="number"
                        className="form-control"
                        required
                        min="0"
                        step="0.01"
                        value={form.monthly_fees}
                        onChange={(e) => setForm({ ...form, monthly_fees: Number(e.target.value) })}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Start Date *</label>
                      <input
                        type="date"
                        className="form-control"
                        required
                        value={form.start_date}
                        onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">End Date</label>
                      <input
                        type="date"
                        className="form-control"
                        value={form.end_date}
                        onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowMember(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-lda" disabled={saving}>
                    {saving ? 'Saving...' : editId ? 'Update' : 'Add Member'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Member history modal */}
      {historyMember && (
        <div className="modal d-block" tabIndex={-1} style={{ background: 'rgba(0,0,0,0.4)' }}>
          <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Study Room History - {historyMember.full_name}</h5>
                <button type="button" className="btn-close" onClick={() => setHistoryMember(null)} />
              </div>
              <div className="modal-body">
                <div className="table-container" style={{ boxShadow: 'none' }}>
                  <table className="table table-sm mb-0">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Entry</th>
                        <th>Exit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.length === 0 && <EmptyRow colSpan={3} text="No visits recorded." />}
                      {history.map((h, i) => (
                        <tr key={i}>
                          <td>{h.entry_date}</td>
                          <td>{h.entry_time?.slice(0, 5)}</td>
                          <td>{h.exit_time ? h.exit_time.slice(0, 5) : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-outline-secondary" onClick={() => setHistoryMember(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
