const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5050/api";

const getToken = () => localStorage.getItem("dbvertex_token");

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  // Auth
  register: (payload) =>
    request("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  login: (payload) =>
    request("/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  me: () => request("/auth/me"),

  // Clients
  getClients: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v && v !== "All"),
    ).toString();
    return request(`/clients${qs ? `?${qs}` : ""}`);
  },
  createClient: (payload) =>
    request("/clients", { method: "POST", body: JSON.stringify(payload) }),
  updateClient: (id, payload) =>
    request(`/clients/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteClient: (id) => request(`/clients/${id}`, { method: "DELETE" }),
  bulkCreateClients: (clients) =>
    request("/clients/bulk", {
      method: "POST",
      body: JSON.stringify({ clients }),
    }),

  // Emails
  getEmails: () => request("/emails"),
  sendEmail: (payload) =>
    request("/emails", { method: "POST", body: JSON.stringify(payload) }),
  deleteEmail: (id) => request(`/emails/${id}`, { method: "DELETE" }),
  sendBulkEmails: (emails) =>
    request("/emails/bulk", {
      method: "POST",
      body: JSON.stringify({ emails }),
    }),

  // Templates
  getTemplates: () => request("/templates"),
  createTemplate: (payload) =>
    request("/templates", { method: "POST", body: JSON.stringify(payload) }),
  updateTemplate: (id, payload) =>
    request(`/templates/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteTemplate: (id) => request(`/templates/${id}`, { method: "DELETE" }),
  setTemplateStatus: (id, isActive) =>
    request(`/templates/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    }),
};
