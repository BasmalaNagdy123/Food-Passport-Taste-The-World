// Shared API helpers (used by every route: Dishes, Stamps, Auth ...)

/** Error carrying an HTTP status code; caught by the global error handler. */
class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Standard success response:  { success: true, data, ...extra } */
function sendSuccess(res, data, status = 200, extra = {}) {
  return res.status(status).json({ success: true, ...extra, data });
}

/** Standard error response:  { success: false, message, ...extra }  (extra e.g. { field } for forms) */
function sendError(res, status, message, extra = {}) {
  return res.status(status).json({ success: false, message, ...extra });
}

/** True only for a 24-char hex string (a valid MongoDB ObjectId). */
function isValidObjectId(id) {
  return typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id);
}

/** Express middleware: answers 400 when :id (or another param) is not a valid ObjectId. */
function validateObjectId(paramName = 'id') {
  return (req, res, next) => {
    if (!isValidObjectId(req.params[paramName])) {
      return sendError(res, 400, `Invalid ${paramName}: "${req.params[paramName]}" is not a valid ID`);
    }
    next();
  };
}

/** Lets async route handlers throw; errors go to the global error handler. */
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/** Escapes user text before using it inside a RegExp (prevents regex injection). */
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Reads a query-string value as a list of non-empty strings.
 * Accepts "a", "a,b" or ?x=a&x=b. Anything else (e.g. ?x[$ne]=a) -> 400.
 */
function toStringList(value, name) {
  const raw = Array.isArray(value) ? value : [value];
  const out = [];
  for (const item of raw) {
    if (typeof item !== 'string') throw new ApiError(400, `Invalid value for "${name}"`);
    item
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((s) => out.push(s));
  }
  return out;
}

module.exports = {
  ApiError,
  sendSuccess,
  sendError,
  isValidObjectId,
  validateObjectId,
  asyncHandler,
  escapeRegex,
  toStringList,
};
