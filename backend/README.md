# Backend - Library & Defence Academy Management System

Express.js REST API for the academy. Runs on Node.js with XAMPP MySQL.

## Setup (first time)

1. Install [Node.js](https://nodejs.org) and [XAMPP](https://www.apachefriends.org) on your laptop.
2. Open the XAMPP Control Panel and click **Start** next to MySQL.
3. Open http://localhost/phpmyadmin, click the **Import** tab, choose
   `database.sql` from this folder and press **Go**. This creates the
   `lda_ms` database with all 12 tables and 4 sample courses.
4. In this `backend` folder, copy `.env.example` to `.env` and set your
   MySQL password (leave `DB_PASSWORD=` empty if root has no password,
   which is the XAMPP default).
5. Open a terminal in this folder and run:

   ```
   npm install
   npm run create-admin
   ```

   Enter your username, full name and a password (minimum 8 characters).
   The password is stored as a bcrypt hash, never as plain text.
6. Start the API:

   ```
   npm start
   ```

   It listens on http://localhost:5000.

## Daily use

- Start XAMPP MySQL, then run `npm start` in this folder.
- In the `frontend` folder run `npm run dev` and open the shown address.
- Log in with the admin username and password you created.

## Backing up / exporting the database

- In phpMyAdmin select the `lda_ms` database, click **Export**, choose
  **Quick** format and press **Go**. Save the `.sql` file somewhere safe.
- To restore, use the **Import** tab with that file.

## Notes

- All routes except `/api/auth/login` and `/api/health` require a login token.
- Passwords are hashed with bcrypt; all queries use prepared statements.
- Duplicate attendance (same student, type and date) is blocked by the
  database itself.
- Pending fees are always computed as `total_fees - total payments`.
