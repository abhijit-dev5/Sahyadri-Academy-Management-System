const db = require('../config/db');
const { trimStr, required, isValidDate } = require('../config/validation');

// Save a whole day's attendance for one batch in one go (upsert).
// Rows sent: [{ student_id, status }] - one record per student per day.
exports.save = async (req, res) => {
  try {
    const check = required(
      [
        { key: 'batch_id', label: 'Batch' },
        { key: 'attendance_date', label: 'Attendance date' },
        { key: 'records', label: 'Attendance records' },
      ],
      req.body
    );
    if (!check.ok) return res.status(400).json({ success: false, message: check.message });

    const batch_id = Number(req.body.batch_id);
    const attendance_date = trimStr(req.body.attendance_date);
    const records = Array.isArray(req.body.records) ? req.body.records : [];

    if (!isValidDate(attendance_date)) {
      return res.status(400).json({ success: false, message: 'Invalid attendance date.' });
    }
    if (records.length === 0) {
      return res.status(400).json({ success: false, message: 'No students to mark.' });
    }

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      let saved = 0;
      for (const rec of records) {
        const student_id = Number(rec.student_id);
        const status = rec.status === 'Present' ? 'Present' : rec.status === 'Absent' ? 'Absent' : null;
        if (!Number.isInteger(student_id) || student_id <= 0 || !status) {
          await conn.rollback();
          return res.status(400).json({ success: false, message: 'Invalid attendance data received.' });
        }
        await conn.query(
          `INSERT INTO attendance (student_id, batch_id, attendance_date, status)
           VALUES (?,?,?,?)
           ON DUPLICATE KEY UPDATE status = VALUES(status)`,
          [student_id, batch_id, attendance_date, status]
        );
        saved += 1;
      }
      await conn.commit();
      res.json({ success: true, message: `Attendance saved for ${saved} student(s)` });
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('attendance.save:', err.message);
    res.status(500).json({ success: false, message: 'Could not save attendance.' });
  }
};

// Students of a batch + their already-saved status for the chosen date.
exports.getBatchAttendance = async (req, res) => {
  try {
    const batch_id = Number(req.query.batch_id);
    const attendance_date = trimStr(req.query.date || '');
    if (!Number.isInteger(batch_id) || !isValidDate(attendance_date)) {
      return res.status(400).json({ success: false, message: 'Please choose a batch and a valid date.' });
    }
    const [rows] = await db.query(
      `SELECT s.id, s.student_code, s.full_name, a.status
       FROM enrollments e
       JOIN students s ON s.id = e.student_id AND e.is_active = 1
       LEFT JOIN attendance a ON a.student_id = s.id AND a.batch_id = e.batch_id AND a.attendance_date = ?
       WHERE e.batch_id = ?
       ORDER BY s.full_name ASC`,
      [attendance_date, batch_id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('attendance.getBatchAttendance:', err.message);
    res.status(500).json({ success: false, message: 'Could not load attendance.' });
  }
};

// Attendance history with optional date / student search.
exports.history = async (req, res) => {
  try {
    const search = trimStr(req.query.search || '');
    const fromDate = trimStr(req.query.from || '');
    const toDate = trimStr(req.query.to || '');

    let sql = `SELECT a.id, a.attendance_date, a.status, s.student_code, s.full_name,
                      b.name AS batch_name, c.name AS course_name
               FROM attendance a
               JOIN students s ON s.id = a.student_id
               JOIN batches b ON b.id = a.batch_id
               JOIN courses c ON c.id = b.course_id
               WHERE 1=1`;
    const params = [];
    if (search) {
      sql += ' AND (s.full_name LIKE ? OR s.student_code LIKE ? OR s.mobile LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (isValidDate(fromDate)) {
      sql += ' AND a.attendance_date >= ?';
      params.push(fromDate);
    }
    if (isValidDate(toDate)) {
      sql += ' AND a.attendance_date <= ?';
      params.push(toDate);
    }
    sql += ' ORDER BY a.attendance_date DESC, s.full_name ASC LIMIT 500';

    const [rows] = await db.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('attendance.history:', err.message);
    res.status(500).json({ success: false, message: 'Could not load attendance history.' });
  }
};
