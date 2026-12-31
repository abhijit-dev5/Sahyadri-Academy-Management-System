import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Alert } from '@/components/ui';

const MENU = [
  { path: '/', label: 'Dashboard', icon: 'bi-speedometer2' },
  { path: '/students', label: 'Students', icon: 'bi-people' },
  { path: '/courses', label: 'Courses', icon: 'bi-journal-bookmark' },
  { path: '/batches', label: 'Batches & Lectures', icon: 'bi-grid-3x3-gap' },
  { path: '/attendance', label: 'Academy Attendance', icon: 'bi-clipboard-check' },
  { path: '/study-room', label: 'Study Room', icon: 'bi-book' },
  { path: '/fees', label: 'Fees', icon: 'bi-cash-coin' },
  { path: '/notices', label: 'Notice Board', icon: 'bi-megaphone' },
];

export default function Layout({ currentPage, onNavigate, children }) {
  const { admin, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const go = (path) => {
    onNavigate(path);
    setSidebarOpen(false);
  };

  const current = MENU.find((m) => m.path === currentPage);
  const title = current ? current.label : 'Dashboard';

  return (
    <>
      <div
        className={`lda-sidebar ${sidebarOpen ? '' : ''}`}
        style={sidebarOpen ? { transform: 'translateX(0)' } : undefined}
      >
        <div className="brand">
          <i className="bi bi-shield-fill-check" />
          <div>
            <div className="title">Library &amp; Defence Academy</div>
            <div className="subtitle">Management System</div>
          </div>
        </div>
        <nav>
          {MENU.map((m) => (
            <a
              key={m.path}
              href={`#${m.path}`}
              className={currentPage === m.path ? 'active' : ''}
              onClick={(e) => {
                e.preventDefault();
                go(m.path);
              }}
            >
              <i className={`bi ${m.icon}`} />
              {m.label}
            </a>
          ))}
        </nav>
        <div className="sidebar-footer">
          <i className="bi bi-person-circle me-1" /> {admin?.full_name || 'Admin'}
        </div>
      </div>

      {sidebarOpen && (
        <div
          className="lda-sidebar-backdrop d-lg-none"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="lda-content">
        <header className="lda-topbar">
          <div className="d-flex align-items-center gap-2">
            <button
              className="lda-sidebar-toggle d-lg-none"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              <i className="bi bi-list" />
            </button>
            <h1 className="page-title">{title}</h1>
          </div>
          <button className="btn btn-outline-lda btn-sm d-flex align-items-center gap-2" onClick={logout}>
            <i className="bi bi-box-arrow-right" />
            <span className="d-none d-sm-inline">Logout</span>
          </button>
        </header>
        <main className="inner">{children}</main>
      </div>
    </>
  );
}

export function ApiError({ error }) {
  const message =
    // error?.response?.data?.message || 'Could not reach the server. Is the backend running?';
    error?.response?.data?.message ;
  return <Alert type="danger" message={message} />;
}
