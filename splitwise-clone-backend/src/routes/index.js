const router = require("express").Router();
const { getMongoStatus } = require("../config/db");

router.get("/health", (_req, res) => {
  const mongo = getMongoStatus();
  res.json({
    status: "ok",
    mongo: {
      connected: mongo.connected,
      state: mongo.state,
      database: mongo.database,
      /** false → dotenv did not load MONGO_URI (wrong cwd was a common cause; fixed in server.js). */
      uriConfigured: Boolean(process.env.MONGO_URI),
    },
  });
});

module.exports = router;

