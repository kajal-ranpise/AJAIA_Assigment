import bcrypt from 'bcryptjs';
import User from './models/User.js';
import Document from './models/Document.js';

export const DEMO_PASSWORD = 'password123';
const DEMO_USERS = [
  { name: 'Alice Johnson', email: 'alice@example.com' },
  { name: 'Bob Smith', email: 'bob@example.com' },
  { name: 'Carol Lee', email: 'carol@example.com' },
];

export async function seedDemoData() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const created = {};
  for (const u of DEMO_USERS) {
    let user = await User.findOne({ email: u.email });
    if (!user) {
      user = await User.create({ ...u, passwordHash });
      created[u.email] = user;
    }
  }
  const alice = created['alice@example.com'];
  const bob = await User.findOne({ email: 'bob@example.com' });
  if (alice && bob) {
    await Document.create({
      title: 'Welcome to Docs',
      owner: alice._id,
      sharedWith: [{ user: bob._id, role: 'editor' }],
      content:
        '<h1>Welcome to Docs</h1><p>This document is owned by <strong>Alice</strong> and shared with <strong>Bob</strong> as an editor.</p><ul><li>Try <em>bold</em>, <u>underline</u> and headings</li><li>Share documents from the Share button</li></ul>',
    });
  }
  console.log('Demo users ready (password: %s)', DEMO_PASSWORD);
}
