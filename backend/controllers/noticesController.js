const db = require('../config/db');
const { trimStr, required } = require('../config/validation');

const CATEGORIES = ['Lecture Schedule', 'Holiday', 'Academy Announcement', 'Examination', 'Physical Training', 'General Notice'];

exports.list = async (req, res) => {
  try {
    let sql = 'SELECT id, title, description, category, published_at FROM notices';
    const params = [];
    if (req.query.category && CATEGORIES.includes(trimStr(req.query.category))) {
      sql += ' WHERE category = ?';
      params.push(trimStr(req.query.category));
    }
    sql += ' ORDER BY published_at DESC LIMIT 100';
    const [rows] = await db.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('notices.list:', err.message);
    res.status(500).json({ success: false, message: 'Could not load notices.' });
  }
};

exports.create = async (req, res) => {
  try {
    const check = required(
      [
        { key: 'title', label: 'Title' },
        { key: 'description', label: 'Description' },
        { key: 'category', label: 'Category' },
      ],
      req.body
    );
    if (!check.ok) return res.status(400).json({ success: false, message: check.message });

    const title = trimStr(req.body.title);
    const description = trimStr(req.body.description);
    const category = trimStr(req.body.category);

    if (!CATEGORIES.includes(category)) return res.status(400).json({ success: false, message: 'Invalid notice category.' });

    const [result] = await db.query('INSERT INTO notices (title, description, category) VALUES (?,?,?)', [title, description, category]);
    res.status(201).json({ success: true, message: 'Notice published', data: { id: result.insertId } });
  } catch (err) {
    console.error('notices.create:', err.message);
    res.status(500).json({ success: false, message: 'Could not publish the notice.' });
  }
};

exports.update = async (req, res) => {
  try {
    const check = required(
      [
        { key: 'title', label: 'Title' },
        { key: 'description', label: 'Description' },
        { key: 'category', label: 'Category' },
      ],
      req.body
    );
    if (!check.ok) return res.status(400).json({ success: false, message: check.message });

    const title = trimStr(req.body.title);
    const description = trimStr(req.body.description);
    const category = trimStr(req.body.category);

    if (!CATEGORIES.includes(category)) return res.status(400).json({ success: false, message: 'Invalid notice category.' });

    const [result] = await db.query('UPDATE notices SET title=?, description=?, category=? WHERE id=?', [title, description, category, req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Notice not found.' });
    res.json({ success: true, message: 'Notice updated successfully' });
  } catch (err) {
    console.error('notices.update:', err.message);
    res.status(500).json({ success: false, message: 'Could not update the notice.' });
  }
};

exports.remove = async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM notices WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Notice not found.' });
    res.json({ success: true, message: 'Notice deleted' });
  } catch (err) {
    console.error('notices.remove:', err.message);
    res.status(500).json({ success: false, message: 'Could not delete the notice.' });
  }
};
