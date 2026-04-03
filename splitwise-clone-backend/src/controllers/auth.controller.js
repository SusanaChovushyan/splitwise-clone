const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const mongoose = require("mongoose");
const UserInMemory = require("../models/user.model");
const UserMongo = require("../models/user.mongo.model");
const { validateRegisterInput } = require("../utils/registerValidation");

const isMongoReady = () => mongoose.connection.readyState === 1;

const register = async (req, res) => {
  const validation = validateRegisterInput(req.body);
  if (!validation.valid) {
    return res.status(400).json({
      message: "Validation failed",
      errors: validation.errors,
    });
  }

  const { email, password } = validation;

  if (isMongoReady()) {
    try {
      const existingUser = await UserMongo.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ message: "User already exists" });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await UserMongo.create({ email, password: hashedPassword });

      const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);

      return res.status(201).json({
        token,
        user: { id: user._id, email: user.email },
      });
    } catch (err) {
      if (err && err.code === 11000) {
        return res.status(400).json({ message: "User already exists" });
      }
      throw err;
    }
  }

  const existingUser = await UserInMemory.findOne({ email });
  if (existingUser) {
    return res.status(400).json({ message: "User already exists" });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await UserInMemory.create({ email, password: hashedPassword });

  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);

  return res.status(201).json({ token, user: { id: user._id, email: user.email } });
};

const login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }
  const emailNorm = String(email).trim().toLowerCase();

  if (isMongoReady()) {
    const user = await UserMongo.findOne({ email: emailNorm });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);

    return res.status(200).json({ token, user: { id: user._id, email: user.email } });
  }

  const user = await UserInMemory.findOne({ email: emailNorm });
  if (!user) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
  return res.status(200).json({ token, user: { id: user._id, email: user.email } });
};

module.exports = {
  register,
  login,
};

