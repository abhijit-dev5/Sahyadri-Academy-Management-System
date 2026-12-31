const db = require('../config/db');
const { trimStr, required, isNonNegativeNumber } = require('../config/validation');

exports.list = async (req, res) => {
  try {
    let sql = 'SELECT id, name, description, duration_months, total_fees, is_active FROM courses';
    const params = [];
    if (req.query.active === '1') {
      sql += ' WHERE is_active = 1';
    }
    sql += ' ORDER BY name ASC';
    const [rows] = await db.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('courses.list:', err.message);
    res.status(500).json({ success: false, message: 'Could not load courses.' });
  }
};

exports.create = async (req, res) => {
  try {
    const check = required(
      [
        { key: 'name', label: 'Course name' },
        { key: 'duration_months', label: 'Duration (months)' },
        { key: 'total_fees', label: 'Course fees' },
      ],
      req.body
    );
    if (!check.ok) return res.status(400).json({ success: false, message: check.message });

    const name = trimStr(req.body.name);
    const description = trimStr(req.body.description || '') || null;
    const duration_months = Number(req.body.duration_months);
    const total_fees = Number(req.body.total_fees);

    if (!Number.isInteger(duration_months) || duration_months < 1 || duration_months > 36) {
      return res.status(400).json({ success: false, message: 'Duration must be a whole number between 1 and 36 months.' });
    }
    if (!isNonNegativeNumber(total_fees)) {
      return res.status(400).json({ success: false, message: 'Course fees must be a valid amount.' });
    }

    const [result] = await db.query(
      'INSERT INTO courses (name, description, duration_months, total_fees, is_active) VALUES (?,?,?,?,1)',
      [name, description, duration_months, total_fees]
    );
    res.status(201).json({ success: true, message: 'Course added successfully', data: { id: result.insertId } });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'A course with this name already exists.' });
    }
    console.error('courses.create:', err.message);
    res.status(500).json({ success: false, message: 'Could not add the course.' });
  }
};

exports.update = async (req, res) => {
  try {
    const check = required(
      [
        { key: 'name', label: 'Course name' },
        { key: 'duration_months', label: 'Duration (months)' },
        { key: 'total_fees', label: 'Course fees' },
      ],
      req.body
    );
    if (!check.ok) return res.status(400).json({ success: false, message: check.message });

    const name = trimStr(req.body.name);
    const description = trimStr(req.body.description || '') || null;
    const duration_months = Number(req.body.duration_months);
    const total_fees = Number(req.body.total_fees);
    const is_active = req.body.is_active ? 1 : 0;

    if (!Number.isInteger(duration_months) || duration_months < 1 || duration_months > 36) {
      return res.status(400).json({ success: false, message: 'Duration must be a whole number between 1 and 36 months.' });
    }
    if (!isNonNegativeNumber(total_fees)) {
      return res.status(400).json({ success: false, message: 'Course fees must be a valid amount.' });
    }

    const [result] = await db.query(
      'UPDATE courses SET name=?, description=?, duration_months=?, total_fees=?, is_active=? WHERE id=?',
      [name, description, duration_months, total_fees, is_active, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Course not found.' });
    res.json({ success: true, message: 'Course updated successfully' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'A course with this name already exists.' });
    }
    console.error('courses.update:', err.message);
    res.status(500).json({ success: false, message: 'Could not update the course.' });
  }
};

exports.remove = async (req, res) => {
  try {
    const [enrollments] = await db.query('SELECT COUNT(*) AS cnt FROM enrollments WHERE batch_id IN (SELECT id FROM batches WHERE course_id=?)', [req.params.id]);
    if (enrollments[0].cnt > 0) {
      return res.status(400).json({ success: false, message: 'This course has enrolled students. Deactivate it instead of deleting.' });
    }
    const [result] = await db.query('DELETE FROM courses WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Course not found.' });
    res.json({ success: true, message: 'Course deleted' });
  } catch (err) {
    console.error('courses.remove:', err.message);
    res.status(500).json({ success: false, message: 'Could not delete the course.' });
  }
};
