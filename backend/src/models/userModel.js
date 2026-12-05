import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
      index: true,
    },
    phone: {
      type: String,
      default: '',
      trim: true,
    },
    bio: {
      type: String,
      default: '',
      trim: true,
    },
    avatar: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
  },
  { timestamps: true },
);

userSchema.index({ createdAt: -1 });
userSchema.index({ role: 1, createdAt: -1 });
userSchema.index({ name: 'text', email: 'text' });

export const User = mongoose.models.User ?? mongoose.model('User', userSchema);

export async function findUserByEmail(email) {
  return User.findOne({ email }).lean();
}

export async function findUserById(id) {
  if (!mongoose.isValidObjectId(id)) {
    return null;
  }
  return User.findById(id).lean();
}

export async function createUser({ name, email, passwordHash }) {
  return User.create({ name, email, passwordHash });
}
