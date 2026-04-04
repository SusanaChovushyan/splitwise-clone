import axios from "axios";

const TOKEN_KEY = "sw_token";

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

const api = axios.create({
  baseURL: "",
  headers: { "Content-Type": "application/json" },
  validateStatus: () => true,
});

api.interceptors.request.use((config) => {
  const t = getToken();
  if (t) {
    config.headers.Authorization = `Bearer ${t}`;
  }
  return config;
});

async function unwrap(promise) {
  const res = await promise;
  if (res.status >= 200 && res.status < 300) {
    return res.data;
  }
  const msg =
    res.data?.message ||
    res.data?.errors?.join?.(", ") ||
    res.statusText ||
    "Request failed";
  const err = new Error(msg);
  err.status = res.status;
  err.body = res.data;
  throw err;
}

export const expensesApi = {
  create: (payload) => unwrap(api.post("/api/expenses", payload)),
  update: (id, payload) => unwrap(api.put(`/api/expenses/${id}`, payload)),
  remove: (id) => unwrap(api.delete(`/api/expenses/${id}`)),
  listByGroup: (groupId, params) =>
    unwrap(api.get(`/api/expenses/${groupId}`, { params })),
};

export const groupFinanceApi = {
  balances: (groupId) => unwrap(api.get(`/api/groups/${groupId}/balances`)),
  activity: (groupId, params) =>
    unwrap(api.get(`/api/activity/${groupId}`, { params })),
};

export const notificationsApi = {
  list: (userId, params) =>
    unwrap(api.get(`/api/notifications/${userId}`, { params })),
  markRead: (id) => unwrap(api.patch(`/api/notifications/${id}/read`)),
};

export const groupsApi = {
  create: (payload) => unwrap(api.post("/api/groups", payload)),
  putMembers: (groupId, userIds) =>
    unwrap(
      api.put(`/api/groups/${groupId}/members`, {
        userIds,
      })
    ),
  leave: (groupId) =>
    unwrap(api.post(`/api/groups/${groupId}/leave`, {})),
};

export const settlementsApi = {
  create: (payload) => unwrap(api.post("/api/settlements", payload)),
};

export { api, getToken };
