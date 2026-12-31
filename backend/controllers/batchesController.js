const db = require('../config/db');
const { trimStr, required, isValidDate } = require('../config/validation');

exports.list = async (req, res) => {
  try {
    let sql = `SELECT b.id, b.name, b.start_date, b.end_date, b.is_active, b.course_id,
                      c.name AS course_name, c.total_fees AS course_fees,
                      (SELECT COUNT(*) FROM enrollments e WHERE e.batch_id = b.id AND e.is_active = 1) AS student_count
               FROM batches b JOIN courses c ON c.id = b.course_id`;
    const params = [];
    if (req.query.active === '1') sql += ' WHERE b.is_active = 1';
    sql += ' ORDER BY b.id DESC';
    const [rows] = await db.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('batches.list:', err.message);
    res.status(500).json({ success: false, message: 'Could not load batches.' });
  }
};

exports.getStudents = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT e.id AS enrollment_id, s.id, s.student_code, s.full_name, s.mobile, s.category,
              e.total_fees, e.is_active AS enrollment_active
       FROM enrollments e JOIN students s ON s.id = e.student_id
       WHERE e.batch_id = ? AND e.is_active = 1
       ORDER BY s.full_name ASC`,
      [req.params.id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('batches.getStudents:', err.message);
    res.status(500).json({ success: false, message: 'Could not load batch students.' });
  }
};

exports.create = async (req, res) => {
  try {
    const check = required(
      [
        { key: 'name', label: 'Batch name' },
        { key: 'course_id', label: 'Course' },
        { key: 'start_date', label: 'Start date' },
        { key: 'end_date', label: 'End date' },
      ],
      req.body
    );
    if (!check.ok) return res.status(400).json({ success: false, message: check.message });

    const name = trimStr(req.body.name);
    const course_id = Number(req.body.course_id);
    const start_date = trimStr(req.body.start_date);
    const end_date = trimStr(req.body.end_date);

    if (!isValidDate(start_date) || !isValidDate(end_date)) {
      return res.status(400).json({ success: false, message: 'Please provide valid start and end dates.' });
    }
    if (end_date < start_date) {
      return res.status(400).json({ success: false, message: 'End date cannot be before the start date.' });
    }

    const [result] = await db.query(
      'INSERT INTO batches (course_id, name, start_date, end_date, is_active) VALUES (?,?,?,?,1)',
      [course_id, name, start_date, end_date]
    );
    res.status(201).json({ success: true, message: 'Batch added successfully', data: { id: result.insertId } });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'A batch with this name already exists for this course.' });
    }
    console.error('batches.create:', err.message);
    res.status(500).json({ success: false, message: 'Could not add the batch.' });
  }
};

exports.update = async (req, res) => {
  try {
    const check = required(
      [
        { key: 'name', label: 'Batch name' },
        { key: 'course_id', label: 'Course' },
        { key: 'start_date', label: 'Start date' },
        { key: 'end_date', label: 'End date' },
      ],
      req.body
    );
    if (!check.ok) return res.status(400).json({ success: false, message: check.message });

    const name = trimStr(req.body.name);
    const course_id = Number(req.body.course_id);
    const start_date = trimStr(req.body.start_date);
    const end_date = trimStr(req.body.end_date);
    const is_active = req.body.is_active ? 1 : 0;

    if (!isValidDate(start_date) || !isValidDate(end_date)) {
      return res.status(400).json({ success: false, message: 'Please provide valid start and end dates.' });
    }
    if (end_date < start_date) {
      return res.status(400).json({ success: false, message: 'End date cannot be before the start date.' });
    }

    const [result] = await db.query(
      'UPDATE batches SET course_id=?, name=?, start_date=?, end_date=?, is_active=? WHERE id=?',
      [course_id, name, start_date, end_date, is_active, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Batch not found.' });
    res.json({ success: true, message: 'Batch updated successfully' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'A batch with this name already exists for this course.' });
    }
    console.error('batches.update:', err.message);
    res.status(500).json({ success: false, message: 'Could not update the batch.' });
  }
};

exports.remove = async (req, res) => {
  try {
    const [enrollments] = await db.query('SELECT COUNT(*) AS cnt FROM enrollments WHERE batch_id = ?', [req.params.id]);
    if (enrollments[0].cnt > 0) {
      return res.status(400).json({ success: false, message: 'This batch has students. Deactivate it instead of deleting.' });
    }
    const [result] = await db.query('DELETE FROM batches WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Batch not found.' });
    res.json({ success: true, message: 'Batch deleted' });
  } catch (err) {
    console.error('batches.remove:', err.message);
    res.status(500).json({ success: false, message: 'Could not delete the batch.' });
  }
};

// Enroll / update a student into a batch with their negotiated total fee.
exports.enroll = async (req, res) => {
  try {
    const check = required(
      [
        { key: 'student_id', label: 'Student' },
        { key: 'batch_id', label: 'Batch' },
        { key: 'total_fees', label: 'Total fees' },
      ],
      req.body
    );
    if (!check.ok) return res.status(400).json({ success: false, message: check.message });

    const student_id = Number(req.body.student_id);
    const batch_id = Number(req.body.batch_id);
    const total_fees = Number(req.body.total_fees);
    if (!Number.isFinite(total_fees) || total_fees < 0) {
      return res.status(400).json({ success: false, message: 'Total fees must be a valid amount.' });
    }

    const [batches] = await db.query('SELECT id FROM batches WHERE id = ?', [batch_id]);
    if (batches.length === 0) return res.status(404).json({ success: false, message: 'Batch not found.' });

    const [students] = await db.query('SELECT id, full_name FROM students WHERE id = ?', [student_id]);
    if (students.length === 0) return res.status(404).json({ success: false, message: 'Student not found.' });

    const [existing] = await db.query('SELECT id FROM enrollments WHERE student_id = ? AND batch_id = ?', [student_id, batch_id]);
    if (existing.length > 0) {
      await db.query('UPDATE enrollments SET total_fees = ?, is_active = 1 WHERE id = ?', [total_fees, existing[0].id]);
      return res.json({ success: true, message: 'Enrollment updated successfully' });
    }

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query('INSERT INTO enrollments (student_id, batch_id, total_fees, enrolled_at, is_active) VALUES (?,?,?,CURDATE(),1)', [student_id, batch_id, total_fees]);
      // Make sure a fee record exists for this student (total used by Fees module).
      const [feeRows] = await conn.query('SELECT id, total_fees FROM fees WHERE student_id = ? LIMIT 1', [student_id]);
      if (feeRows.length === 0) {
        await conn.query(
          "INSERT INTO fees (student_id, description, total_fees) VALUES (?, 'Academy course fee', ?)",
          [student_id, total_fees]
        );
      } else if (total_fees > feeRows[0].total_fees) {
        await conn.query('UPDATE fees SET total_fees = ? WHERE id = ?', [total_fees, feeRows[0].id]);
      }
      await conn.commit();
      res.status(201).json({ success: true, message: `${students[0].full_name} enrolled successfully` });
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('batches.enroll:', err.message);
    res.status(500).json({ success: false, message: 'Could not enroll the student.' });
  }
};

exports.removeEnrollment = async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM enrollments WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Enrollment not found.' });
    res.json({ success: true, message: 'Student removed from batch' });
  } catch (err) {
    console.error('batches.removeEnrollment:', err.message);
    res.status(500).json({ success: false, message: 'Could not remove the enrollment.' });
  }
};
