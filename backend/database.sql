-- ============================================================
-- LIBRARY & DEFENCE ACADEMY MANAGEMENT SYSTEM
-- MySQL database creation file (works with XAMPP / phpMyAdmin)
--
-- HOW TO IMPORT:
--   1. Start XAMPP and make sure MySQL is running.
--   2. Open http://localhost/phpmyadmin
--   3. Click "New" in the left sidebar, type the database name
--      "lda_ms" and click "Create".  (You can skip this step; the
--      file creates the database itself if you import from the
--      server tab.)
--   4. Click the "Import" tab, choose this file and press "Go".
-- ============================================================

CREATE DATABASE IF NOT EXISTS lda_ms
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE lda_ms;

-- ------------------------------------------------------------
-- 1. ADMINS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admins (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  username VARCHAR(50) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admins_username (username)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 2. COURSES
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS courses (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  description TEXT NULL,
  duration_months TINYINT UNSIGNED NOT NULL DEFAULT 1,
  total_fees DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_courses_name (name)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 3. STUDENTS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS students (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_code VARCHAR(20) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  mobile VARCHAR(15) NOT NULL,
  email VARCHAR(120) NULL,
  address TEXT NULL,
  category ENUM('Army','Police','Study Room','Both') NOT NULL,
  admission_date DATE NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_students_code (student_code),
  KEY idx_students_mobile (mobile),
  KEY idx_students_name (full_name)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 4. BATCHES
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS batches (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_id INT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_batches_course_name (course_id, name),
  KEY idx_batches_course (course_id),
  CONSTRAINT fk_batches_course FOREIGN KEY (course_id)
    REFERENCES courses (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 5. ENROLLMENTS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS enrollments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id INT UNSIGNED NOT NULL,
  batch_id INT UNSIGNED NOT NULL,
  total_fees DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  enrolled_at DATE NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_enrollments_student_batch (student_id, batch_id),
  KEY idx_enrollments_batch (batch_id),
  KEY idx_enrollments_student (student_id),
  CONSTRAINT fk_enrollments_student FOREIGN KEY (student_id)
    REFERENCES students (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_enrollments_batch FOREIGN KEY (batch_id)
    REFERENCES batches (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 6. ACADEMY ATTENDANCE
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS attendance (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id INT UNSIGNED NOT NULL,
  batch_id INT UNSIGNED NOT NULL,
  attendance_date DATE NOT NULL,
  status ENUM('Present','Absent') NOT NULL,
  marked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_attendance_student_date (student_id, batch_id, attendance_date),
  KEY idx_attendance_date (attendance_date),
  KEY idx_attendance_batch (batch_id),
  CONSTRAINT fk_attendance_student FOREIGN KEY (student_id)
    REFERENCES students (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_attendance_batch FOREIGN KEY (batch_id)
    REFERENCES batches (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 7. STUDY ROOM MEMBERSHIPS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS study_room_memberships (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id INT UNSIGNED NOT NULL,
  seat_no VARCHAR(10) NULL,
  start_date DATE NOT NULL,
  end_date DATE NULL,
  monthly_fees DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_srm_student (student_id),
  CONSTRAINT fk_srm_student FOREIGN KEY (student_id)
    REFERENCES students (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 8. STUDY ROOM ATTENDANCE
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS study_room_attendance (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id INT UNSIGNED NOT NULL,
  entry_date DATE NOT NULL,
  entry_time TIME NOT NULL,
  exit_time TIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sra_student_date (student_id, entry_date),
  KEY idx_sra_date (entry_date),
  CONSTRAINT fk_sra_student FOREIGN KEY (student_id)
    REFERENCES students (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 9. FEES  (one row per student: total fee for their course/membership)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS fees (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id INT UNSIGNED NOT NULL,
  description VARCHAR(150) NOT NULL,
  total_fees DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_fees_student (student_id),
  CONSTRAINT fk_fees_student FOREIGN KEY (student_id)
    REFERENCES students (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 10. PAYMENTS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  fee_id INT UNSIGNED NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  payment_method ENUM('Cash','UPI','Bank Transfer','Other') NOT NULL,
  payment_date DATE NOT NULL,
  receipt_no VARCHAR(30) NOT NULL,
  remarks VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_payments_receipt (receipt_no),
  KEY idx_payments_fee (fee_id),
  CONSTRAINT fk_payments_fee FOREIGN KEY (fee_id)
    REFERENCES fees (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 11. LECTURES
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS lectures (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  batch_id INT UNSIGNED NOT NULL,
  topic VARCHAR(200) NOT NULL,
  lecture_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_completed TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_lectures_date (lecture_date),
  KEY idx_lectures_batch (batch_id),
  CONSTRAINT fk_lectures_batch FOREIGN KEY (batch_id)
    REFERENCES batches (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 12. NOTICES
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notices (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  category ENUM('Lecture Schedule','Holiday','Academy Announcement','Examination','Physical Training','General Notice') NOT NULL,
  published_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notices_published (published_at)
) ENGINE=InnoDB;

-- ============================================================
-- OPTIONAL DEMONSTRATION DATA (safe to delete)
-- These are example courses only. NO fake students are added.
-- ============================================================
INSERT INTO courses (name, description, duration_months, total_fees, is_active) VALUES
  ('Army Recruitment Training', 'Physical + written preparation for Army recruitment rallies.', 6, 6000.00, 1),
  ('Police Recruitment Training', 'Physical + written preparation for Police recruitment.', 6, 6000.00, 1),
  ('Physical Training', 'Daily ground physical training sessions.', 3, 3000.00, 1),
  ('Other Government Recruitment Training', 'Preparation for other government recruitment examinations.', 4, 4000.00, 1)
ON DUPLICATE KEY UPDATE name = name;
