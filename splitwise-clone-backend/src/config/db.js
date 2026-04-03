const mongoose = require("mongoose");

/** readyState: 0 disconnected, 1 connected, 2 connecting, 3 disconnecting */
function getMongoStatus() {
  const s = mongoose.connection.readyState;
  const stateNames = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };
  return {
    connected: s === 1,
    readyState: s,
    state: stateNames[s] ?? "unknown",
    database:
      s === 1 && mongoose.connection.db
        ? mongoose.connection.db.databaseName
        : null,
  };
}

const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    // eslint-disable-next-line no-console
    console.warn(
      "MONGO_URI not set; skipping MongoDB. API will use in-memory storage (data is not persisted)."
    );
    return;
  }

  try {
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 10_000,
    });
    const { database } = getMongoStatus();
    // eslint-disable-next-line no-console
    console.log(
      `MongoDB connected ✅${database ? ` (database: ${database})` : ""}`
    );
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("DB connection error:", error.message);
    // eslint-disable-next-line no-console
    console.warn(
      "⚠️  MongoDB unavailable — API will use in-memory storage. Groups/users will NOT appear in Atlas until connection succeeds."
    );
  }
};

module.exports = {
  connectDB,
  getMongoStatus,
};

