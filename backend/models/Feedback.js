const mongoose = require('mongoose');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CATEGORIES = ['General', 'Dishes', 'Website', 'Suggestion'];

const feedbackSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name must be at most 60 characters'],
    },
    email: {
      type: String,
      required: [true, 'email is required'],
      trim: true,
      lowercase: true,
      maxlength: [254, 'Email is too long'],
      match: [EMAIL_RE, 'Please enter a valid email'],
    },
    rating: {
      type: Number,
      required: [true, 'rating is required'],
      min: [1, 'Rating must be between 1 and 5'],
      max: [5, 'Rating must be between 1 and 5'],
      validate: { validator: Number.isInteger, message: 'Rating must be a whole number' },
    },
    message: {
      type: String,
      required: [true, 'message is required'],
      trim: true,
      minlength: [5, 'Message must be at least 5 characters'],
      maxlength: [500, 'Message must be at most 500 characters'],
    },
    category: {
      type: String,
      enum: { values: CATEGORIES, message: 'Invalid category: {VALUE}' },
      default: 'General',
    },
  },
  { timestamps: true }
);

feedbackSchema.index({ createdAt: -1 });

const Feedback = mongoose.model('Feedback', feedbackSchema);

module.exports = Feedback;
module.exports.CATEGORIES = CATEGORIES;
