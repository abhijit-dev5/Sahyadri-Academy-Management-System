import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { Alert, Spinner, EmptyRow } from '@/components/ui';
import { ApiError } from '@/components/Layout';

// Mark Present / Absent for a batch on a chosen date, plus full history search.
export default function Attendance() {
  const [batches, setBatches] = useState([]);
  const [batchId, setBatchId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState([]);
  const [statuses, setStatuses] = useState({});
  const [loading, setLoading] = useState(true);
  const [listLoading, setListLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');

  const [history, setHistory] = useState([]);
  const [historySearch, setHistorySearch] = useState('');
  const [historyFrom, setHistoryFrom] = useState('');
  const [historyTo, setHistoryTo] = useState('');
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    api
      .get('/batches?active=1')
      .then((res) => {
        if (res.data?.success) setBatches(res.data.data);
      })
      .catch((err) => setError(err))
      .finally(() => setLoading(false));
  }, []);

  const loadBatchAttendance = () => {
    if (!batchId || !date) return;
    setListLoading(true);
    api
      .get('/attendance/batch', { params: { batch_id: batchId, date } })
      .then((res) => {
        if (res.data?.success) {
          setStudents(res.data.data);
          const map = {};
          res.data.data.forEach((s) => {
            map[s.id] = s.status || '';
          });
          setStatuses(map);
        }
      })
      .catch((err) => setError(err))
      .finally(() => setListLoading(false));
  };

  const loadHistory = () => {
    setHistoryLoading(true);
    const params = {};
    if (historySearch.trim()) params.search = historySearch.trim();
    if (historyFrom) params.from = historyFrom;
    if (historyTo) params.to = historyTo;
    api
      .get('/attendance/history', { params })
      .then((res) => {
        if (res.data?.success) setHistory(res.data.data);
      })
      .catch((err) => setError(err))
      .finally(() => setHistoryLoading(false));
  };

  useEffect(loadHistory, []);

  const setStatus = (id, status) => setStatuses((prev) => ({ ...prev, [id]: status }));

  const markAll = (status) => {
    const next = {};
    students.forEach((s) => {
      next[s.id] = status;
    });
    setStatuses(next);
  };

  const save = async () => {
    if (!batchId) return;
    const records = students.map((s) => ({ student_id: s.id, status: statuses[s.id] }));
    if (records.some((r) => !r.status)) {
      setError({ response: { data: { message: 'Please mark every student as Present or Absent before saving.' } } });
      return;
    }
    setSaving(true);
    try {
      const res = await api.post('/attendance/save', { batch_id: Number(batchId), attendance_date: date, records });
      if (res.data?.success) {
        setMessage(res.data.message);
        loadBatchAttendance();
        loadHistory();
      }
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <>
      {message && <Alert type="success" message={message} onClose={() => setMessage('')} />}
      <ApiError error={error} />

      <div className="card mb-4">
        <div className="card-header">Mark Daily Attendance</div>
        <div className="card-body">
          <div className="row g-2 align-items-end">
            <div className="col-md-4">
              <label className="form-label">Batch</label>
              <select
                className="form-select"
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
              >
                <option value="">Select batch</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.course_name})
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label">Date</label>
              <input
                type="date"
                className="form-control"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                }}
              />
            </div>
            <div className="col-md-5">
              <button className="btn btn-lda w-100" onClick={loadBatchAttendance} disabled={!batchId || !date}>
                <i className="bi bi-people me-1" /> Load Students
              </button>
            </div>
          </div>

          {listLoading ? (
            <Spinner label="Loading students..." />
          ) : (
            students.length > 0 && (
              <>
                <div className="d-flex gap-2 mt-3 mb-2">
                  <button className="btn btn-sm btn-outline-success" onClick={() => markAll('Present')}>
                    <i className="bi bi-check-all me-1" /> Mark All Present
                  </button>
                  <button className="btn btn-sm btn-outline-secondary" onClick={() => markAll('Absent')}>
                    Mark All Absent
                  </button>
                </div>
                <div className="table-container" style={{ boxShadow: 'none' }}>
                  <table className="table table-sm mb-0">
                    <thead>
                      <tr>
                        <th>Student ID</th>
                        <th>Name</th>
                        <th>Status (saved)</th>
                        <th className="text-center">Present</th>
                        <th className="text-center">Absent</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((s) => (
                        <tr key={s.id}>
                          <td className="fw-semibold text-lda">{s.student_code}</td>
                          <td>{s.full_name}</td>
                          <td>
                            {s.status ? (
                              <span className={`badge badge-lda ${s.status === 'Present' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'}`}>
                                {s.status}
                              </span>
                            ) : (
                              <span className="text-muted small">not marked</span>
                            )}
                          </td>
                          <td className="text-center">
                            <div className="form-check d-inline-block">
                              <input
                                className="form-check-input"
                                type="radio"
                                name={`status-${s.id}`}
                                checked={statuses[s.id] === 'Present'}
                                onChange={() => setStatus(s.id, 'Present')}
                              />
                            </div>
                          </td>
                          <td className="text-center">
                            <div className="form-check d-inline-block">
                              <input
                                className="form-check-input"
                                type="radio"
                                name={`status-${s.id}`}
                                checked={statuses[s.id] === 'Absent'}
                                onChange={() => setStatus(s.id, 'Absent')}
                              />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button className="btn btn-lda mt-3" onClick={save} disabled={saving}>
                  {saving ? 'Saving...' : (
                    <>
                      <i className="bi bi-save me-1" /> Save Attendance
                    </>
                  )}
                </button>
              </>
            )
          )}
        </div>
      </div>

      <h6 className="fw-bold text-muted mb-2">ATTENDANCE HISTORY</h6>
      <div className="card mb-3">
        <div className="card-body">
          <div className="row g-2 align-items-end">
            <div className="col-md-4">
              <label className="form-label">Search student</label>
              <input
                className="form-control"
                placeholder="Name, ID or mobile"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label">From</label>
              <input type="date" className="form-control" value={historyFrom} onChange={(e) => setHistoryFrom(e.target.value)} />
            </div>
            <div className="col-md-3">
              <label className="form-label">To</label>
              <input type="date" className="form-control" value={historyTo} onChange={(e) => setHistoryTo(e.target.value)} />
            </div>
            <div className="col-md-2">
              <button className="btn btn-lda w-100" onClick={loadHistory}>
                <i className="bi bi-search me-1" /> Search
              </button>
            </div>
          </div>
        </div>
      </div>

      {historyLoading ? (
        <Spinner />
      ) : (
        <div className="table-container">
          <table className="table mb-0">
            <thead>
              <tr>
                <th>Date</th>
                <th>Student ID</th>
                <th>Name</th>
                <th>Batch</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 && <EmptyRow colSpan={5} text="No attendance records found." />}
              {history.map((r) => (
                <tr key={r.id}>
                  <td>{r.attendance_date}</td>
                  <td className="fw-semibold text-lda">{r.student_code}</td>
                  <td>{r.full_name}</td>
                  <td>{r.batch_name}</td>
                  <td>
                    <span className={`badge badge-lda ${r.status === 'Present' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'}`}>
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
