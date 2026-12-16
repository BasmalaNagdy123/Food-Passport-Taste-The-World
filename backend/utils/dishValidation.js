const { ApiError, isValidObjectId } = require('./apiUtils');
const { SPICE_LEVELS, DIFFICULTIES } = require('../models/Dish');

// Only these fields can be written by the client.
// Anything else (_id, createdAt, __v, ...) is silently ignored.
const ALLOWED_FIELDS = [
  'name', 'cuisine', 'country', 'description', 'image', 'ingredients',
  'category', 'spiceLevel', 'difficulty', 'vegetarian', 'prepTime', 'rating',
];
const REQUIRED_FIELDS = ['name', 'cuisine', 'country', 'description'];

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isBlank = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

function validateDishPayload(body, mode = 'create') {
  if (!isPlainObject(body)) {
    throw new ApiError(400, 'Request body must be a JSON object');
  }

  const errors = [];
  const clean = {};
  const has = (f) => Object.prototype.hasOwnProperty.call(body, f);

  // 1) Required fields
  for (const f of REQUIRED_FIELDS) {
    if (mode === 'create' && (!has(f) || isBlank(body[f]))) {
      errors.push(`${f} is required`);
    } else if (mode === 'update' && has(f) && isBlank(body[f])) {
      errors.push(`${f} cannot be empty`);
    }
  }

  // 2) Strings with length limits
  const stringRules = {
    name: { min: 2, max: 100 },
    cuisine: { min: 1, max: 50 },
    country: { min: 1, max: 60 },
    description: { min: 1, max: 1000 },
    category: { min: 0, max: 60 },
    image: { min: 0, max: 300 },
  };
  for (const [f, { min, max }] of Object.entries(stringRules)) {
    if (!has(f) || body[f] === undefined || body[f] === null) continue;
    if (typeof body[f] !== 'string') {
      errors.push(`${f} must be a string`);
      continue;
    }
    const v = body[f].trim();
    if (v === '') {
      // required fields were already reported above; optional ones are just cleared
      if (!REQUIRED_FIELDS.includes(f)) clean[f] = '';
      continue;
    }
    if (v.length < min) errors.push(`${f} must be at least ${min} characters`);
    else if (v.length > max) errors.push(`${f} must be at most ${max} characters`);
    else clean[f] = v;
  }
  if (typeof clean.cuisine === 'string') clean.cuisine = clean.cuisine.toLowerCase();

  // 3) Enums
  const enums = { spiceLevel: SPICE_LEVELS, difficulty: DIFFICULTIES };
  for (const [f, allowed] of Object.entries(enums)) {
    if (!has(f) || body[f] === null || body[f] === '') continue;
    // accept any letter case ("hot" -> "Hot")
    const match = typeof body[f] === 'string' && allowed.find((a) => a.toLowerCase() === body[f].trim().toLowerCase());
    if (!match) errors.push(`${f} must be one of: ${allowed.join(', ')}`);
    else clean[f] = match;
  }

  // 4) Boolean (real booleans only: "yes", 1, "true" are rejected)
  if (has('vegetarian') && body.vegetarian !== null) {
    if (typeof body.vegetarian !== 'boolean') errors.push('vegetarian must be true or false');
    else clean.vegetarian = body.vegetarian;
  }

  // 5) Numbers (real numbers only, not numeric strings)
  if (has('prepTime') && body.prepTime !== null) {
    const n = body.prepTime;
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > 1440) {
      errors.push('prepTime must be a whole number of minutes between 1 and 1440');
    } else clean.prepTime = n;
  }
  if (has('rating') && body.rating !== null) {
    const n = body.rating;
    if (typeof n !== 'number' || !Number.isFinite(n) || n < 0 || n > 5) {
      errors.push('rating must be a number between 0 and 5');
    } else clean.rating = n;
  }

  // 6) Ingredients: array of non-empty strings
  if (has('ingredients') && body.ingredients !== null) {
    const arr = body.ingredients;
    if (!Array.isArray(arr) || arr.some((i) => typeof i !== 'string')) {
      errors.push('ingredients must be an array of strings');
    } else if (arr.length > 50) {
      errors.push('ingredients can have at most 50 items');
    } else {
      clean.ingredients = arr.map((i) => i.trim()).filter(Boolean);
    }
  }

  if (errors.length) throw new ApiError(400, errors.join('; '));

  // Keep only whitelisted fields (already the case: `clean` is built field by field)
  if (mode === 'update' && Object.keys(clean).length === 0) {
    throw new ApiError(400, `No valid fields to update. Allowed fields: ${ALLOWED_FIELDS.join(', ')}`);
  }
  return clean;
}

module.exports = { validateDishPayload, ALLOWED_FIELDS, REQUIRED_FIELDS, isValidObjectId };
