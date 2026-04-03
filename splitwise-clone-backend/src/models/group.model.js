// Mock/in-memory group store (use a real database later).
let groups = [];

const createGroup = (group) => {
  groups.push(group);
  return group;
};

const getGroupsByUser = (userId) => {
  return groups.filter((g) => g.members.includes(userId));
};

const findGroupById = (id) => {
  return groups.find((g) => g.id === id);
};

const deleteGroup = (id) => {
  groups = groups.filter((g) => g.id !== id);
};

// Kept for existing controller usage (GET /api/groups).
const findAllGroups = () => {
  return groups;
};

module.exports = {
  createGroup,
  getGroupsByUser,
  findGroupById,
  deleteGroup,
  findAllGroups,
};

