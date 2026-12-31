# Project memory

## Product intent & audience

- Library & Defence Academy Management System: full-stack app for a dual-facility academy (ground-floor lecture academy, first-floor study room library).
- Single-user system: one owner-administrator manages everything; no student-facing app, no book management, no online payments, no AI/analytics extras.
- Modules: dashboard, students, courses, batches/lectures, academy attendance, study room, fees, notices (7 sidebar options).
- Must be fully functional (real CRUD against MySQL), locally hosted on the owner's Windows laptop with XAMPP MySQL, independent of Bolt services; owner will maintain it in VS Code.

## Brand personality & voice

- Professional, clean, trustworthy — utility software for a non-technical academy owner.
- Simple, plain-language UI copy; confirmation messages on success, clear error messages for invalid operations.

## Visual design & UX direction

- Blue-and-white professional colour theme; modern dashboard statistic cards, clean tables and forms.
- Responsive sidebar navigation consistent across all pages; works on desktop, tablet, mobile.
- Easy-to-read typography, proper spacing and alignment; loading indicators during async operations.
- Printable simple payment receipts; searchable lists and attendance history throughout.
- Built with Vite + React, Tailwind CSS, lucide-react icons, `@/` path alias; hash-based routing with auth-protected pages.

## Decisions, constraints & rationale

- Stack: React (Vite) frontend + Node.js backend + MySQL (XAMPP). Backend and frontend run separately; preview cannot reach XAMPP MySQL, so it shows a "could not reach the server" message until run locally.
- 12-table schema (`backend/database.sql`): admins, students, courses, batches, enrollments, attendance, study_room_memberships, study_room_attendance, fees, payments, lectures, notices — with PKs, FKs, unique constraints, decimal money fields.
- Auto-generated unique Student IDs (STU0001, STU0002, …), never duplicated; categories: Army, Police, Study Room, Both.
- Pending fees always computed as total − payments; overpayment requires explicit validation.
- Duplicate attendance prevented per student/type/date; study room tracks entry/exit times; both academy-only and study-room-only students may use the study room.
- Security: bcrypt password hashing, protected routes, server-side validation, prepared statements, input sanitization, env variables; no credentials in frontend code or memory — admin account is created once via an admin-creation script, no seeded passwords.
- No fake data except 4 default courses; demo data optional and clearly labelled.
- Dashboard stats all computed from live DB records (student counts by category, today's attendance on both floors, fees collected/pending, today's lectures, latest notices).

## Open questions & assumptions

- Assuming single-admin scope remains adequate; multi-user roles not requested.
- Assumed Node.js + Express-style backend routes/controllers/middleware structure per the requested folder separation; confirm backend runtime version on the owner's machine.
- Backup/export procedure documented in README; assumes owner follows phpMyAdmin import flow.
- Pending: end-to-end local testing against the owner's XAMPP instance once deployed on their laptop.