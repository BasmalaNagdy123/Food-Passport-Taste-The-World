const mongoose = require('mongoose');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const stampSchema = new mongoose.Schema(
  {
    // The dish the user tried 
    dishId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dish',
      required: [true, 'dishId is required'],
    },
    // The user who collected the stamp. For now = the user's e-mail
    userId: {
      type: String,
      required: [true, 'userId is required'],
      trim: true,
      lowercase: true,
      match: [EMAIL_RE, 'userId must be a valid e-mail'],
    },
    // When the user tried the dish
    date: {
      type: Date,
      default: Date.now,
      validate: {
        validator: (v) => v.getTime() <= Date.now() + 60 * 1000, // 1 min clock tolerance
        message: 'date cannot be in the future',
      },
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Notes must be at most 500 characters'],
    },
    rating: {
      type: Number,
      required: [true, 'rating is required'],
      min: [1, 'Rating must be between 1 and 5'],
      max: [5, 'Rating must be between 1 and 5'],
      validate: { validator: Number.isInteger, message: 'Rating must be a whole number' },
    },
    wouldTryAgain: { type: Boolean },
  },
  { timestamps: true }
);

// Fast lookups: "my stamps" and "stamps of one dish"
stampSchema.index({ userId: 1, dishId: 1 }, { unique: true });

module.exports = mongoose.model('Stamp', stampSchema);