const router = require("express").Router();

const { authMiddleware } = require("../middleware/auth.middleware");
const {
  getProfile,
  updateProfile,
  deleteMyAccount,
  lookupUserByEmail,
} = require("../controllers/user.controller");

// Protected user profile endpoints.
router.get("/lookup", authMiddleware, lookupUserByEmail);
router.get("/me", authMiddleware, getProfile);
router.put("/me", authMiddleware, updateProfile);
router.delete("/me", authMiddleware, deleteMyAccount);

module.exports = router;

