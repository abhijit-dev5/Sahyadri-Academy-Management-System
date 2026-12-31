# Library & Defence Academy Management System

A complete admin management system for an academy that runs Army / Police
recruitment training on the ground floor and a study room (students bring
their own books) on the first floor.

**Stack:** React + Bootstrap 5 (frontend) · Node.js + Express (backend) ·
MySQL via XAMPP (database) · JWT login with bcrypt-hashed passwords.

> There is intentionally NO book/inventory management - the library has no
> books. Students bring their own study material.

---

## What's included

| Module | What you can do |
|---|---|
| Dashboard | Live totals: students, Army / Police / Study Room counts, today's attendance (both floors), fees collected / pending, today's lectures, latest notices |
| Students | Register / edit / view / search / deactivate / delete, auto Student IDs (STU0001...) |
| Courses | Add / edit / activate / deactivate courses with duration and fees |
| Batches & Lectures | Create batches per course, enroll students, schedule ground-floor lectures with date + times |
| Academy Attendance | Pick batch + date, mark Present/Absent, save & re-edit, full searchable history |
| Study Room | Memberships with seat + monthly fees, record entry / exit times, per-member visit history |
| Fees | Fee records per student, partial payments / installments, auto pending calculation, printable receipts, payment history search |
| Notice Board | Publish / edit / delete notices in 6 categories, shown on the dashboard |

All data comes from the real MySQL database. Duplicate attendance, duplicate
student IDs and over-payments are blocked by the backend and the database.

---

## Project structure

```
├── backend/                 ← Node.js + Express API (runs on port 5000)
│   ├── config/db.js         ← MySQL connection (reads .env)
│   ├── config/validation.js ← server-side input validation helpers
│   ├── middleware/auth.js   ← JWT protection for every admin route
│   ├── controllers/         ← all business logic, one file per module
│   ├── routes/              ← API endpoints
│   ├── scripts/createAdmin.js ← secure first-admin creation script
│   ├── database.sql         ← complete MySQL database file (import this)
│   └── .env.example         ← copy to .env and set your MySQL password
├── src/                     ← React frontend (this Vite app)
│   ├── pages/               ← one page per module
│   ├── components/          ← layout, sidebar, shared UI
│   └── lib/api.js           ← connects the frontend to the backend
└── README.md
```

---

## Running it on your laptop (first time)

### 1. Install the tools

1. **Node.js** - download the LTS version from https://nodejs.org and install.
2. **XAMPP** - install from https://www.apachefriends.org.
3. **VS Code** - install from https://code.visualstudio.com.

### 2. Start MySQL

Open the **XAMPP Control Panel** and click **Start** next to **MySQL**.
(Apache is not needed unless you want phpMyAdmin.)

### 3. Import the database

1. Start Apache too, then open http://localhost/phpmyadmin in your browser.
2. Click the **Import** tab at the top.
3. Choose the file `backend/database.sql` from this project and click **Go**.

This creates the `lda_ms` database with all 12 tables plus 4 sample courses
(courses only - no fake students).

### 4. Configure the backend

1. Open the `backend` folder in VS Code.
2. Copy `.env.example` and rename the copy to `.env`.
3. Set your MySQL password (XAMPP default: user `root`, empty password):

   ```
   DB_USER=root
   DB_PASSWORD=
   ```

4. Open a terminal in VS Code (Terminal → New Terminal) and run:

   ```
   cd backend
   npm install
   npm run create-admin
   ```

   Enter your username, full name and a password of at least 8 characters.
   The password is saved as a bcrypt hash - it is never stored or sent as
   plain text.

### 5. Start the backend

In the same terminal:

```
npm start
```

Keep this terminal open. The API now runs on http://localhost:5000.

### 6. Start the frontend

Open a **second** terminal in VS Code (make sure you are in the project root,
not the backend folder) and run:

```
npm install
npm run dev
```

Open the address shown (usually http://localhost:5173), log in with the
admin account you created, and you are ready.

---

## Daily use (after the first setup)

1. Start XAMPP MySQL.
2. `npm start` inside `backend`.
3. `npm run dev` in the project root.
4. Log in and manage your academy.

---

## Backing up / restoring the database

**Backup:** in phpMyAdmin select the `lda_ms` database → **Export** →
**Quick** → **Go**. Save the `.sql` file to a pen drive or cloud storage.

**Restore:** phpMyAdmin → **Import** → choose your saved `.sql` file → **Go**.

---

## Making changes with VS Code

- **Frontend pages** live in `src/pages/` - one file per module
  (e.g. `Students.jsx`). Save the file and the browser updates instantly.
- **Backend logic** lives in `backend/controllers/`. After editing, restart
  the backend: press `Ctrl + C` in its terminal and run `npm start` again.
- **Course list defaults, fees and categories** can be changed directly in
  phpMyAdmin or in the corresponding controller file.
- After any change to the frontend, run `npm run build` in the project root
  to check it compiles cleanly.

---

## Security summary

- Passwords hashed with bcrypt; JWT tokens protect every admin route.
- All SQL uses prepared statements (protection against SQL injection).
- Server-side validation on every create/update endpoint.
- The frontend never sees database credentials - they live in `backend/.env`.
- Over-payments and duplicate attendance/IDs are blocked server-side.
- `.env` is git-ignored; never commit or share it.

---

## Notes for the OJT report / viva

- Seven sidebar modules: Students, Courses, Batches & Lectures, Academy
  Attendance, Study Room, Fees, Notice Board (+ Dashboard).
- Student IDs (STU0001...) and receipt numbers (RCPT00001...) are generated
  inside a database transaction, so duplicates are impossible even if two
  requests arrive together.
- Pending Fees = Total Fees − Total Payments, always computed from records.
- Study room attendance stores entry and exit times and prevents two entries
  for the same student on the same day.
