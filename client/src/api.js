const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

function getToken() {
  return localStorage.getItem("token") || "";
}

export function setToken(token) {
  if (token) {
    localStorage.setItem("token", token);
  } else {
    localStorage.removeItem("token");
  }
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  register: (payload) =>
    request("/api/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  login: (payload) =>
    request("/api/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  me: () => request("/api/auth/me"),
  getAuthors: () => request("/api/authors"),
  createAuthor: (payload) =>
    request("/api/authors", { method: "POST", body: JSON.stringify(payload) }),
  getBooks: (genre = "") =>
    request(`/api/books${genre ? `?genre=${encodeURIComponent(genre)}` : ""}`),
  createBook: (payload) =>
    request("/api/books", { method: "POST", body: JSON.stringify(payload) }),
  deleteBook: (id) => request(`/api/books/${id}`, { method: "DELETE" }),
  getAdminSummary: () => request("/api/admin/summary"),
};