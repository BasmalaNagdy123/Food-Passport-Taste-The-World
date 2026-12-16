require('dotenv').config();
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const Dish = require('./models/Dish');
const Stamp = require('./models/Stamp');
const User = require('./models/User');
const Passport = require('./models/Passport');
const Feedback = require('./models/Feedback');
const { identifyUser, requireUser, requireAdmin } = require('./middleware/auth');
const { validateDishPayload } = require('./utils/dishValidation');
const { validatePassportPayload } = require('./utils/passportValidation');
const { validateFeedbackPayload } = require('./utils/feedbackValidation');
const { validateSignup, validateLogin } = require('./utils/authValidation');
const { hashPassword, verifyPassword, DUMMY_HASH, setSessionCookie, clearSessionCookie } = require('./utils/auth');
const {
  ApiError,
  sendSuccess,
  sendError,
  validateObjectId,
  isValidObjectId,
  asyncHandler,
  escapeRegex,
  toStringList,
} = require('./utils/apiUtils');

const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/food-passport';
const app = express();

/* Middleware */

app.use(cors());
app.use(express.json());
// Serve the Phase 1 pages (frontend/) from the same server
app.use(express.static(path.join(__dirname, '..', 'frontend')));
// Every API request: find out who is logged in (sets req.user when the session cookie is valid)
app.use('/api', identifyUser);

/* Authentication routes */
/* /api/auth/signup | login | logout | me */

// Login = a signed, HttpOnly cookie ("passport_session") that the browser sends by itself.
// Passwords are stored only as scrypt hashes. See utils/auth.js.
const publicUser = (u) => ({ _id: u._id, name: u.name, email: u.email, role: u.role });
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);

// Very small brute-force protection: 10 failed logins per e-mail + IP every 15 minutes.
const FAILED_LOGINS = new Map();
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILS = 10;
function loginKey(req, email) {
  return `${req.ip}|${email}`;
}
function isLoginBlocked(key) {
  const entry = FAILED_LOGINS.get(key);
  if (!entry) return false;
  if (entry.resetAt < Date.now()) {
    FAILED_LOGINS.delete(key);
    return false;
  }
  return entry.count >= LOGIN_MAX_FAILS;
}
function addLoginFailure(key) {
  const entry = FAILED_LOGINS.get(key);
  if (!entry || entry.resetAt < Date.now()) FAILED_LOGINS.set(key, { count: 1, resetAt: Date.now() + LOGIN_WINDOW_MS });
  else entry.count += 1;
}

// POST /api/auth/signup   body: { name, email, password }
//   201 created + logged in | 400 bad data (with "field") | 409 e-mail already used
app.post(
  '/api/auth/signup',
  asyncHandler(async (req, res) => {
    const { name, email, password } = validateSignup(req.body);
    if (await User.exists({ email })) {
      const err = new ApiError(409, 'This email is already registered. Please log in.');
      err.field = 'email';
      throw err;
    }
    const passwordHash = await hashPassword(password);
    const role = ADMIN_EMAILS.includes(email) ? 'admin' : 'user';
    const user = await User.create({ name, email, passwordHash, role }).catch((e) => {
      if (e.code === 11000) {
        const err = new ApiError(409, 'This email is already registered. Please log in.');
        err.field = 'email';
        throw err;
      }
      throw e;
    });
    setSessionCookie(res, user._id);
    sendSuccess(res, { user: publicUser(user) }, 201);
  })
);

// POST /api/auth/login   body: { email, password }
//   200 logged in | 400 bad data | 401 wrong e-mail or password | 429 too many tries
app.post(
  '/api/auth/login',
  asyncHandler(async (req, res) => {
    const { email, password } = validateLogin(req.body);
    const key = loginKey(req, email);
    if (isLoginBlocked(key)) throw new ApiError(429, 'Too many failed attempts. Please try again in a few minutes.');

    const user = await User.findOne({ email });
    // Always check a hash, even for an unknown e-mail, so both failures look the same.
    const ok = await verifyPassword(password, user ? user.passwordHash : DUMMY_HASH);
    if (!user || !ok) {
      addLoginFailure(key);
      const err = new ApiError(401, 'Incorrect email or password.');
      err.field = 'password';
      throw err;
    }
    FAILED_LOGINS.delete(key);
    setSessionCookie(res, user._id);
    sendSuccess(res, { user: publicUser(user) });
  })
);

