// Uses only Node's built-in `crypto`, so no new npm packages are needed.
const crypto = require('crypto');
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);

const COOKIE_NAME = 'passport_session';
const SESSION_DAYS = 7;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;

// Secret used to sign the session cookie. Set SESSION_SECRET in backend/.env.
// If it is missing we make a random one: it works, but everybody is logged out
// every time the server restarts.
let SECRET = process.env.SESSION_SECRET;
if (!SECRET) {
  SECRET = crypto.randomBytes(32).toString('hex');
  console.warn('SESSION_SECRET is not set in backend/.env - using a temporary one (logins reset when the server restarts).');
}

/* passwords */

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

async function verifyPassword(password, stored) {
  const [scheme, saltHex, hashHex] = String(stored || '').split('$');
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = await scrypt(password, Buffer.from(saltHex, 'hex'), expected.length);
  return crypto.timingSafeEqual(actual, expected);
}

// Used when the e-mail does not exist, so "wrong e-mail" and "wrong password"
// take the same time and cannot be told apart.
const DUMMY_HASH = `scrypt$${'00'.repeat(16)}$${'00'.repeat(64)}`;

/*  session tokens */

const b64 = (buf) => Buffer.from(buf).toString('base64url');
const sign = (data) => crypto.createHmac('sha256', SECRET).update(data).digest('base64url');

/** token = base64url(payload) + "." + HMAC signature */
function createToken(userId) {
  const payload = b64(JSON.stringify({ sub: String(userId), exp: Date.now() + SESSION_MS }));
  return `${payload}.${sign(payload)}`;
}

/** Returns the user id inside a valid, non-expired token, otherwise null. */
function verifyToken(token) {
  if (typeof token !== 'string') return null;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  try {
    const { sub, exp } = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return typeof sub === 'string' && typeof exp === 'number' && exp > Date.now() ? sub : null;
  } catch {
    return null;
  }
}

/* cookies */

function parseCookies(header) {
  const out = {};
  String(header || '')
    .split(';')
    .forEach((part) => {
      const i = part.indexOf('=');
      if (i < 0) return;
      const key = part.slice(0, i).trim();
      if (key) out[key] = decodeURIComponent(part.slice(i + 1).trim());
    });
  return out;
}

const cookieFlags = () => `Path=/; HttpOnly; SameSite=Lax${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`;

function setSessionCookie(res, userId) {
  res.append('Set-Cookie', `${COOKIE_NAME}=${createToken(userId)}; ${cookieFlags()}; Max-Age=${SESSION_MS / 1000}`);
}

function clearSessionCookie(res) {
  res.append('Set-Cookie', `${COOKIE_NAME}=; ${cookieFlags()}; Max-Age=0`);
}

module.exports = {
  COOKIE_NAME,
  hashPassword,
  verifyPassword,
  DUMMY_HASH,
  createToken,
  verifyToken,
  parseCookies,
  setSessionCookie,
  clearSessionCookie,
};
