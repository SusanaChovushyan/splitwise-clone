const mongoose = require("mongoose");

function requireMongo(_req, res, next) {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ message: "Database unavailable" });
  }
  return next();
}

module.exports = { requireMongo };
