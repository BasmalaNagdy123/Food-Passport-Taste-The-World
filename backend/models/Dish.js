const mongoose = require('mongoose');

const SPICE_LEVELS = ['Mild', 'Medium', 'Hot'];
const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

const dishSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Dish name is required'],
      trim: true,
      minlength: [2, 'Dish name must be at least 2 characters'],
      maxlength: [100, 'Dish name must be at most 100 characters'],
    },
    // Lowercase key used by the Phase 1 pages: asian | italian | mexican | egyptian ...
    cuisine: {
      type: String,
      required: [true, 'Cuisine is required'],
      trim: true,
      lowercase: true,
    },
    country: {
      type: String,
      required: [true, 'Country is required'],
      trim: true,
    },
    // Optional extra (Phase 1 had no category): free text, e.g. "Dessert"
    category: { type: String, trim: true },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [1000, 'Description must be at most 1000 characters'],
    },
    image: { type: String, trim: true, default: '' },
    ingredients: { type: [String], default: [] },
    spiceLevel: {
      type: String,
      enum: { values: SPICE_LEVELS, message: 'Invalid spice level: {VALUE}' },
    },
    difficulty: {
      type: String,
      enum: { values: DIFFICULTIES, message: 'Invalid difficulty: {VALUE}' },
    },
    vegetarian: { type: Boolean },
    prepTime: {
      type: Number,
      min: [1, 'Prep time must be at least 1 minute'],
    }, // minutes
    rating: {
      type: Number,
      min: [0, 'Rating cannot be below 0'],
      max: [5, 'Rating cannot be above 5'],
    },
  },
  { timestamps: true }
);

// Speeds up the search/filter queries used by GET /api/dishes
dishSchema.index({ name: 1 });
dishSchema.index({ cuisine: 1, category: 1 });

const Dish = mongoose.model('Dish', dishSchema);

module.exports = Dish;
module.exports.SPICE_LEVELS = SPICE_LEVELS;
module.exports.DIFFICULTIES = DIFFICULTIES;
