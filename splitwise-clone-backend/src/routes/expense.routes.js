const router = require("express").Router();

const { authMiddleware } = require("../middleware/auth.middleware");
const { requireMongo } = require("../middleware/mongo.middleware");
const {
  createExpense,
  updateExpense,
  deleteExpense,
  listExpensesByGroup,
} = require("../controllers/expense.controller");

router.get("/:groupId", authMiddleware, requireMongo, listExpensesByGroup);
router.post("/", authMiddleware, requireMongo, createExpense);
router.put("/:id", authMiddleware, requireMongo, updateExpense);
router.delete("/:id", authMiddleware, requireMongo, deleteExpense);

module.exports = router;
