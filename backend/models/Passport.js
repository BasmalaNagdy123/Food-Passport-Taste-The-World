const mongoose = require('mongoose');


const RANKS = [
  { min: 0, name: 'Tourist' },
  { min: 25, name: 'Explorer' },
  { min: 50, name: 'Foodie' },
  { min: 80, name: 'World Traveler' },
];
const RANK_NAMES = RANKS.map((r) => r.name);


const passportSchema = new mongoose.Schema(
  {
    
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId is required'],
      unique: true,
    },
    
    passportNumber: {
      type: String,
      required: [true, 'passportNumber is required'],
      unique: true,
    },
    
    homeCountry: { type: String, trim: true, default: '', maxlength: [60, 'Home country must be at most 60 characters'] },
    bio: { type: String, trim: true, default: '', maxlength: [300, 'Bio must be at most 300 characters'] },
    
    rank: { type: String, enum: RANK_NAMES, default: RANK_NAMES[0] },
    totalStamps: { type: Number, default: 0, min: 0 },
    countriesDiscovered: { type: Number, default: 0, min: 0 },
    progress: { type: Number, default: 0, min: 0, max: 100 }, 
    issuedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const Passport = mongoose.model('Passport', passportSchema);

module.exports = Passport;
module.exports.RANKS = RANKS;
