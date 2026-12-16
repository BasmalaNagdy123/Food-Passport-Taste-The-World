const { ApiError } = require('./apiUtils');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function requiredText(value, field, min, max) {
  if (value === undefined || value === null || (typeof value === 'string' && !value.trim())) {
    throw new ApiError(400, `${field} is required`);
  }
  if (typeof value !== 'string') throw new ApiError(400, `${field} must be text`);
  const text = value.trim();
  if (text.length < min) throw new ApiError(400, `${field} must be at least ${min} characters`);
  if (text.length > max) throw new ApiError(400, `${field} must be at most ${max} characters`);
  return text;
}

function validateFeedbackPayload(body, categories) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a JSON object');
  }
  const { name, email, rating, message, category } = body;
  const data = {};

  data.name = requiredText(name, 'name', 2, 60);

  data.email = requiredText(email, 'email', 5, 254).toLowerCase();
  if (!EMAIL_RE.test(data.email)) throw new ApiError(400, 'email must be a valid e-mail address');

  if (rating === undefined || rating === null || rating === '') throw new ApiError(400, 'rating is required');
  if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new ApiError(400, 'rating must be a whole number between 1 and 5');
  }
  data.rating = rating;

  data.message = requiredText(message, 'message', 5, 500);

  if (category !== undefined && category !== null && category !== '') {
    if (typeof category !== 'string' || !categories.includes(category)) {
      throw new ApiError(400, `category must be one of: ${categories.join(', ')}`);
    }
    data.category = category;
  }

  return data;
}

module.exports = { validateFeedbackPayload };
