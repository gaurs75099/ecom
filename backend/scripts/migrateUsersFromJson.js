import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import { User } from '../src/models/userModel.js';

const USERS_FILE = fileURLToPath(new URL('../data/users.json', import.meta.url));

async function run() {
  let raw;
  try {
    raw = await readFile(USERS_FILE, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') {
      console.log('No users.json found');
      return;
    }
    throw error;
  }

  const users = JSON.parse(raw);
  await connectDB();

  let migrated = 0;
  let skipped = 0;

  for (const u of users) {
    const email = u.email.toLowerCase();
    const result = await User.updateOne(
      { email },
      {
        $setOnInsert: {
          name: u.name,
          email,
          passwordHash: u.passwordHash,
          createdAt: new Date(u.createdAt),
        },
      },
      { upsert: true, timestamps: false },
    );

    if (result.upsertedCount > 0) {
      migrated += 1;
    } else {
      skipped += 1;
    }
  }

  console.log(`Migrated ${migrated}, skipped ${skipped} (already existed)`);
}

try {
  await run();
} catch (error) {
  console.error('Migration failed:', error.message);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
