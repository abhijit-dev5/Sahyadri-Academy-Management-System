const db = require('../config/db');
const { trimStr, required, isNonNegativeNumber, isValidDate } = require('../config/validation');

// Members list with optional search + status filter.
exports.list = async (req, res) => {
  try {
    const search = trimStr(req.query.search || '');
    const status = trimStr(req.query.status || '');

    let sql = `SELECT m.id, m.student_id, m.seat_no, m.start_date, m.end_date, m.monthly_fees, m.is_active,
                      s.student_code, s.full_name, s.mobile, s.category, s.is_active AS student_active
               FROM study_room_memberships m JOIN students s ON s.id = m.student_id WHERE 1=1`;
    const params = [];
    if (search) {
      sql += ' AND (s.full_name LIKE ? OR s.student_code LIKE ? OR s.mobile LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (status === 'active' || status === 'inactive') {
      sql += ' AND m.is_active = ?';
      params.push(status === 'active' ? 1 : 0);
    }
    sql += ' ORDER BY m.id DESC';

    const [rows] = await db.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('studyRoom.list:', err.message);
    res.status(500).json({ success: false, message: 'Could not load study room members.' });
  }
};

// Add (or reactivate) a membership for a student.
exports.create = async (req, res) => {
  try {
    const check = required(
      [
        { key: 'student_id', label: 'Student' },
        { key: 'start_date', label: 'Start date' },
        { key: 'monthly_fees', label: 'Monthly fees' },
      ],
      req.body
    );
    if (!check.ok) return res.status(400).json({ success: false, message: check.message });

    const student_id = Number(req.body.student_id);
    const seat_no = trimStr(req.body.seat_no || '') || null;
    const start_date = trimStr(req.body.start_date);
    const end_date = trimStr(req.body.end_date || '') || null;
    const monthly_fees = Number(req.body.monthly_fees);

    if (!isValidDate(start_date)) return res.status(400).json({ success: false, message: 'Invalid start date.' });
    if (end_date && !isValidDate(end_date)) return res.status(400).json({ success: false, message: 'Invalid end date.' });
    if (!isNonNegativeNumber(monthly_fees)) return res.status(400).json({ success: false, message: 'Monthly fees must be a valid amount.' });

    const [students] = await db.query('SELECT id, full_name FROM students WHERE id = ?', [student_id]);
    if (students.length === 0) return res.status(404).json({ success: false, message: 'Student not found. Register the student first.' });

    const [existing] = await db.query('SELECT id FROM study_room_memberships WHERE student_id = ?', [student_id]);
    if (existing.length > 0) {
      await db.query('UPDATE study_room_memberships SET seat_no=?, start_date=?, end_date=?, monthly_fees=?, is_active=1 WHERE id=?', [seat_no, start_date, end_date, monthly_fees, existing[0].id]);
      return res.json({ success: true, message: `${students[0].full_name}'s study room membership was updated and reactivated` });
    }

    await db.query(
      'INSERT INTO study_room_memberships (student_id, seat_no, start_date, end_date, monthly_fees, is_active) VALUES (?,?,?,?,?,1)',
      [student_id, seat_no, start_date, end_date, monthly_fees]
    );
    res.status(201).json({ success: true, message: `${students[0].full_name} added to the study room` });
  } catch (err) {
    console.error('studyRoom.create:', err.message);
    res.status(500).json({ success: false, message: 'Could not add the study room member.' });
  }
};