// POST /api/auth/logout  -> 200 (also when nobody was logged in)
app.post('/api/auth/logout', (req, res) => {
  clearSessionCookie(res);
  sendSuccess(res, { loggedOut: true });
});

// GET /api/auth/me  -> the logged-in user | 401 not logged in
app.get('/api/auth/me', requireUser, (req, res) => {
  sendSuccess(res, { user: { _id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role } });
});

/* Dish GET routes */

// GET /api/dishes
//   ?search=koshary            name contains text (case-insensitive)
//   ?cuisine=Egyptian          exact (case-insensitive); "Egyptian,Italian" = either
//   ?category= &country= &spiceLevel= &difficulty=   same behaviour as cuisine
//   ?vegetarian=true|false
//   ?exclude=<id>              leave one dish out (for Related Dishes)
//   ?limit=6                   max number of results (1-100)
//   ?sort=name|-name|rating|-rating|prepTime|-prepTime|newest
// All filters can be combined in the same request.
const SORTS = {
  name: { name: 1 },
  '-name': { name: -1 },
  rating: { rating: 1 },
  '-rating': { rating: -1 },
  prepTime: { prepTime: 1 },
  '-prepTime': { prepTime: -1 },
  newest: { createdAt: -1 },
};
const EXACT_FILTERS = ['cuisine', 'category', 'country', 'spiceLevel', 'difficulty'];

app.get(
  '/api/dishes',
  asyncHandler(async (req, res) => {
    const { search, vegetarian, exclude, limit, sort } = req.query;
    const filter = {};

    // Search by dish name
    if (search !== undefined) {
      if (typeof search !== 'string') throw new ApiError(400, 'Invalid value for "search"');
      if (search.trim()) filter.name = { $regex: escapeRegex(search.trim()), $options: 'i' };
    }

    // Exact (case-insensitive) filters, one or several values each
    for (const field of EXACT_FILTERS) {
      if (req.query[field] === undefined) continue;
      const values = toStringList(req.query[field], field);
      if (values.length) {
        filter[field] = { $in: values.map((v) => new RegExp(`^${escapeRegex(v)}$`, 'i')) };
      }
    }

    // Boolean filter
    if (vegetarian !== undefined) {
      if (vegetarian !== 'true' && vegetarian !== 'false') {
        throw new ApiError(400, 'vegetarian must be "true" or "false"');
      }
      filter.vegetarian = vegetarian === 'true';
    }

    // Exclude one dish (Related Dishes)
    if (exclude !== undefined) {
      if (typeof exclude !== 'string' || !/^[0-9a-fA-F]{24}$/.test(exclude)) {
        throw new ApiError(400, `Invalid exclude: "${exclude}" is not a valid ID`);
      }
      filter._id = { $ne: exclude };
    }

    // Sorting (whitelisted)
    let sortBy = SORTS.name;
    if (sort !== undefined) {
      if (typeof sort !== 'string' || !SORTS[sort]) {
        throw new ApiError(400, `Invalid sort. Allowed: ${Object.keys(SORTS).join(', ')}`);
      }
      sortBy = SORTS[sort];
    }

    // Limit
    let query = Dish.find(filter).sort(sortBy);
    if (limit !== undefined) {
      const n = Number(limit);
      if (!Number.isInteger(n) || n < 1 || n > 100) {
        throw new ApiError(400, 'limit must be a whole number between 1 and 100');
      }
      query = query.limit(n);
    }

    const dishes = await query.lean();
    sendSuccess(res, dishes, 200, { count: dishes.length });
  })
);

