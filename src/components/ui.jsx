// Small shared UI helpers: alerts, spinners, page title, confirm dialog.

export function Alert({ type = 'success', message, onClose }) {
  if (!message) return null;
  return (
    <div className={`alert alert-${type} alert-dismissible fade show`} role="alert">
      {message}
      {onClose && (
        <button type="button" className="btn-close" onClick={onClose} aria-label="Close" />
      )}
    </div>
  );
}

export function Spinner({ label = 'Loading...' }) {
  return (
    <div className="d-flex align-items-center justify-content-center py-5 text-muted">
      <div className="spinner-border spinner-border-sm-lda me-2 text-lda" role="status" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyRow({ colSpan, text = 'No records found.' }) {
  return (
    <tr>
      <td colSpan={colSpan} className="text-center text-muted py-4">
        {text}
      </td>
    </tr>
  );
}

export function StatusBadge({ active }) {
  return (
    <span className={`badge badge-lda ${active ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'}`}>
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}

export function confirmDialog(message) {
  return window.confirm(message);
}
