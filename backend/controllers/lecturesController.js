const db = require('../config/db');
const { trimStr, required, isValidDate } = require('../config/validation');

exports.list = async (req, res) => {
  try {
    let sql = `SELECT l.id, l.topic, l.lecture_date, l.start_time, l.end_time, l.is_completed,
                      b.name AS batch_name, c.name AS course_name
               FROM lectures l JOIN batches b ON b.id = l.batch_id JOIN courses c ON c.id = b.course_id`;
    const params = [];
    if (req.query.upcoming === '1') {
      sql += ' WHERE l.lecture_date >= CURDATE()';
    }
    sql += ' ORDER BY l.lecture_date DESC, l.start_time DESC LIMIT 200';
    const [rows] = await db.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('lectures.list:', err.message);
    res.status(500).json({ success: false, message: 'Could not load lectures.' });
  }
};

exports.create = async (req, res) => {
  try {
    const check = required(
      [
        { key: 'batch_id', label: 'Batch' },
        { key: 'topic', label: 'Lecture topic' },
        { key: 'lecture_date', label: 'Lecture date' },
        { key: 'start_time', label: 'Starting time' },
        { key: 'end_time', label: 'Ending time' },
      ],
      req.body
    );
    if (!check.ok) return res.status(400).json({ success: false, message: check.message });

    const batch_id = Number(req.body.batch_id);
    const topic = trimStr(req.body.topic);
    const lecture_date = trimStr(req.body.lecture_date);
    const start_time = trimStr(req.body.start_time);
    const end_time = trimStr(req.body.end_time);

    if (!isValidDate(lecture_date)) return res.status(400).json({ success: false, message: 'Invalid lecture date.' });
    if (!/^\d{2}:\d{2}(:\d{2})?$/.test(start_time) || !/^\d{2}:\d{2}(:\d{2})?$/.test(end_time)) {
      return res.status(400).json({ success: false, message: 'Please provide valid start and end times.' });
    }
    if (end_time <= start_time) {
      return res.status(400).json({ success: false, message: 'Ending time must be after the starting time.' });
    }

    const [result] = await db.query(
      'INSERT INTO lectures (batch_id, topic, lecture_date, start_time, end_time, is_completed) VALUES (?,?,?,?,?,0)',
      [batch_id, topic, lecture_date, start_time.slice(0, 5), end_time.slice(0, 5)]
    );
    res.status(201).json({ success: true, message: 'Lecture scheduled successfully', data: { id: result.insertId } });
  } catch (err) {
    console.error('lectures.create:', err.message);
    res.status(500).json({ success: false, message: 'Could not schedule the lecture.' });
  }
};

exports.update = async (req, res) => {
  try {
    const check = required(
      [
        { key: 'batch_id', label: 'Batch' },
        { key: 'topic', label: 'Lecture topic' },
        { key: 'lecture_date', label: 'Lecture date' },
        { key: 'start_time', label: 'Starting time' },
        { key: 'end_time', label: 'Ending time' },
      ],
      req.body
    );
    if (!check.ok) return res.status(400).json({ success: false, message: check.message });

    const batch_id = Number(req.body.batch_id);
    const topic = trimStr(req.body.topic);
    const lecture_date = trimStr(req.body.lecture_date);
    const start_time = trimStr(req.body.start_time);
    const end_time = trimStr(req.body.end_time);
    const is_completed = req.body.is_completed ? 1 : 0;

    if (!isValidDate(lecture_date)) return res.status(400).json({ success: false, message: 'Invalid lecture date.' });
    if (!/^\d{2}:\d{2}(:\d{2})?$/.test(start_time) || !/^\d{2}:\d{2}(:\d{2})?$/.test(end_time)) {
      return res.status(400).json({ success: false, message: 'Please provide valid start and end times.' });
    }
    if (end_time <= start_time) {
      return res.status(400).json({ success: false, message: 'Ending time must be after the starting time.' });
    }

    const [result] = await db.query(
      'UPDATE lectures SET batch_id=?, topic=?, lecture_date=?, start_time=?, end_time=?, is_completed=? WHERE id=?',
      [batch_id, topic, lecture_date, start_time.slice(0, 5), end_time.slice(0, 5), is_completed, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Lecture not found.' });
    res.json({ success: true, message: 'Lecture updated successfully' });
  } catch (err) {
    console.error('lectures.update:', err.message);
    res.status(500).json({ success: false, message: 'Could not update the lecture.' });
  }
};

exports.remove = async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM lectures WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Lecture not found.' });
    res.json({ success: true, message: 'Lecture deleted' });
  } catch (err) {
    console.error('lectures.remove:', err.message);
    res.status(500).json({ success: false, message: 'Could not delete the lecture.' });
  }
};
