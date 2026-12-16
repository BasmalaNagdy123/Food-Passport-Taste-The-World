const mongoose = require('mongoose');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name must be at most 60 characters'],
    },
    // Same e-mail the Stamp model uses as userId (stored lowercase)
    email: {
      type: String,
      required: [true, 'email is required'],
      trim: true,
      lowercase: true,
      unique: true,
      maxlength: [254, 'Email is too long'],
      match: [EMAIL_RE, 'Please enter a valid email'],
    },
    // Permissions: normal users collect stamps; admins can also manage dishes.
    // Never taken from the request body. Signup gives 'admin' only to e-mails in ADMIN_EMAILS.
    role: {
      type: String,
      enum: { values: ['user', 'admin'], message: 'role must be user or admin' },
      default: 'user',
    },
    // "scrypt$<salt>$<hash>" - the real password is never stored
    passwordHash: {
      type: String,
      required: [true, 'passwordHash is required'],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
