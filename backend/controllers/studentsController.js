const db = require('../config/db');
const { trimStr, required, isValidMobile, isValidEmail, isValidDate } = require('../config/validation');

const CATEGORIES = ['Army', 'Police', 'Study Room', 'Both'];

// Generate the next Student ID like STU0001 safely inside a transaction,
// so two simultaneous requests can never create a duplicate code.
async function nextStudentCode(conn) {
  const [rows] = await conn.query(
    "SELECT student_code FROM students WHERE student_code LIKE 'STU%' ORDER BY id DESC LIMIT 1 FOR UPDATE"
  );
  let next = 1;
  if (rows.length > 0) {
    const lastNum = parseInt(rows[0].student_code.replace('STU', ''), 10);
    if (Number.isFinite(lastNum)) next = lastNum + 1;
  }
  return `STU${String(next).padStart(4, '0')}`;
}

exports.list = async (req, res) => {
  try {
    const search = trimStr(req.query.search || '');
    const category = trimStr(req.query.category || '');
    const status = trimStr(req.query.status || '');

    let sql = 'SELECT id, student_code, full_name, mobile, email, address, category, admission_date, is_active FROM students WHERE 1=1';
    const params = [];
    if (search) {
      sql += ' AND (full_name LIKE ? OR mobile LIKE ? OR student_code LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (category && CATEGORIES.includes(category)) {
      sql += ' AND category = ?';
      params.push(category);
    }
    if (status === 'active' || status === 'inactive') {
      sql += ' AND is_active = ?';
      params.push(status === 'active' ? 1 : 0);
    }
    sql += ' ORDER BY id DESC';

    const [rows] = await db.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('students.list:', err.message);
    res.status(500).json({ success: false, message: 'Could not load students.' });
  }
};

exports.getOne = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, student_code, full_name, mobile, email, address, category, admission_date, is_active FROM students WHERE id = ?',
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Student not found.' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error('students.getOne:', err.message);
    res.status(500).json({ success: false, message: 'Could not load the student.' });
  }
};

exports.create = async (req, res) => {
  try {
    const check = required(
      [
        { key: 'full_name', label: 'Full name' },
        { key: 'mobile', label: 'Mobile number' },
        { key: 'category', label: 'Category' },
        { key: 'admission_date', label: 'Admission date' },
      ],
      req.body
    );
    if (!check.ok) return res.status(400).json({ success: false, message: check.message });

    const full_name = trimStr(req.body.full_name);
    const mobile = trimStr(req.body.mobile);
    const category = trimStr(req.body.category);
    const admission_date = trimStr(req.body.admission_date);
    const email = trimStr(req.body.email || '') || null;
    const address = trimStr(req.body.address || '') || null;

    if (!isValidMobile(mobile)) return res.status(400).json({ success: false, message: 'Please enter a valid mobile number.' });
    if (!isValidEmail(email)) return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    if (!CATEGORIES.includes(category)) return res.status(400).json({ success: false, message: 'Invalid category.' });
    if (!isValidDate(admission_date)) return res.status(400).json({ success: false, message: 'Invalid admission date.' });

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const student_code = await nextStudentCode(conn);
      const [result] = await conn.query(
        'INSERT INTO students (student_code, full_name, mobile, email, address, category, admission_date, is_active) VALUES (?,?,?,?,?,?,?,1)',
        [student_code, full_name, mobile, email, address, category, admission_date]
      );
      await conn.commit();
      res.status(201).json({ success: true, message: `Student registered with ID ${student_code}`, data: { id: result.insertId, student_code } });
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'A student with the same mobile number may already exist. Please check.' });
    }
    console.error('students.create:', err.message);
    res.status(500).json({ success: false, message: 'Could not register the student.' });
  }
};

exports.update = async (req, res) => {
  try {
    const check = required(
      [
        { key: 'full_name', label: 'Full name' },
        { key: 'mobile', label: 'Mobile number' },
        { key: 'category', label: 'Category' },
        { key: 'admission_date', label: 'Admission date' },
      ],
      req.body
    );
    if (!check.ok) return res.status(400).json({ success: false, message: check.message });

    const full_name = trimStr(req.body.full_name);
    const mobile = trimStr(req.body.mobile);
    const category = trimStr(req.body.category);
    const admission_date = trimStr(req.body.admission_date);
    const email = trimStr(req.body.email || '') || null;
    const address = trimStr(req.body.address || '') || null;
    const is_active = req.body.is_active ? 1 : 0;

    if (!isValidMobile(mobile)) return res.status(400).json({ success: false, message: 'Please enter a valid mobile number.' });
    if (!isValidEmail(email)) return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    if (!CATEGORIES.includes(category)) return res.status(400).json({ success: false, message: 'Invalid category.' });
    if (!isValidDate(admission_date)) return res.status(400).json({ success: false, message: 'Invalid admission date.' });

    const [result] = await db.query(
      'UPDATE students SET full_name=?, mobile=?, email=?, address=?, category=?, admission_date=?, is_active=? WHERE id=?',
      [full_name, mobile, email, address, category, admission_date, is_active, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Student not found.' });
    res.json({ success: true, message: 'Student updated successfully' });
  } catch (err) {
    console.error('students.update:', err.message);
    res.status(500).json({ success: false, message: 'Could not update the student.' });
  }
};

exports.remove = async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM students WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Student not found.' });
    res.json({ success: true, message: 'Student deleted permanently' });
  } catch (err) {
    console.error('students.remove:', err.message);
    res.status(500).json({ success: false, message: 'Could not delete the student.' });
  }
};
