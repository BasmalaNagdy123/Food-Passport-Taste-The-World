const { ApiError } = require('./apiUtils');

const ALLOWED_FIELDS = ['homeCountry', 'bio'];
const LIMITS = { homeCountry: 60, bio: 300 };

function validatePassportPayload(body, mode = 'create') {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a JSON object');
  }
  const errors = [];
  const clean = {};

  for (const f of ALLOWED_FIELDS) {
    if (!Object.prototype.hasOwnProperty.call(body, f) || body[f] === undefined) continue;
    if (body[f] === null) {
      clean[f] = '';
      continue;
    }
    if (typeof body[f] !== 'string') {
      errors.push(`${f} must be a string`);
      continue;
    }
    const v = body[f].trim();
    if (v.length > LIMITS[f]) errors.push(`${f} must be at most ${LIMITS[f]} characters`);
    else clean[f] = v;
  }

  if (errors.length) throw new ApiError(400, errors.join('; '));
  if (mode === 'update' && Object.keys(clean).length === 0) {
    throw new ApiError(400, `No valid fields to update. Allowed fields: ${ALLOWED_FIELDS.join(', ')}`);
  }
  return clean;
}

module.exports = { validatePassportPayload, ALLOWED_FIELDS };
