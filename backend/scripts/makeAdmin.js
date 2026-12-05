import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import { User } from '../src/models/userModel.js';

const emailArg = process.argv[2];
const roleArg = process.argv[3] ?? 'admin';

if (!emailArg || !['user', 'admin'].includes(roleArg)) {
  console.error('Usage: node scripts/makeAdmin.js <email> [user|admin]');
  process.exit(1);
}

const email = emailArg.trim().toLowerCase();

try {
  await connectDB();
  const result = await User.updateOne({ email }, { $set: { role: roleArg } });
  if (result.matchedCount === 0) {
    console.log(`User not found: ${email}`);
    process.exitCode = 1;
  } else {
    console.log(`Updated ${email} to role '${roleArg}' (modified: ${result.modifiedCount})`);
  }
} catch (error) {
  console.error('Failed to update role:', error.message);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