// GET /api/dishes/filters  -> available values for the filter dropdowns
// (must be declared BEFORE /api/dishes/:id)
app.get(
  '/api/dishes/filters',
  asyncHandler(async (req, res) => {
    const [cuisines, categories, countries, spiceLevels, difficulties] = await Promise.all([
      Dish.distinct('cuisine'),
      Dish.distinct('category'),
      Dish.distinct('country'),
      Dish.distinct('spiceLevel'),
      Dish.distinct('difficulty'),
    ]);
    const sorted = (arr) => arr.sort((a, b) => a.localeCompare(b));
    sendSuccess(res, {
      cuisines: sorted(cuisines),
      categories: sorted(categories),
      countries: sorted(countries),
      spiceLevels: sorted(spiceLevels),
      difficulties: sorted(difficulties),
    });
  })
);

// GET /api/dishes/:id  -> 400 invalid id, 404 not found
app.get(
  '/api/dishes/:id',
  validateObjectId('id'),
  asyncHandler(async (req, res) => {
    const dish = await Dish.findById(req.params.id).lean();
    if (!dish) throw new ApiError(404, 'Dish not found');
    sendSuccess(res, dish);
  })
);

/* Dish write routes (POST / PUT / DELETE)  -> ; admin only */


app.post(
  '/api/dishes',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const data = validateDishPayload(req.body, 'create');
    const dish = await Dish.create(data);
    sendSuccess(res, dish, 201);
  })
);

app.put(
  '/api/dishes/:id',
  requireAdmin,
  validateObjectId('id'),
  asyncHandler(async (req, res) => {
    const data = validateDishPayload(req.body, 'update');
    const dish = await Dish.findByIdAndUpdate(req.params.id, { $set: data }, {
      new: true,
      runValidators: true,
    }).lean();
    if (!dish) throw new ApiError(404, 'Dish not found');
    sendSuccess(res, dish);
  })
);

app.delete(
  '/api/dishes/:id',
  requireAdmin,
  validateObjectId('id'),
  asyncHandler(async (req, res) => {
    const dish = await Dish.findByIdAndDelete(req.params.id).lean();
    if (!dish) throw new ApiError(404, 'Dish not found');
    await Stamp.deleteMany({ dishId: dish._id });
    sendSuccess(res, dish);
  })
);


/* Stamp routes */

// A stamp = "this user tried this dish". Each user can collect a dish's stamp once.
// The user always comes from req.user (never from the body), so nobody can
// create or read stamps in someone else's name.

const STAMP_POPULATE = 'name country cuisine image';

/** Checks and cleans the body of POST /api/stamps. Throws ApiError(400). */
function validateStampPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a JSON object');
  }
  const { dishId, rating, notes, wouldTryAgain, date } = body;
  const data = {};

  if (dishId === undefined || dishId === null || dishId === '') throw new ApiError(400, 'dishId is required');
  if (!isValidObjectId(dishId)) throw new ApiError(400, `Invalid dishId: "${dishId}" is not a valid ID`);
  data.dishId = dishId;

  if (rating === undefined || rating === null || rating === '') throw new ApiError(400, 'rating is required');
  if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new ApiError(400, 'rating must be a whole number between 1 and 5');
  }
  data.rating = rating;

  if (notes !== undefined && notes !== null) {
    if (typeof notes !== 'string') throw new ApiError(400, 'notes must be text');
    if (notes.trim().length > 500) throw new ApiError(400, 'notes must be at most 500 characters');
    data.notes = notes;
  }

  if (wouldTryAgain !== undefined && wouldTryAgain !== null) {
    if (typeof wouldTryAgain !== 'boolean') throw new ApiError(400, 'wouldTryAgain must be true or false');
    data.wouldTryAgain = wouldTryAgain;
  }

  if (date !== undefined && date !== null && date !== '') {
    const d = new Date(date);
    if (typeof date === 'boolean' || Number.isNaN(d.getTime())) throw new ApiError(400, 'date is not a valid date');
    if (d.getTime() > Date.now() + 60 * 1000) throw new ApiError(400, 'date cannot be in the future');
    data.date = d;
  }
  return data;
}

