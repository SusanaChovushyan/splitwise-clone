const path = require("path");
// Load .env from this folder even if `node` was started with another cwd
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");

const apiRoutes = require("./src/routes");
const authRoutes = require("./src/routes/auth.routes");
const groupRoutes = require("./src/routes/group.routes");
const userRoutes = require("./src/routes/user.routes");
const { connectDB, getMongoStatus } = require("./src/config/db");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.send("API Running...");
});

app.use("/api/auth", authRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api/users", userRoutes);
app.use("/api", apiRoutes);


const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();
  if (!getMongoStatus().connected) {
    // eslint-disable-next-line no-console
    console.warn(
      "Persistence: in-memory only until MongoDB connects. Check MONGO_URI, network, and Atlas IP access list."
    );
  }

  app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`Server running on port ${PORT}`);
  });
};

start();

