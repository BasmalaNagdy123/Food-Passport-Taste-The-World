// Validation for /api/auth/signup and /api/auth/login (same rules as frontend/login.js).
// Throws ApiError(400) with a `field` so the form can show the message under the right input.
const { ApiError } = require('./apiUtils');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function fail(field, message) {
  const err = new ApiError(400, message);
  err.field = field;
  throw err;
}

function checkBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a JSON object');
  }
}

function cleanEmail(email) {
  if (typeof email !== 'string' || !email.trim()) fail('email', 'Please enter your email.');
  const value = email.trim().toLowerCase();
  if (value.length > 254 || !EMAIL_RE.test(value)) fail('email', 'Please enter a valid email, like name@example.com.');
  return value;
}

function validateSignup(body) {
  checkBody(body);
  const { name, email, password } = body;

  if (typeof name !== 'string' || !name.trim()) fail('name', 'Please enter your name.');
  const cleanName = name.trim().replace(/\s+/g, ' ');
  if (cleanName.length < 2) fail('name', 'Name must be at least 2 characters.');
  if (cleanName.length > 60) fail('name', 'Name must be at most 60 characters.');
  if (!/^[\p{L}][\p{L}\s.'-]*$/u.test(cleanName)) fail('name', 'Name can only contain letters and spaces.');

  const cleanedEmail = cleanEmail(email);

  if (typeof password !== 'string' || !password) fail('password', 'Please enter a password.');
  if (password.length < 6) fail('password', 'Password must be at least 6 characters.');
  if (password.length > 128) fail('password', 'Password must be at most 128 characters.');
  if (!/[A-Za-z\u0600-\u06FF]/.test(password) || !/\d/.test(password)) {
    fail('password', 'Password must contain at least one letter and one number.');
  }
  return { name: cleanName, email: cleanedEmail, password };
}

function validateLogin(body) {
  checkBody(body);
  const email = cleanEmail(body.email);
  if (typeof body.password !== 'string' || !body.password) fail('password', 'Please enter your password.');
  if (body.password.length > 128) fail('password', 'Incorrect email or password.');
  return { email, password: body.password };
}

module.exports = { validateSignup, validateLogin };
