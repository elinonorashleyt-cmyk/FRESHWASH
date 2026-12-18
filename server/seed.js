import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { db } from './db.js';

const username = process.env.ADMIN_USERNAME || 'admin';
const password = process.env.ADMIN_PASSWORD || 'ChangeMe123!';
const name = process.env.ADMIN_NAME || 'FreshWash Administrator';
const exists = db.prepare('SELECT id FROM users WHERE username=?').get(username);
if (!exists) {
  const hash = await bcrypt.hash(password, 12);
  db.prepare("INSERT INTO users (full_name,username,password_hash,role) VALUES (?,?,?,'admin')").run(name, username, hash);
  console.log(`Administrator created: ${username}`);
} else {
  console.log(`Administrator already exists: ${username}`);
}
const riderUsername = process.env.RIDER_USERNAME || 'rider';
const riderPassword = process.env.RIDER_PASSWORD || 'Rider123!';
const riderName = process.env.RIDER_NAME || 'FreshWash Delivery Rider';
if (!db.prepare('SELECT id FROM users WHERE username=?').get(riderUsername)) {
  const riderHash = await bcrypt.hash(riderPassword, 12);
  db.prepare("INSERT INTO users(full_name,username,password_hash,role) VALUES(?,?,?,'rider')").run(riderName,riderUsername,riderHash);
  console.log(`Sample delivery rider created: ${riderUsername}`);
}
console.log('Seed completed. Change the sample administrator password before using the system.');
db.close();
