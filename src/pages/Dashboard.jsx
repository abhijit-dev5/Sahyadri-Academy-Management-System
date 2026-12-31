import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { Alert, Spinner, EmptyRow } from '@/components/ui';
import { ApiError } from '@/components/Layout';

function StatCard({ icon, bg, value, label }) {
  return (
    <div className="col-6 col-md-4 col-xl-3">
      <div className="card stat-card">
        <div className="card-body d-flex align-items-center gap-3">
          <div className="icon-circle" style={{ background: bg, color: '#0d4fa2' }}>
            <i className={`bi ${icon}`} />
          </div>
          <div>
            <div className="stat-value">{value}</div>
            <div className="stat-label">{label}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

const money = (n) =>
  'Rs. ' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/stats')
      .then((res) => {
        if (res.data?.success) setStats(res.data.data);
        else setError(res.data?.message || 'Could not load dashboard.');
      })
      .catch((err) => setError(err?.response?.data?.message || 'Could not load dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Loading dashboard..." />;
  if (error) return <ApiError error={{ response: { data: { message: error } } }} />;
  if (!stats) return null;

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <>
      <Alert type="info" message={`Welcome back! Today is ${today}.`} />

      <div className="row g-3 mb-4">
        <StatCard icon="bi-people-fill" bg="#e8f0fb" value={stats.total_students} label="Total Registered Students" />
        <StatCard icon="bi-shield-fill" bg="#e3f6e8" value={stats.army} label="Army Students" />
        <StatCard icon="bi-shield-fill-check" bg="#fdeede" value={stats.police} label="Police Students" />
        <StatCard icon="bi-book-fill" bg="#e9e6fb" value={stats.study_room} label="Study Room Students" />
        <StatCard icon="bi-clipboard-check" bg="#e8f0fb" value={stats.academy_today} label="Today's Academy Attendance" />
        <StatCard icon="bi-door-open" bg="#e3f6e8" value={stats.study_today} label="Today's Study Room Attendance" />
        <StatCard icon="bi-cash-coin" bg="#fdeede" value={money(stats.collected)} label="Total Fees Collected" />
        <StatCard icon="bi-hourglass-split" bg="#fbe3e4" value={money(stats.total_pending)} label="Pending Fees" />
      </div>

      <div className="row g-3">
        <div className="col-lg-7">
          <div className="card h-100">
            <div className="card-header d-flex align-items-center gap-2">
              <i className="bi bi-calendar-event text-lda" /> Today's Scheduled Lectures
            </div>
            <div className="table-container" style={{ borderRadius: 0 }}>
              <table className="table mb-0">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Batch</th>
                    <th>Topic</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.today_lectures.length === 0 && (
                    <EmptyRow colSpan={3} text="No lectures scheduled for today." />
                  )}
                  {stats.today_lectures.map((l) => (
                    <tr key={l.id}>
                      <td className="text-nowrap fw-semibold">
                        {l.start_time.slice(0, 5)} - {l.end_time.slice(0, 5)}
                      </td>
                      <td>{l.batch_name}</td>
                      <td>{l.topic}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card h-100">
            <div className="card-header d-flex align-items-center gap-2">
              <i className="bi bi-megaphone text-lda" /> Latest Notices
            </div>
            <div className="card-body p-0">
              {stats.latest_notices.length === 0 && (
                <p className="text-muted text-center py-4 mb-0">No notices published yet.</p>
              )}
              {stats.latest_notices.map((n) => (
                <div key={n.id} className="px-3 py-2 border-bottom">
                  <div className="d-flex justify-content-between align-items-center">
                    <strong style={{ fontSize: '0.9rem' }}>{n.title}</strong>
                    <span className="badge badge-lda bg-lda-light text-lda">{n.category}</span>
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.82rem' }}>
                    {n.description}
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                    <i className="bi bi-clock me-1" />
                    {new Date(n.published_at).toLocaleDateString('en-IN')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
