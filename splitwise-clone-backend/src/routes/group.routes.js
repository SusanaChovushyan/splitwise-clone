const router = require("express").Router();

const { authMiddleware } = require("../middleware/auth.middleware");
const {
  createNewGroup,
  getMyGroups,
  getById,
  addMember,
  putMembers,
  leaveGroup,
  removeMember,
  deleteGroupById,
} = require("../controllers/group.controller");
const {
  listExpenses,
  getBalances,
  getActivity,
} = require("../controllers/groupData.controller");
const { requireMongo } = require("../middleware/mongo.middleware");

// Mounted at "/api/groups":
// Order: specific /:id/* before bare /:id

router.post("/", authMiddleware, createNewGroup);
router.get("/", authMiddleware, getMyGroups);
router.get("/:id/expenses", authMiddleware, requireMongo, listExpenses);
router.get("/:id/balances", authMiddleware, requireMongo, getBalances);
router.get("/:id/activity", authMiddleware, requireMongo, getActivity);
router.get("/:id", authMiddleware, getById);
router.post("/:id/members", authMiddleware, addMember);
router.put("/:id/members", authMiddleware, requireMongo, putMembers);
router.post("/:id/leave", authMiddleware, requireMongo, leaveGroup);
router.delete("/:id/members/:userId", authMiddleware, removeMember);
router.delete("/:id", authMiddleware, deleteGroupById);

module.exports = router;

