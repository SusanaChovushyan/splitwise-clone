// Placeholder JWT auth middleware.
// Implement token verification + user injection when you wire up auth.
const jwt = require("jsonwebtoken");

function requireAuth(_req, _res, next) {
  // For now we don't enforce auth yet; just pass through.
  // Later: read Authorization header, verify JWT with JWT_SECRET, attach user to req.
  next();
}

module.exports = {
  requireAuth,
  // Exported for future implementation/testing.
  jwt,
};

