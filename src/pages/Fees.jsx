import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { Alert, Spinner, EmptyRow, confirmDialog } from '@/components/ui';
import { ApiError } from '@/components/Layout';

const money = (n) =>
  'Rs. ' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const METHODS = ['Cash', 'UPI', 'Bank Transfer', 'Other'];

// Fees module: totals per student, record payments (installments),
// payment history, printable receipt.
export default function Fees() {
  const [records, setRecords] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [paymentSearch, setPaymentSearch] = useState('');

  const [payRecord, setPayRecord] = useState(null);
  const [payForm, setPayForm] = useState({ amount: '', payment_method: 'Cash', payment_date: new Date().toISOString().slice(0, 10), remarks: '' });
  const [saving, setSaving] = useState(false);

  const [editFee, setEditFee] = useState(null);
  const [editTotal, setEditTotal] = useState('');

  const [receipt, setReceipt] = useState(null);

  const load = () => {
    setLoading(true);
    const params = search.trim() ? { search: search.trim() } : {};
    const pParams = paymentSearch.trim() ? { search: paymentSearch.trim() } : {};
    Promise.all([api.get('/fees', { params }), api.get('/fees/payments', { params: pParams })])
      .then(([f, p]) => {
        if (f.data?.success) setRecords(f.data.data);
        if (p.data?.success) setPayments(p.data.data);
      })
      .catch((err) => setError(err))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const openPay = (rec) => {
    setPayRecord(rec);
    setPayForm({ amount: '', payment_method: 'Cash', payment_date: new Date().toISOString().slice(0, 10), remarks: '' });
  };

  const savePayment = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post('/fees/payment', {
        fee_id: payRecord.id,
        amount: Number(payForm.amount),
        payment_method: payForm.payment_method,
        payment_date: payForm.payment_date,
        remarks: payForm.remarks,
      });
      if (res.data?.success) {
        setMessage(res.data.message);
        setPayRecord(null);
        load();
      }
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  const saveTotal = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put(`/fees/${editFee.id}`, { total_fees: Number(editTotal) });
      if (res.data?.success) {
        setMessage('Total fees updated');
        setEditFee(null);
        load();
      }
    } catch (err) {
      setError(err);
    }
  };

  const openReceipt = async (paymentId) => {
    try {
      const res = await api.get(`/fees/receipt/${paymentId}`);
      if (res.data?.success) setReceipt(res.data.data);
    } catch (err) {
      setError(err);
    }
  };

  return (
    <>
      {message && <Alert type="success" message={message} onClose={() => setMessage('')} />}
      <ApiError error={error} />

      <h6 className="fw-bold text-muted mb-2">FEE RECORDS</h6>
      <div className="card mb-3">
        <div className="card-body">
          <div className="row g-2 align-items-end">
            <div className="col-md-8">
              <label className="form-label">Search student</label>
              <input
                className="form-control"
                placeholder="Name, Student ID or mobile"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && load()}
              />
            </div>
            <div className="col-md-4">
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
        <div className="table-container mb-4">
          <table className="table mb-0">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Name</th>
                <th>Description</th>
                <th>Total Fees</th>
                <th>Paid</th>
                <th>Pending</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {records.length === 0 && (
                <EmptyRow colSpan={7} text="No fee records yet. Enroll students in a batch to create them." />
              )}
              {records.map((r) => {
                const pending = Number(r.total_fees) - Number(r.paid_fees);
                return (
                  <tr key={r.id}>
                    <td className="fw-semibold text-lda">{r.student_code}</td>
                    <td>{r.full_name}</td>
                    <td>{r.description}</td>
                    <td>{money(r.total_fees)}</td>
                    <td className="text-success fw-semibold">{money(r.paid_fees)}</td>
                    <td className={pending > 0 ? 'text-danger fw-semibold' : 'text-success fw-semibold'}>
                      {money(pending)}
                    </td>
                    <td className="text-end text-nowrap">
                      <button
                        className="btn btn-sm btn-lda me-1"
                        onClick={() => openPay(r)}
                        disabled={pending <= 0}
                        title="Record payment"
                      >
                        <i className="bi bi-cash-coin" /> Pay
                      </button>
                      <button
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => {
                          setEditFee(r);
                          setEditTotal(r.total_fees);
                        }}
                      >
                        <i className="bi bi-pencil" /> Edit Total
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <h6 className="fw-bold text-muted mb-2">PAYMENT HISTORY</h6>
      <div className="card mb-3">
        <div className="card-body">
          <div className="row g-2 align-items-end">
            <div className="col-md-8">
              <label className="form-label">Search payments</label>
              <input
                className="form-control"
                placeholder="Name, Student ID or receipt number"
                value={paymentSearch}
                onChange={(e) => setPaymentSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && load()}
              />
            </div>
            <div className="col-md-4">
              <button className="btn btn-lda w-100" onClick={load}>
                <i className="bi bi-search me-1" /> Search
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="table-container">
        <table className="table mb-0">
          <thead>
            <tr>
              <th>Receipt No</th>
              <th>Date</th>
              <th>Student</th>
              <th>Amount</th>
              <th>Method</th>
              <th className="text-end">Receipt</th>
            </tr>
          </thead>
          <tbody>
            {payments.length === 0 && <EmptyRow colSpan={6} text="No payments recorded yet." />}
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="fw-semibold text-lda">{p.receipt_no}</td>
                <td>{p.payment_date}</td>
                <td>
                  {p.full_name} <span className="text-muted small">({p.student_code})</span>
                </td>
                <td className="fw-semibold">{money(p.amount)}</td>
                <td>{p.payment_method}</td>
                <td className="text-end">
                  <button className="btn btn-sm btn-outline-secondary" onClick={() => openReceipt(p.id)}>
                    <i className="bi bi-printer me-1" /> View / Print
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Record payment modal */}
      {payRecord && (
        <div className="modal d-block" tabIndex={-1} style={{ background: 'rgba(0,0,0,0.4)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <form onSubmit={savePayment}>
                <div className="modal-header">
                  <h5 className="modal-title">Record Payment - {payRecord.full_name}</h5>
                  <button type="button" className="btn-close" onClick={() => setPayRecord(null)} />
                </div>
                <div className="modal-body">
                  <div className="alert alert-info py-2 small">
                    Total: <strong>{money(payRecord.total_fees)}</strong> &nbsp;|&nbsp; Paid:{' '}
                    <strong>{money(payRecord.paid_fees)}</strong> &nbsp;|&nbsp; Pending:{' '}
                    <strong>{money(Number(payRecord.total_fees) - Number(payRecord.paid_fees))}</strong>
                  </div>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">Amount (Rs.) *</label>
                      <input
                        type="number"
                        className="form-control"
                        required
                        min="0.01"
                        step="0.01"
                        max={Number(payRecord.total_fees) - Number(payRecord.paid_fees)}
                        value={payForm.amount}
                        onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                      />
                      <div className="form-text">Partial payments (installments) are allowed.</div>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Payment Method *</label>
                      <select
                        className="form-select"
                        required
                        value={payForm.payment_method}
                        onChange={(e) => setPayForm({ ...payForm, payment_method: e.target.value })}
                      >
                        {METHODS.map((m) => (
                          <option key={m}>{m}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Payment Date *</label>
                      <input
                        type="date"
                        className="form-control"
                        required
                        value={payForm.payment_date}
                        onChange={(e) => setPayForm({ ...payForm, payment_date: e.target.value })}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Remarks</label>
                      <input
                        className="form-control"
                        value={payForm.remarks}
                        onChange={(e) => setPayForm({ ...payForm, remarks: e.target.value })}
                        placeholder="e.g. 1st installment"
                      />
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setPayRecord(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-lda" disabled={saving}>
                    {saving ? 'Saving...' : 'Record Payment'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit total fees modal */}
      {editFee && (
        <div className="modal d-block" tabIndex={-1} style={{ background: 'rgba(0,0,0,0.4)' }}>
          <div className="modal-dialog modal-dialog-centered modal-sm">
            <div className="modal-content">
              <form onSubmit={saveTotal}>
                <div className="modal-header">
                  <h5 className="modal-title">Edit Total Fees</h5>
                  <button type="button" className="btn-close" onClick={() => setEditFee(null)} />
                </div>
                <div className="modal-body">
                  <p className="small text-muted mb-2">
                    {editFee.full_name} ({editFee.student_code}) - already paid {money(editFee.paid_fees)}
                  </p>
                  <label className="form-label">New Total Fees *</label>
                  <input
                    type="number"
                    className="form-control"
                    required
                    min="0"
                    step="0.01"
                    value={editTotal}
                    onChange={(e) => setEditTotal(e.target.value)}
                  />
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setEditFee(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-lda">Save</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Receipt modal */}
      {receipt && (
        <div className="modal d-block" tabIndex={-1} style={{ background: 'rgba(0,0,0,0.4)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Payment Receipt</h5>
                <button type="button" className="btn-close" onClick={() => setReceipt(null)} />
              </div>
              <div className="modal-body">
                <div className="receipt-print border rounded p-4">
                  <div className="text-center mb-3">
                    <h5 className="fw-bold mb-0" style={{ color: '#083b7a' }}>
                      Library &amp; Defence Academy
                    </h5>
                    <small className="text-muted">Payment Receipt</small>
                  </div>
                  <table className="table table-sm">
                    <tbody>
                      <tr><th>Receipt No</th><td>{receipt.receipt_no}</td></tr>
                      <tr><th>Date</th><td>{receipt.payment_date}</td></tr>
                      <tr><th>Student</th><td>{receipt.full_name} ({receipt.student_code})</td></tr>
                      <tr><th>Description</th><td>{receipt.description}</td></tr>
                      <tr><th>Amount Paid</th><td className="fw-bold">{money(receipt.amount)}</td></tr>
                      <tr><th>Method</th><td>{receipt.payment_method}</td></tr>
                      <tr><th>Total Fees</th><td>{money(receipt.total_fees)}</td></tr>
                      <tr><th>Paid To Date</th><td>{money(receipt.paid_total)}</td></tr>
                      <tr><th>Balance Pending</th><td className="fw-bold">{money(receipt.pending_total)}</td></tr>
                      {receipt.remarks && <tr><th>Remarks</th><td>{receipt.remarks}</td></tr>}
                    </tbody>
                  </table>
                  <div className="text-end mt-4">
                    <div style={{ borderTop: '1px solid #333', display: 'inline-block', minWidth: 140, paddingTop: 4 }}>
                      <small>Authorised Signatory</small>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-outline-secondary" onClick={() => setReceipt(null)}>Close</button>
                <button className="btn btn-lda" onClick={() => window.print()}>
                  <i className="bi bi-printer me-1" /> Print
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
