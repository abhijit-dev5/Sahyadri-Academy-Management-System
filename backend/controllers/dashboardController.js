const db = require('../config/db');

// All dashboard numbers are calculated from live database records.
exports.stats = async (req, res) => {
  try {
    const [[{ total_students }]] = await db.query('SELECT COUNT(*) AS total_students FROM students');
    const [[{ army }]] = await db.query("SELECT COUNT(*) AS army FROM students WHERE category = 'Army' OR category = 'Both'");
    const [[{ police }]] = await db.query("SELECT COUNT(*) AS police FROM students WHERE category = 'Police' OR category = 'Both'");
    const [[{ study_room }]] = await db.query("SELECT COUNT(*) AS study_room FROM students WHERE category = 'Study Room' OR category = 'Both'");
    const [[{ academy_today }]] = await db.query("SELECT COUNT(*) AS academy_today FROM attendance WHERE attendance_date = CURDATE() AND status = 'Present'");
    const [[{ study_today }]] = await db.query('SELECT COUNT(*) AS study_today FROM study_room_attendance WHERE entry_date = CURDATE()');

    const [[feeTotals]] = await db.query(
      `SELECT COALESCE(SUM(f.total_fees),0) AS total_fees,
              COALESCE((SELECT SUM(p.amount) FROM payments p), 0) AS collected
       FROM fees f`
    );
    const total_pending = Math.max(Number(feeTotals.total_fees) - Number(feeTotals.collected), 0);

    const [todayLectures] = await db.query(
      `SELECT l.id, l.topic, l.start_time, l.end_time, b.name AS batch_name, c.name AS course_name
       FROM lectures l JOIN batches b ON b.id = l.batch_id JOIN courses c ON c.id = b.course_id
       WHERE l.lecture_date = CURDATE()
       ORDER BY l.start_time ASC`
    );

    const [latestNotices] = await db.query(
      'SELECT id, title, description, category, published_at FROM notices ORDER BY published_at DESC LIMIT 5'
    );

    res.json({
      success: true,
      data: {
        total_students,
        army,
        police,
        study_room,
        academy_today,
        study_today,
        total_fees: Number(feeTotals.total_fees),
        collected: Number(feeTotals.collected),
        total_pending,
        today_lectures: todayLectures,
        latest_notices: latestNotices,
      },
    });
  } catch (err) {
    console.error('dashboard.stats:', err.message);
    res.status(500).json({ success: false, message: 'Could not load dashboard statistics.' });
  }
};
