// Mock/in-memory user store (use a real database later).
// This file also provides a subset of the Mongoose API (findOne/create)
// so controller code can be written similarly to a real DB.
let users = [];

const normalizeIds = (user) => {
  // Support both `id` and mongoose-style `_id` in the same in-memory record.
  const _id = user._id ?? user.id ?? Date.now().toString();
  return {
    ...user,
    _id,
    id: user.id ?? _id,
  };
};

const createUser = (user) => {
  const normalized = normalizeIds(user);
  users.push(normalized);
  return normalized;
};

const findUserByEmail = (email) => {
  return users.find((u) => u.email === email);
};

const findUserById = (id) => {
  return users.find((u) => u.id === id || u._id === id);
};

const updateUser = (id, data) => {
  const user = users.find((u) => u.id === id || u._id === id);
  if (!user) return null;

  Object.assign(user, data);
  // Ensure the id aliases stay consistent.
  const normalized = normalizeIds(user);
  Object.assign(user, normalized);
  return user;
};

const deleteUser = (id) => {
  users = users.filter((u) => u.id !== id && u._id !== id);
};

// Mongoose-like methods expected by your auth controller snippet.
const findOne = async (query) => {
  if (!query) return null;
  if (query.email) return findUserByEmail(query.email) ?? null;
  return null;
};

const create = async (data) => {
  const user = createUser({
    _id: Date.now().toString(),
    email: data.email,
    password: data.password,
    name: data.name != null ? String(data.name).trim() : "",
  });
  return user;
};

module.exports = {
  // Existing in-memory API
  createUser,
  findUserByEmail,
  findUserById,
  updateUser,
  deleteUser,

  // Mongoose-like API
  findOne,
  create,
};

