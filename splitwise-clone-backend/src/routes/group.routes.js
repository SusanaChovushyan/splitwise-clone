const router = require("express").Router();

const { authMiddleware } = require("../middleware/auth.middleware");
const {
  createNewGroup,
  getMyGroups,
  getById,
  addMember,
  removeMember,
  deleteGroupById,
} = require("../controllers/group.controller");

// Mounted at "/api/groups":
// - GET    /api/groups/:id                  -> getById (member emails for UI)
// Order: GET / before GET /:id

router.post("/", authMiddleware, createNewGroup);
router.get("/", authMiddleware, getMyGroups);
router.get("/:id", authMiddleware, getById);
router.post("/:id/members", authMiddleware, addMember);
router.delete("/:id/members/:userId", authMiddleware, removeMember);
router.delete("/:id", authMiddleware, deleteGroupById);

module.exports = router;