exports.update = async (req, res) => {
  try {
    const check = required(
      [
        { key: 'start_date', label: 'Start date' },
        { key: 'monthly_fees', label: 'Monthly fees' },
      ],
      req.body
    );
    if (!check.ok) return res.status(400).json({ success: false, message: check.message });

    const seat_no = trimStr(req.body.seat_no || '') || null;
    const start_date = trimStr(req.body.start_date);
    const end_date = trimStr(req.body.end_date || '') || null;
    const monthly_fees = Number(req.body.monthly_fees);
    const is_active = req.body.is_active ? 1 : 0;

    if (!isValidDate(start_date)) return res.status(400).json({ success: false, message: 'Invalid start date.' });
    if (end_date && !isValidDate(end_date)) return res.status(400).json({ success: false, message: 'Invalid end date.' });
    if (!isNonNegativeNumber(monthly_fees)) return res.status(400).json({ success: false, message: 'Monthly fees must be a valid amount.' });

    const [result] = await db.query(
      'UPDATE study_room_memberships SET seat_no=?, start_date=?, end_date=?, monthly_fees=?, is_active=? WHERE id=?',
      [seat_no, start_date, end_date, monthly_fees, is_active, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Membership not found.' });
    res.json({ success: true, message: 'Membership updated successfully' });
  } catch (err) {
    console.error('studyRoom.update:', err.message);
    res.status(500).json({ success: false, message: 'Could not update the membership.' });
  }
};

// Mark study room attendance: entry time now; exit time when they leave.
exports.markAttendance = async (req, res) => {
  try {
    const check = required([{ key: 'student_id', label: 'Student' }], req.body);
    if (!check.ok) return res.status(400).json({ success: false, message: check.message });

    const student_id = Number(req.body.student_id);
    const entry_date = trimStr(req.body.entry_date || '') || null; // default today
    const exit = req.body.exit === true;

    const [students] = await db.query('SELECT full_name FROM students WHERE id = ?', [student_id]);
    if (students.length === 0) return res.status(404).json({ success: false, message: 'Student not found.' });

    if (exit) {
      const [openRows] = await db.query(
        'SELECT id FROM study_room_attendance WHERE student_id = ? AND entry_date = ? AND exit_time IS NULL',
        [student_id, entry_date || new Date().toISOString().slice(0, 10)]
      );
      if (openRows.length === 0) {
        return res.status(400).json({ success: false, message: 'No open entry found for this student today.' });
      }
      await db.query('UPDATE study_room_attendance SET exit_time = CURRENT_TIME WHERE id = ?', [openRows[0].id]);
      return res.json({ success: true, message: `Exit time recorded for ${students[0].full_name}` });
    }

    const [dup] = await db.query(
      'SELECT id FROM study_room_attendance WHERE student_id = ? AND entry_date = ?',
      [student_id, entry_date || new Date().toISOString().slice(0, 10)]
    );
    if (dup.length > 0) {
      return res.status(409).json({ success: false, message: `${students[0].full_name} already has an entry for today.` });
    }

    await db.query(
      'INSERT INTO study_room_attendance (student_id, entry_date, entry_time, exit_time) VALUES (?,?,CURRENT_TIME,NULL)',
      [student_id, entry_date || new Date().toISOString().slice(0, 10)]
    );
    res.status(201).json({ success: true, message: `Entry recorded for ${students[0].full_name}` });
  } catch (err) {
    console.error('studyRoom.markAttendance:', err.message);
    res.status(500).json({ success: false, message: 'Could not record study room attendance.' });
  }
};

// Today's study room attendance (who is in / has left).
exports.todayAttendance = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT a.id, a.entry_time, a.exit_time, s.student_code, s.full_name
       FROM study_room_attendance a JOIN students s ON s.id = a.student_id
       WHERE a.entry_date = CURDATE()
       ORDER BY a.entry_time DESC`
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('studyRoom.todayAttendance:', err.message);
    res.status(500).json({ success: false, message: 'Could not load today\'s study room attendance.' });
  }
};

// Per-student study room history.
exports.memberHistory = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT a.entry_date, a.entry_time, a.exit_time
       FROM study_room_attendance a
       WHERE a.student_id = ?
       ORDER BY a.entry_date DESC, a.entry_time DESC
       LIMIT 200`,
      [req.params.studentId]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('studyRoom.memberHistory:', err.message);
    res.status(500).json({ success: false, message: 'Could not load the member history.' });
  }
};
