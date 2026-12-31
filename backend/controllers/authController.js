const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { JWT_SECRET } = require('../middleware/auth');
const { trimStr, required } = require('../config/validation');

exports.login = async (req, res) => {
  try {
    const check = required(
      [{ key: 'username', label: 'Username' }, { key: 'password', label: 'Password' }],
      req.body
    );
    if (!check.ok) return res.status(400).json({ success: false, message: check.message });

    const username = trimStr(req.body.username);
    const password = trimStr(req.body.password);

    const [rows] = await db.query('SELECT id, username, full_name, password_hash FROM admins WHERE username = ?', [username]);
    if (rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid username or password.' });
    }

    const admin = rows[0];
    const passwordOk = await bcrypt.compare(password, admin.password_hash);
    if (!passwordOk) {
      return res.status(401).json({ success: false, message: 'Invalid username or password.' });
    }

    const token = jwt.sign(
      { id: admin.id, username: admin.username, full_name: admin.full_name },
      JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '12h' }
    );

    res.json({
      success: true,
      message: 'Login successful',
      token,
      admin: { id: admin.id, username: admin.username, full_name: admin.full_name },
    });
  } catch (err) {
    console.error('login error:', err.message);
    res.status(500).json({ success: false, message: 'Could not log in. Please try again.' });
  }
};

exports.me = async (req, res) => {
  res.json({ success: true, admin: req.admin });
};
