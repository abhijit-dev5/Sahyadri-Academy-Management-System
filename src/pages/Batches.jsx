import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { Alert, Spinner, EmptyRow, StatusBadge, confirmDialog } from '@/components/ui';
import { ApiError } from '@/components/Layout';

const emptyBatch = { name: '', course_id: '', start_date: '', end_date: '', is_active: true };

export default function Batches() {
  const [batches, setBatches] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(emptyBatch);
  const [saving, setSaving] = useState(false);

  // Enroll state
  const [enrollBatch, setEnrollBatch] = useState(null);
  const [batchStudents, setBatchStudents] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [enrollForm, setEnrollForm] = useState({ student_id: '', total_fees: '' });

  // Lecture state
  const [showLecture, setShowLecture] = useState(false);
  const [lectures, setLectures] = useState([]);
  const [lectureForm, setLectureForm] = useState({
    batch_id: '',
    topic: '',
    lecture_date: new Date().toISOString().slice(0, 10),
    start_time: '',
    end_time: '',
  });

  const load = () => {
    setLoading(true);
    Promise.all([api.get('/batches'), api.get('/courses'), api.get('/students'), api.get('/lectures')])
      .then(([b, c, s, l]) => {
        if (b.data?.success) setBatches(b.data.data);
        if (c.data?.success) setCourses(c.data.data);
        if (s.data?.success) setAllStudents(s.data.data);
        if (l.data?.success) setLectures(l.data.data);
      })
      .catch((err) => setError(err))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const openAdd = () => {
    setEditId(null);
    setForm(emptyBatch);
    setShowModal(true);
  };

  const openEdit = (row) => {
    setEditId(row.id);
    setForm({
      name: row.name,
      course_id: String(row.course_id),
      start_date: row.start_date,
      end_date: row.end_date,
      is_active: row.is_active === 1,
    });
    setShowModal(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = { ...form, course_id: Number(form.course_id) };
      const res = editId ? await api.put(`/batches/${editId}`, body) : await api.post('/batches', body);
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
    if (!confirmDialog(`Delete the batch "${row.name}"? This cannot be undone.`)) return;
    try {
      const res = await api.delete(`/batches/${row.id}`);
      if (res.data?.success) {
        setMessage(res.data.message);
        load();
      }
    } catch (err) {
      setError(err);
    }
  };

  const openEnroll = async (batch) => {
    setEnrollBatch(batch);
    setEnrollForm({ student_id: '', total_fees: batch.course_fees || '' });
    try {
      const res = await api.get(`/batches/${batch.id}/students`);
      if (res.data?.success) setBatchStudents(res.data.data);
    } catch (err) {
      setError(err);
    }
  };

  const enroll = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/batches/enroll', {
        student_id: Number(enrollForm.student_id),
        batch_id: enrollBatch.id,
        total_fees: Number(enrollForm.total_fees),
      });
      if (res.data?.success) {
        setMessage(res.data.message);
        setEnrollForm({ student_id: '', total_fees: enrollForm.total_fees });
        const fresh = await api.get(`/batches/${enrollBatch.id}/students`);
        if (fresh.data?.success) setBatchStudents(fresh.data.data);
        load();
      }
    } catch (err) {
      setError(err);
    }
  };

  const removeEnrollment = async (enrollmentStudent) => {
    if (!confirmDialog(`Remove ${enrollmentStudent.full_name} from this batch?`)) return;
    try {
      const del = await api.delete(`/batches/enroll/${enrollmentStudent.enrollment_id}`);
      if (del.data?.success) {
        setMessage(del.data.message);
        const fresh = await api.get(`/batches/${enrollBatch.id}/students`);
        if (fresh.data?.success) setBatchStudents(fresh.data.data);
        load();
      }
    } catch (err) {
      setError(err);
    }
  };

  const saveLecture = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/lectures', {
        ...lectureForm,
        batch_id: Number(lectureForm.batch_id),
      });
      if (res.data?.success) {
        setMessage(res.data.message);
        setShowLecture(false);
        setLectureForm({ ...lectureForm, topic: '', start_time: '', end_time: '' });
        load();
      }
    } catch (err) {
      setError(err);
    }
  };

  const removeLecture = async (lec) => {
    if (!confirmDialog(`Delete the lecture "${lec.topic}"?`)) return;
    try {
      const res = await api.delete(`/lectures/${lec.id}`);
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

      <div className="d-flex justify-content-between align-items-center mb-2">
        <h6 className="fw-bold text-muted mb-0">BATCHES</h6>
        <div className="d-flex gap-2">
          <button className="btn btn-outline-lda btn-sm" onClick={() => setShowLecture(true)}>
            <i className="bi bi-calendar-plus me-1" /> Schedule Lecture
          </button>
          <button className="btn btn-lda btn-sm" onClick={openAdd}>
            <i className="bi bi-plus-circle me-1" /> Add Batch
          </button>
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="table-container mb-4">
          <table className="table mb-0">
            <thead>
              <tr>
                <th>Batch</th>
                <th>Course</th>
                <th>Duration</th>
                <th>Students</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {batches.length === 0 && <EmptyRow colSpan={6} text="No batches yet. Add one to get started." />}
              {batches.map((row) => (
                <tr key={row.id}>
                  <td className="fw-semibold">{row.name}</td>
                  <td>{row.course_name}</td>
                  <td className="text-nowrap">
                    {row.start_date} to {row.end_date}
                  </td>
                  <td>
                    <button className="btn btn-sm btn-outline-secondary" onClick={() => openEnroll(row)}>
                      <i className="bi bi-people me-1" />
                      {row.student_count}
                    </button>
                  </td>
                  <td><StatusBadge active={row.is_active === 1} /></td>
                  <td className="text-end text-nowrap">
                    <button className="btn btn-sm btn-outline-primary me-1" onClick={() => openEdit(row)}>
                      <i className="bi bi-pencil" />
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

      <h6 className="fw-bold text-muted mb-2">SCHEDULED LECTURES</h6>
      <div className="table-container">
        <table className="table mb-0">
          <thead>
            <tr>
              <th>Date</th>
              <th>Time</th>
              <th>Batch</th>
              <th>Topic</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {lectures.length === 0 && <EmptyRow colSpan={5} text="No lectures scheduled yet." />}
            {lectures.map((lec) => (
              <tr key={lec.id}>
                <td className="text-nowrap">{lec.lecture_date}</td>
                <td className="text-nowrap">
                  {lec.start_time.slice(0, 5)} - {lec.end_time.slice(0, 5)}
                </td>
                <td>{lec.batch_name}</td>
                <td>{lec.topic}</td>
                <td className="text-end">
                  <button className="btn btn-sm btn-outline-danger" onClick={() => removeLecture(lec)}>
                    <i className="bi bi-trash" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add / Edit batch modal */}
      {showModal && (
        <div className="modal d-block" tabIndex={-1} style={{ background: 'rgba(0,0,0,0.4)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <form onSubmit={save}>
                <div className="modal-header">
                  <h5 className="modal-title">{editId ? 'Edit Batch' : 'Add Batch'}</h5>
                  <button type="button" className="btn-close" onClick={() => setShowModal(false)} />
                </div>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Batch Name *</label>
                    <input
                      className="form-control"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="e.g. Morning Batch A"
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Course *</label>
                    <select
                      className="form-select"
                      required
                      value={form.course_id}
                      onChange={(e) => setForm({ ...form, course_id: e.target.value })}
                    >
                      <option value="">Select a course</option>
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="row g-3">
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
                      <label className="form-label">End Date *</label>
                      <input
                        type="date"
                        className="form-control"
                        required
                        value={form.end_date}
                        onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                      />
                    </div>
                    <div className="col-12">
                      <div className="form-check form-switch">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          id="batchActive"
                          checked={form.is_active}
                          onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                        />
                        <label className="form-check-label" htmlFor="batchActive">Active</label>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-lda" disabled={saving}>
                    {saving ? 'Saving...' : editId ? 'Update Batch' : 'Add Batch'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Enroll students modal */}
      {enrollBatch && (
        <div className="modal d-block" tabIndex={-1} style={{ background: 'rgba(0,0,0,0.4)' }}>
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Students in "{enrollBatch.name}"</h5>
                <button type="button" className="btn-close" onClick={() => setEnrollBatch(null)} />
              </div>
              <div className="modal-body">
                <form onSubmit={enroll} className="row g-2 align-items-end mb-3">
                  <div className="col-md-5">
                    <label className="form-label">Student</label>
                    <select
                      className="form-select"
                      required
                      value={enrollForm.student_id}
                      onChange={(e) => setEnrollForm({ ...enrollForm, student_id: e.target.value })}
                    >
                      <option value="">Select student</option>
                      {allStudents.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.student_code} - {s.full_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-3">
                    <label className="form-label">Total Fees</label>
                    <input
                      type="number"
                      className="form-control"
                      required
                      min="0"
                      step="0.01"
                      value={enrollForm.total_fees}
                      onChange={(e) => setEnrollForm({ ...enrollForm, total_fees: e.target.value })}
                    />
                  </div>
                  <div className="col-md-4">
                    <button type="submit" className="btn btn-lda w-100">
                      <i className="bi bi-person-plus me-1" /> Enroll Student
                    </button>
                  </div>
                </form>
                <div className="table-container" style={{ boxShadow: 'none' }}>
                  <table className="table table-sm mb-0">
                    <thead>
                      <tr>
                        <th>Student ID</th>
                        <th>Name</th>
                        <th>Total Fees</th>
                        <th className="text-end">Remove</th>
                      </tr>
                    </thead>
                    <tbody>
                      {batchStudents.length === 0 && <EmptyRow colSpan={4} text="No students enrolled yet." />}
                      {batchStudents.map((s) => (
                        <tr key={s.id}>
                          <td>{s.student_code}</td>
                          <td>{s.full_name}</td>
                          <td>Rs. {Number(s.total_fees).toLocaleString('en-IN')}</td>
                          <td className="text-end">
                            <button className="btn btn-sm btn-outline-danger" onClick={() => removeEnrollment(s)}>
                              <i className="bi bi-x-circle" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Schedule lecture modal */}
      {showLecture && (
        <div className="modal d-block" tabIndex={-1} style={{ background: 'rgba(0,0,0,0.4)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <form onSubmit={saveLecture}>
                <div className="modal-header">
                  <h5 className="modal-title">Schedule Lecture</h5>
                  <button type="button" className="btn-close" onClick={() => setShowLecture(false)} />
                </div>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Batch *</label>
                    <select
                      className="form-select"
                      required
                      value={lectureForm.batch_id}
                      onChange={(e) => setLectureForm({ ...lectureForm, batch_id: e.target.value })}
                    >
                      <option value="">Select batch</option>
                      {batches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.course_name})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Lecture Topic *</label>
                    <input
                      className="form-control"
                      required
                      value={lectureForm.topic}
                      onChange={(e) => setLectureForm({ ...lectureForm, topic: e.target.value })}
                      placeholder="e.g. Physical endurance training"
                    />
                  </div>
                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label">Date *</label>
                      <input
                        type="date"
                        className="form-control"
                        required
                        value={lectureForm.lecture_date}
                        onChange={(e) => setLectureForm({ ...lectureForm, lecture_date: e.target.value })}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Start Time *</label>
                      <input
                        type="time"
                        className="form-control"
                        required
                        value={lectureForm.start_time}
                        onChange={(e) => setLectureForm({ ...lectureForm, start_time: e.target.value })}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">End Time *</label>
                      <input
                        type="time"
                        className="form-control"
                        required
                        value={lectureForm.end_time}
                        onChange={(e) => setLectureForm({ ...lectureForm, end_time: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowLecture(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-lda">Schedule</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
