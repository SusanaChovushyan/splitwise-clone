const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const UserInMemory = require("../models/user.model");
const UserMongo = require("../models/user.mongo.model");
const { validateProfileUpdate } = require("../utils/profileValidation");

const isMongoReady = () => mongoose.connection.readyState === 1;

// Normalize in-memory record for API (always include name string).
const toPublicUserMemory = (user) => ({
  id: user.id ?? user._id,
  email: user.email,
  name: user.name != null ? user.name : "",
});

// GET /api/users/me
const getProfile = async (req, res) => {
  const userId = req.user.id;

  if (isMongoReady()) {
    try {
      const user = await UserMongo.findById(userId).select("-password").lean();
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      return res.json({
        id: user._id,
        email: user.email,
        name: user.name != null ? user.name : "",
      });
    } catch (_err) {
      return res.status(500).json({ message: "Failed to load profile" });
    }
  }

  const user = UserInMemory.findUserById(userId);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  return res.json(toPublicUserMemory(user));
};

// PUT /api/users/me — update name, email, and/or password
const updateProfile = async (req, res) => {
  const validation = validateProfileUpdate(req.body);
  if (!validation.valid) {
    return res.status(400).json({
      message: "Validation failed",
      errors: validation.errors,
    });
  }

  const { patch } = validation;
  if (Object.keys(patch).length === 0) {
    return res.status(400).json({
      message: "Validation failed",
      errors: ["Provide at least one of: name, email, password"],
    });
  }

  const userId = req.user.id;

  if (isMongoReady()) {
    try {
      if (patch.email) {
        const taken = await UserMongo.findOne({
          email: patch.email,
          _id: { $ne: userId },
        });
        if (taken) {
          return res.status(400).json({ message: "Email already in use" });
        }
      }

      const updates = {};
      if (patch.name !== undefined) updates.name = patch.name;
      if (patch.email !== undefined) updates.email = patch.email;
      if (patch.password !== undefined) {
        updates.password = await bcrypt.hash(patch.password, 10);
      }

      const user = await UserMongo.findByIdAndUpdate(
        userId,
        { $set: updates },
        { new: true, runValidators: true }
      )
        .select("-password")
        .lean();

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      return res.json({
        id: user._id,
        email: user.email,
        name: user.name != null ? user.name : "",
      });
    } catch (err) {
      if (err && err.code === 11000) {
        return res.status(400).json({ message: "Email already in use" });
      }
      return res.status(500).json({ message: "Failed to update profile" });
    }
  }

  if (patch.email) {
    const existing = UserInMemory.findUserByEmail(patch.email);
    if (existing && existing.id !== userId && existing._id !== userId) {
      return res.status(400).json({ message: "Email already in use" });
    }
  }

  const updatedData = {};
  if (patch.name !== undefined) updatedData.name = patch.name;
  if (patch.email !== undefined) updatedData.email = patch.email;
  if (patch.password !== undefined) {
    updatedData.password = await bcrypt.hash(patch.password, 10);
  }

  const user = UserInMemory.updateUser(userId, updatedData);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  return res.json(toPublicUserMemory(user));
};

// DELETE /api/users/me
const deleteMyAccount = async (req, res) => {
  const userId = req.user.id;

  if (isMongoReady()) {
    try {
      const deleted = await UserMongo.findByIdAndDelete(userId);
      if (!deleted) {
        return res.status(404).json({ message: "User not found" });
      }
      return res.json({ message: "Account deleted" });
    } catch (_err) {
      return res.status(500).json({ message: "Failed to delete account" });
    }
  }

  const user = UserInMemory.findUserById(userId);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  UserInMemory.deleteUser(userId);
  return res.json({ message: "Account deleted" });
};

// GET /api/users/lookup?email= — find user id by email (for inviting to groups)
const lookupUserByEmail = async (req, res) => {
  const raw = req.query.email;
  const email =
    raw === undefined || raw === null ? "" : String(raw).trim().toLowerCase();
  if (!email) {
    return res.status(400).json({ message: "email query is required" });
  }

  if (isMongoReady()) {
    const user = await UserMongo.findOne({ email })
      .select("_id email")
      .lean();
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    return res.json({ id: user._id, email: user.email });
  }

  const user = UserInMemory.findUserByEmail(email);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  return res.json({
    id: user.id ?? user._id,
    email: user.email,
  });
};

module.exports = {
  getProfile,
  updateProfile,
  deleteMyAccount,
  lookupUserByEmail,
};
