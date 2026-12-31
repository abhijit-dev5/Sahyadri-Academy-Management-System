const db = require('../config/db');
const { trimStr, required, isNonNegativeNumber, isValidDate } = require('../config/validation');

const METHODS = ['Cash', 'UPI', 'Bank Transfer', 'Other'];

async function nextReceiptNo(conn) {
  const [rows] = await conn.query("SELECT receipt_no FROM payments WHERE receipt_no LIKE 'RCPT%' ORDER BY id DESC LIMIT 1 FOR UPDATE");
  let next = 1;
  if (rows.length > 0) {
    const num = parseInt(rows[0].receipt_no.replace('RCPT', ''), 10);
    if (Number.isFinite(num)) next = num + 1;
  }
  return `RCPT${String(next).padStart(5, '0')}`;
}

// Fee records with paid + pending computed from real payments.
exports.list = async (req, res) => {
  try {
    const search = trimStr(req.query.search || '');
    let sql = `SELECT f.id, f.student_id, f.description, f.total_fees,
                      s.student_code, s.full_name, s.mobile,
                      COALESCE(p.paid, 0) AS paid_fees
               FROM fees f
               JOIN students s ON s.id = f.student_id
               LEFT JOIN (SELECT fee_id, SUM(amount) AS paid FROM payments GROUP BY fee_id) p ON p.fee_id = f.id
               WHERE 1=1`;
    const params = [];
    if (search) {
      sql += ' AND (s.full_name LIKE ? OR s.student_code LIKE ? OR s.mobile LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    sql += ' ORDER BY f.id DESC';
    const [rows] = await db.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('fees.list:', err.message);
    res.status(500).json({ success: false, message: 'Could not load fee records.' });
  }
};

// Record a payment with server-side outstanding-balance validation.
exports.addPayment = async (req, res) => {
  try {
    const check = required(
      [
        { key: 'fee_id', label: 'Fee record' },
        { key: 'amount', label: 'Amount' },
        { key: 'payment_method', label: 'Payment method' },
        { key: 'payment_date', label: 'Payment date' },
      ],
      req.body
    );
    if (!check.ok) return res.status(400).json({ success: false, message: check.message });

    const fee_id = Number(req.body.fee_id);
    const amount = Number(req.body.amount);
    const payment_method = trimStr(req.body.payment_method);
    const payment_date = trimStr(req.body.payment_date);
    const remarks = trimStr(req.body.remarks || '') || null;

    if (!METHODS.includes(payment_method)) {
      return res.status(400).json({ success: false, message: 'Invalid payment method.' });
    }
    if (!isNonNegativeNumber(amount) || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Amount must be greater than zero.' });
    }
    if (!isValidDate(payment_date)) {
      return res.status(400).json({ success: false, message: 'Invalid payment date.' });
    }

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const [feeRows] = await conn.query(
        `SELECT f.id, f.total_fees, s.full_name,
                (SELECT COALESCE(SUM(amount),0) FROM payments p WHERE p.fee_id = f.id FOR UPDATE) AS paid
         FROM fees f JOIN students s ON s.id = f.student_id
         WHERE f.id = ? FOR UPDATE`,
        [fee_id]
      );
      if (feeRows.length === 0) {
        await conn.rollback();
        return res.status(404).json({ success: false, message: 'Fee record not found.' });
      }
      const fee = feeRows[0];
      const pending = Number(fee.total_fees) - Number(fee.paid);
      if (amount > pending + 0.001) {
        await conn.rollback();
        return res.status(400).json({
          success: false,
          message: `Payment of ${amount.toFixed(2)} exceeds the pending amount of ${pending.toFixed(2)}. Reduce the amount or increase the total fees first.`,
        });
      }
      const receipt_no = await nextReceiptNo(conn);
      const [result] = await conn.query(
        'INSERT INTO payments (fee_id, amount, payment_method, payment_date, receipt_no, remarks) VALUES (?,?,?,?,?,?)',
        [fee_id, amount, payment_method, payment_date, receipt_no, remarks]
      );
      await conn.commit();
      res.status(201).json({
        success: true,
        message: `Payment recorded. Receipt ${receipt_no}`,
        data: { payment_id: result.insertId, receipt_no },
      });
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('fees.addPayment:', err.message);
    res.status(500).json({ success: false, message: 'Could not record the payment.' });
  }
};

// Payment history (with optional search by student / receipt no).
exports.payments = async (req, res) => {
  try {
    const search = trimStr(req.query.search || '');
    let sql = `SELECT p.id, p.amount, p.payment_method, p.payment_date, p.receipt_no, p.remarks,
                      f.student_id, f.id AS fee_id, s.student_code, s.full_name
               FROM payments p
               JOIN fees f ON f.id = p.fee_id
               JOIN students s ON s.id = f.student_id
               WHERE 1=1`;
    const params = [];
    if (search) {
      sql += ' AND (s.full_name LIKE ? OR s.student_code LIKE ? OR p.receipt_no LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    sql += ' ORDER BY p.id DESC LIMIT 500';
    const [rows] = await db.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('fees.payments:', err.message);
    res.status(500).json({ success: false, message: 'Could not load payments.' });
  }
};

// One payment + student + fee totals for the printable receipt.
exports.receipt = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT p.id, p.amount, p.payment_method, p.payment_date, p.receipt_no, p.remarks,
              f.total_fees, f.description,
              s.student_code, s.full_name, s.mobile,
              (SELECT COALESCE(SUM(amount),0) FROM payments p2 WHERE p2.fee_id = f.id) AS paid_total
       FROM payments p
       JOIN fees f ON f.id = p.fee_id
       JOIN students s ON s.id = f.student_id
       WHERE p.id = ?`,
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Payment not found.' });
    const r = rows[0];
    r.pending_total = Number(r.total_fees) - Number(r.paid_total);
    res.json({ success: true, data: r });
  } catch (err) {
    console.error('fees.receipt:', err.message);
    res.status(500).json({ success: false, message: 'Could not load the receipt.' });
  }
};

// Update the total fees of a fee record.
exports.updateFee = async (req, res) => {
  try {
    const check = required([{ key: 'total_fees', label: 'Total fees' }], req.body);
    if (!check.ok) return res.status(400).json({ success: false, message: check.message });
    const total_fees = Number(req.body.total_fees);
    if (!isNonNegativeNumber(total_fees)) {
      return res.status(400).json({ success: false, message: 'Total fees must be a valid amount.' });
    }
    const [paidRows] = await db.query('SELECT COALESCE(SUM(amount),0) AS paid FROM payments WHERE fee_id = ?', [req.params.id]);
    if (total_fees < Number(paidRows[0].paid)) {
      return res.status(400).json({ success: false, message: 'Total fees cannot be less than what the student has already paid.' });
    }
    const [result] = await db.query('UPDATE fees SET total_fees = ? WHERE id = ?', [total_fees, req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Fee record not found.' });
    res.json({ success: true, message: 'Total fees updated' });
  } catch (err) {
    console.error('fees.updateFee:', err.message);
    res.status(500).json({ success: false, message: 'Could not update the fee record.' });
  }
};
