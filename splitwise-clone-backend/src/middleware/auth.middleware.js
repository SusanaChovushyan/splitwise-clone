const jwt = require("jsonwebtoken");

/** HS256 only — matches `jwt.sign` default and avoids algorithm confusion. */
const VERIFY_OPTIONS = { algorithms: ["HS256"] };

/**
 * Requires a valid JWT in `Authorization: Bearer <token>` (or raw token value).
 * Sets `req.user` to `{ id }` from the payload for use in protected route handlers.
 */
const authMiddleware = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || typeof header !== "string") {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const trimmed = header.trim();
  const token = trimmed.startsWith("Bearer ")
    ? trimmed.slice(7).trim()
    : trimmed;
  if (!token) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({ message: "Server misconfiguration" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, VERIFY_OPTIONS);
    const id = decoded && decoded.id != null ? decoded.id : null;
    if (id == null) {
      return res.status(401).json({ message: "Invalid token" });
    }
    req.user = { id };
    return next();
  } catch (_err) {
    return res.status(401).json({ message: "Invalid token" });
  }
};

module.exports = {
  authMiddleware,
};

