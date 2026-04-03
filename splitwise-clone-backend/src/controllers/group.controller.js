const mongoose = require("mongoose");

const GroupMongo = require("../models/group.mongo.model");
const GroupMemberMongo = require("../models/groupMember.mongo.model");
const UserMongo = require("../models/user.mongo.model");
const UserInMemory = require("../models/user.model");
const {
  createGroup,
  getGroupsByUser,
  findGroupById,
  deleteGroup,
} = require("../models/group.model");

const isMongoReady = () => mongoose.connection.readyState === 1;

const isMemberId = (memberId, userId) => {
  if (!memberId) return false;
  return memberId.toString() === userId;
};

async function getMemberUserIdsForGroup(groupId) {
  const rows = await GroupMemberMongo.find({ groupId }).select("userId").lean();
  return rows.map((r) => r.userId);
}

async function formatGroupDoc(g) {
  if (!g) return null;
  const members = await getMemberUserIdsForGroup(g._id);
  return {
    id: g._id,
    name: g.name,
    members,
    createdBy: g.createdBy,
    createdAt: g.createdAt,
    updatedAt: g.updatedAt,
  };
}

/** Members include id, email, name (for GET /groups/:id UI). */
async function formatGroupDetail(g) {
  if (!g) return null;

  if (!isMongoReady()) {
    const memberIds = g.members || [];
    const members = memberIds.map((mid) => {
      const u = UserInMemory.findUserById(mid);
      return {
        id: mid,
        email: u?.email ?? "",
        name: u?.name != null ? u.name : "",
      };
    });
    return {
      id: g.id ?? g._id,
      name: g.name,
      members,
      createdBy: g.createdBy,
    };
  }

  const memberIds = await getMemberUserIdsForGroup(g._id);
  const users = await UserMongo.find({ _id: { $in: memberIds } })
    .select("email name")
    .lean();
  const byId = Object.fromEntries(users.map((u) => [u._id.toString(), u]));
  const members = memberIds.map((uid) => ({
    id: uid,
    email: byId[uid.toString()]?.email ?? "",
    name: byId[uid.toString()]?.name ?? "",
  }));
  return {
    id: g._id,
    name: g.name,
    members,
    createdBy: g.createdBy,
    createdAt: g.createdAt,
    updatedAt: g.updatedAt,
  };
}

// POST /api/groups
const createNewGroup = async (req, res) => {
  const { name } = req.body;
  const userId = req.user.id;

  if (!name) {
    return res.status(400).json({ message: "Group name is required" });
  }

  if (isMongoReady()) {
    const group = await GroupMongo.create({
      name: String(name).trim(),
      createdBy: userId,
    });
    await GroupMemberMongo.create({ groupId: group._id, userId });
    return res.status(201).json(await formatGroupDoc(group.toObject()));
  }

  const group = {
    id: Date.now().toString(),
    name: String(name).trim(),
    members: [userId],
    createdBy: userId,
  };

  createGroup(group);
  return res.status(201).json(group);
};

// GET /api/groups
// Returns only groups for the logged-in user.
const list = async (req, res) => {
  const userId = req.user.id;

  if (isMongoReady()) {
    const links = await GroupMemberMongo.find({ userId }).select("groupId").lean();
    const groupIds = links.map((l) => l.groupId);
    const groups = await GroupMongo.find({ _id: { $in: groupIds } }).lean();
    const out = [];
    for (const g of groups) {
      out.push(await formatGroupDoc(g));
    }
    return res.json(out);
  }

  return res.json(getGroupsByUser(userId));
};

// GET /api/groups/my
const getMyGroups = async (req, res) => {
  return list(req, res);
};

// GET /api/groups/:id
const getById = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  if (isMongoReady()) {
    const group = await GroupMongo.findById(id).lean();
    if (!group) return res.status(404).json({ message: "Group not found" });
    const member = await GroupMemberMongo.exists({ groupId: id, userId });
    if (!member) return res.status(403).json({ message: "Forbidden" });
    return res.json({ group: await formatGroupDetail(group) });
  }

  const group = findGroupById(id);
  if (!group) return res.status(404).json({ message: "Group not found" });
  if (!group.members.includes(userId)) {
    return res.status(403).json({ message: "Forbidden" });
  }
  return res.json({ group: await formatGroupDetail(group) });
};

// POST /api/groups/:id/members — body: { userId } or { user_id }
const addMember = async (req, res) => {
  const groupId = req.params.id;
  const targetUserId = req.body.userId ?? req.body.user_id;
  const actorId = req.user.id;

  if (!targetUserId) {
    return res.status(400).json({ message: "userId is required" });
  }

  if (isMongoReady()) {
    const userExists = await UserMongo.exists({ _id: targetUserId });
    if (!userExists) {
      return res.status(404).json({ message: "User not found" });
    }

    const group = await GroupMongo.findById(groupId).lean();
    if (!group) return res.status(404).json({ message: "Group not found" });

    const actorMember = await GroupMemberMongo.exists({ groupId, userId: actorId });
    if (!actorMember) return res.status(403).json({ message: "Forbidden" });

    try {
      await GroupMemberMongo.create({ groupId, userId: targetUserId });
    } catch (err) {
      if (err && err.code === 11000) {
        return res.status(400).json({ message: "User is already a member" });
      }
      throw err;
    }

    return res.status(200).json(await formatGroupDoc(group));
  }

  const group = findGroupById(groupId);
  if (!group) return res.status(404).json({ message: "Group not found" });

  if (!group.members.includes(actorId)) {
    return res.status(403).json({ message: "Forbidden" });
  }

  if (!group.members.includes(targetUserId)) {
    group.members.push(targetUserId);
  }

  return res.status(200).json(group);
};

// DELETE /api/groups/:id/members/:userId
const removeMember = async (req, res) => {
  const groupId = req.params.id;
  const memberId = req.params.userId;
  const actorId = req.user.id;

  if (isMongoReady()) {
    const group = await GroupMongo.findById(groupId).lean();
    if (!group) return res.status(404).json({ message: "Group not found" });

    const actorMember = await GroupMemberMongo.exists({ groupId, userId: actorId });
    if (!actorMember) return res.status(403).json({ message: "Forbidden" });

    await GroupMemberMongo.deleteOne({ groupId, userId: memberId });

    return res.status(200).json(await formatGroupDoc(group));
  }

  const group = findGroupById(groupId);
  if (!group) return res.status(404).json({ message: "Group not found" });

  if (!group.members.includes(actorId)) {
    return res.status(403).json({ message: "Forbidden" });
  }

  group.members = group.members.filter((id) => id !== memberId);
  return res.status(200).json(group);
};

// DELETE /api/groups/:id
const deleteGroupById = async (req, res) => {
  const { id } = req.params;
  const actorId = req.user.id;

  if (isMongoReady()) {
    const group = await GroupMongo.findById(id).lean();
    if (!group) return res.status(404).json({ message: "Group not found" });

    const actorMember = await GroupMemberMongo.exists({ groupId: id, userId: actorId });
    if (!actorMember) return res.status(403).json({ message: "Forbidden" });

    await GroupMongo.findByIdAndDelete(id);
    return res.json({ message: "Group deleted" });
  }

  const group = findGroupById(id);
  if (!group) return res.status(404).json({ message: "Group not found" });

  if (!group.members.includes(actorId)) {
    return res.status(403).json({ message: "Forbidden" });
  }

  deleteGroup(id);
  return res.json({ message: "Group deleted" });
};

module.exports = {
  createNewGroup,
  list,
  getMyGroups,
  getById,
  addMember,
  removeMember,
  deleteGroupById,
};