/** populate() gives dishId = null when the dish was deleted -> hide those stamps. */
function formatStamps(stamps) {
  return stamps
    .filter((s) => s.dishId)
    .map((s) => ({ ...s, dishId: s.dishId._id, dish: s.dishId }));
}

// POST /api/stamps  (logged-in user)
//   400 bad data | 401 not logged in | 404 dish not found | 409 already collected
app.post(
  '/api/stamps',
  requireUser,
  asyncHandler(async (req, res) => {
    const data = validateStampPayload(req.body);
    const dish = await Dish.findById(data.dishId).select('_id').lean();
    if (!dish) throw new ApiError(404, 'Dish not found');
    const stamp = await Stamp.create({ ...data, userId: req.user.email }).catch((err) => {
      if (err.code === 11000) throw new ApiError(409, 'You already collected this stamp');
      throw err;
    });
    sendSuccess(res, stamp, 201);
  })
);

// GET /api/stamps  (admin only)  -> every stamp.  Optional: ?userId=<email>  ?dishId=<id>
app.get(
  '/api/stamps',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { userId, dishId } = req.query;
    const filter = {};
    if (userId !== undefined) {
      if (typeof userId !== 'string') throw new ApiError(400, 'Invalid value for "userId"');
      if (userId.trim()) filter.userId = userId.trim().toLowerCase();
    }
    if (dishId !== undefined) {
      if (!isValidObjectId(dishId)) throw new ApiError(400, `Invalid dishId: "${dishId}" is not a valid ID`);
      filter.dishId = dishId;
    }
    const raw = await Stamp.find(filter).sort({ date: -1 }).populate('dishId', STAMP_POPULATE).lean();
    const stamps = formatStamps(raw);
    sendSuccess(res, stamps, 200, { count: stamps.length });
  })
);

// GET /api/stamps/me  (logged-in user)  -> only the caller's stamps.  Optional: ?dishId=<id>
app.get(
  '/api/stamps/me',
  requireUser,
  asyncHandler(async (req, res) => {
    const { dishId } = req.query;
    const filter = { userId: req.user.email };
    if (dishId !== undefined) {
      if (!isValidObjectId(dishId)) throw new ApiError(400, `Invalid dishId: "${dishId}" is not a valid ID`);
      filter.dishId = dishId;
    }
    const raw = await Stamp.find(filter).sort({ date: -1 }).populate('dishId', STAMP_POPULATE).lean();
    const stamps = formatStamps(raw);
    sendSuccess(res, stamps, 200, { count: stamps.length });
  })
);


/* Passport routes */

async function computePassportStats(email) {
  const [dishes, stamps] = await Promise.all([
    Dish.find().select('country').lean(),
    Stamp.find({ userId: email }).select('dishId').lean(),
  ]);
  const countryByDish = new Map(dishes.map((d) => [String(d._id), d.country]));
  const collected = new Set(stamps.map((s) => String(s.dishId)).filter((id) => countryByDish.has(id)));
  const countries = new Set([...collected].map((id) => countryByDish.get(id)));
  const progress = dishes.length ? Math.round((collected.size / dishes.length) * 100) : 0;
  const rank = Passport.RANKS.filter((r) => progress >= r.min).pop().name;
  return { totalStamps: collected.size, countriesDiscovered: countries.size, progress, rank };
}

const formatPassport = (p, owner) => ({ ...p, owner: { _id: owner._id || owner.id, name: owner.name } });

app.get(
  '/api/passport',
  requireUser,
  asyncHandler(async (req, res) => {
    const stats = await computePassportStats(req.user.email);
    const passport = await Passport.findOneAndUpdate({ userId: req.user.id }, { $set: stats }, { new: true }).lean();
    if (!passport) throw new ApiError(404, 'You do not have a passport yet. Create one with POST /api/passport');
    sendSuccess(res, formatPassport(passport, req.user));
  })
);

