// Secure first-admin creation script.
// Usage:  npm run create-admin
// It asks for a username, full name and password in the terminal and
// stores the password as a bcrypt hash. Run it once, then delete or
// ignore it - running it again with the same username updates nothing.
const readline = require('readline');
const bcrypt = require('bcryptjs');
const db = require('../config/db');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise((resolve) => rl.question(q, resolve));

async function main() {
  try {
    console.log('\n=== Library & Defence Academy - Create Admin ===\n');
    const username = (await ask('Username: ')).trim();
    const full_name = (await ask('Full name: ')).trim();
    const password = (await ask('Password (min 8 characters): ')).trim();

    if (!username || !full_name || !password) {
      console.log('All fields are required. Nothing was created.');
      process.exit(1);
    }
    if (password.length < 8) {
      console.log('Password must be at least 8 characters long. Nothing was created.');
      process.exit(1);
    }

    const password_hash = await bcrypt.hash(password, 10);
    const [existing] = await db.query('SELECT id FROM admins WHERE username = ?', [username]);
    if (existing.length > 0) {
      const overwrite = (await ask('An admin with this username already exists. Replace its password? (y/n): ')).trim().toLowerCase();
      if (overwrite === 'y') {
        await db.query('UPDATE admins SET full_name = ?, password_hash = ? WHERE id = ?', [full_name, password_hash, existing[0].id]);
        console.log('Admin password updated successfully.');
      } else {
        console.log('No changes were made.');
      }
    } else {
      await db.query('INSERT INTO admins (username, full_name, password_hash) VALUES (?,?,?)', [username, full_name, password_hash]);
      console.log(`Admin "${username}" created successfully. You can now log in.`);
    }
    process.exit(0);
  } catch (err) {
    console.error('Could not create the admin:', err.message);
    process.exit(1);
  } finally {
    rl.close();
  }
}

main();
