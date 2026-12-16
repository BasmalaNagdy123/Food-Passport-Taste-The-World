// Usage: npm run seed
// Safe to run many times: dishes are matched by name and only inserted if missing,
// so no duplicates are created and edits made from the Manage page are not overwritten.
require('dotenv').config();
const mongoose = require('mongoose');
const Dish = require('./models/Dish');
const Feedback = require('./models/Feedback');
const dishes = require('./data');
const feedbackItems = require('./feedbackData');

const MONTH_MS = 30 * 24 * 60 * 60 * 1000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/food-passport';

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    console.log('Connected to MongoDB');

    const result = await Dish.bulkWrite(
      dishes.map((dish) => ({
        updateOne: {
          filter: { name: dish.name },
          update: { $setOnInsert: dish },
          upsert: true,
        },
      }))
    );

    const total = await Dish.countDocuments();
    console.log(`Seed finished: ${result.upsertedCount} added, ${dishes.length - result.upsertedCount} already existed.`);
    console.log(`Dishes in database: ${total}`);

    let feedbackAdded = 0;
    for (const { monthsAgo, ...item } of feedbackItems) {
      const createdAt = new Date(Date.now() - monthsAgo * MONTH_MS);
      const saved = await Feedback.updateOne(
        { email: item.email },
        { $setOnInsert: { ...item, createdAt, updatedAt: createdAt } },
        { upsert: true, timestamps: false }
      );
      if (saved.upsertedCount) feedbackAdded += 1;
    }
    console.log(`Feedback: ${feedbackAdded} added, ${feedbackItems.length - feedbackAdded} already existed.`);
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
