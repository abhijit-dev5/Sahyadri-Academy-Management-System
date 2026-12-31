import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Alert } from '@/components/ui';

export default function Login() {
  const { login } = useAuth();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.username.trim() || !form.password) {
      setError('Please enter your username and password.');
      return;
    }
    setBusy(true);
    try {
      const res = await login(form.username.trim(), form.password);
      if (!res.success) setError(res.message || 'Login failed.');
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Could not reach the server. Make sure the backend is running (npm start in the backend folder).'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-wrap">
      <div className="card login-card">
        <div className="card-body p-4 p-md-5">
          <div className="text-center mb-4">
            <div className="login-icon mx-auto mb-3">
              <i className="bi bi-shield-fill-check" />
            </div>
            <h4 className="fw-bold mb-1" style={{ color: '#083b7a' }}>
              Library &amp; Defence Academy
            </h4>
            <p className="text-muted small mb-0">Management System - Admin Login</p>
          </div>

          <Alert type="danger" message={error} onClose={() => setError('')} />

          <form onSubmit={submit}>
            <div className="mb-3">
              <label className="form-label" htmlFor="username">Username</label>
              <div className="input-group">
                <span className="input-group-text"><i className="bi bi-person" /></span>
                <input
                  id="username"
                  type="text"
                  className="form-control"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  placeholder="Enter your username"
                  autoComplete="username"
                  autoFocus
                />
              </div>
            </div>
            <div className="mb-4">
              <label className="form-label" htmlFor="password">Password</label>
              <div className="input-group">
                <span className="input-group-text"><i className="bi bi-lock" /></span>
                <input
                  id="password"
                  type="password"
                  className="form-control"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                />
              </div>
            </div>
            <button type="submit" className="btn btn-lda w-100 py-2" disabled={busy}>
              {busy ? (
                <>
                  <span className="spinner-border spinner-border-sm-lda me-2" role="status" />
                  Signing in...
                </>
              ) : (
                <>
                  <i className="bi bi-box-arrow-in-right me-2" />
                  Sign In
                </>
              )}
            </button>
          </form>
        </div>
        <div className="card-footer text-center py-3 bg-lda-light">
          <small className="text-muted">
            First time? Run <strong>npm run create-admin</strong> in the backend folder to create
            your admin account.
          </small>
        </div>
      </div>
    </div>
  );
}