app.post(
  '/api/passport',
  requireUser,
  asyncHandler(async (req, res) => {
    const data = validatePassportPayload(req.body, 'create');
    const stats = await computePassportStats(req.user.email);
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const doc = await Passport.create({
          ...data,
          ...stats,
          userId: req.user.id,
          passportNumber: `FP-${crypto.randomInt(100000, 1000000)}`,
        });
        return sendSuccess(res, formatPassport(doc.toObject(), req.user), 201);
      } catch (err) {
        if (err.code !== 11000) throw err;
        if (err.keyPattern && err.keyPattern.userId) throw new ApiError(409, 'You already have a passport');
      }
    }
    throw new ApiError(500, 'Could not generate a passport number, please try again');
  })
);

app.put(
  '/api/passport',
  requireUser,
  asyncHandler(async (req, res) => {
    const data = validatePassportPayload(req.body, 'update');
    const passport = await Passport.findOneAndUpdate({ userId: req.user.id }, { $set: data }, {
      new: true,
      runValidators: true,
    }).lean();
    if (!passport) throw new ApiError(404, 'You do not have a passport yet. Create one with POST /api/passport');
    sendSuccess(res, formatPassport(passport, req.user));
  })
);

app.get(
  '/api/passport/:id',
  requireUser,
  validateObjectId('id'),
  asyncHandler(async (req, res) => {
    const passport = await Passport.findById(req.params.id).lean();
    if (!passport) throw new ApiError(404, 'Passport not found');
    const isOwner = String(passport.userId) === req.user.id;
    if (!isOwner && req.user.role !== 'admin') throw new ApiError(403, 'You can only view your own passport');
    const owner = isOwner ? req.user : await User.findById(passport.userId).select('name').lean();
    sendSuccess(res, formatPassport(passport, owner || { name: 'Unknown' }));
  })
);

app.get(
  '/api/feedback',
  asyncHandler(async (req, res) => {
    const { category, rating, limit } = req.query;
    const filter = {};

    if (category !== undefined) {
      if (typeof category !== 'string' || !Feedback.CATEGORIES.includes(category)) {
        throw new ApiError(400, `category must be one of: ${Feedback.CATEGORIES.join(', ')}`);
      }
      filter.category = category;
    }

    if (rating !== undefined) {
      const r = Number(rating);
      if (!Number.isInteger(r) || r < 1 || r > 5) throw new ApiError(400, 'rating must be a whole number between 1 and 5');
      filter.rating = r;
    }

    let query = Feedback.find(filter).select('-email').sort({ createdAt: -1 });
    if (limit !== undefined) {
      const n = Number(limit);
      if (!Number.isInteger(n) || n < 1 || n > 100) {
        throw new ApiError(400, 'limit must be a whole number between 1 and 100');
      }
      query = query.limit(n);
    }

    const items = await query.lean();
    sendSuccess(res, items, 200, { count: items.length });
  })
);

app.post(
  '/api/feedback',
  asyncHandler(async (req, res) => {
    const data = validateFeedbackPayload(req.body, Feedback.CATEGORIES);
    const created = await Feedback.create(data);
    const { email, ...publicFeedback } = created.toObject();
    sendSuccess(res, publicFeedback, 201);
  })
);

/* 404 + error handling */
app.use('/api', (req, res) => sendError(res, 404, `Route not found: ${req.method} ${req.originalUrl}`));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof ApiError) return sendError(res, err.status, err.message, err.field ? { field: err.field } : {});
  if (err.type === 'entity.parse.failed') return sendError(res, 400, 'Invalid JSON body');
  if (err.name === 'ValidationError') return sendError(res, 400, Object.values(err.errors).map((e) => e.message).join(', '));
  if (err.name === 'CastError') return sendError(res, 400, `Invalid value for "${err.path}"`);
  console.error(err);
  sendError(res, 500, 'Internal server error');
});

/* Start: connect to MongoDB first, then listen */
async function start() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    console.log('Connected to MongoDB');
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  } catch (err) {
    console.error('Could not connect to MongoDB:', err.message);
    console.error('Make sure MongoDB is running and MONGODB_URI in backend/.env is correct.');
    process.exit(1);
  }
}

mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'));

if (require.main === module) start();

module.exports = app;
