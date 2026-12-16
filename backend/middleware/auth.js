//   identifyUser : reads the signed session cookie (set by /api/auth/login and /signup) and sets
//                  req.user = { id, name, email, role }. Never fails by itself.
//   requireUser  : 401 when nobody is logged in.
//   requireAdmin : 401 when nobody is logged in, 403 when the user is not an admin.
const { ApiError } = require('../utils/apiUtils');
const { COOKIE_NAME, parseCookies, verifyToken } = require('../utils/auth');

async function identifyUser(req, res, next) {
  try {
    const userId = verifyToken(parseCookies(req.get('cookie'))[COOKIE_NAME]);
    // Required here (not at the top) so this file can be loaded before Mongoose is connected.
    if (userId && /^[0-9a-fA-F]{24}$/.test(userId)) {
      const user = await require('../models/User').findById(userId).lean();
      // If the account was deleted after login, the old cookie stops working.
      if (user) {
        req.user = {
          id: String(user._id),
          name: user.name,
          email: user.email,
          role: user.role === 'admin' ? 'admin' : 'user',
        };
      }
    }
    next();
  } catch (err) {
    next(err);
  }
}

function requireUser(req, res, next) {
  if (!req.user) return next(new ApiError(401, 'Login required'));
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) return next(new ApiError(401, 'Login required'));
  if (req.user.role !== 'admin') return next(new ApiError(403, 'Admins only'));
  next();
}

module.exports = { identifyUser, requireUser, requireAdmin };
