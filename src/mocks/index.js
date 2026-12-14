import adminHandler from "./adminMock";
import coachHandler from "./coachMock";
import providerHandler from "./providerMock";

// Sample-data mode: true = dummy data and fake login (no backend). false = real login and real API calls.
export const MOCK_ENABLED = false;

// Switch the dashboard role with ?role=admin|sub%20admin|coach|provider|clinic%20admin (persisted in localStorage).
export const getMockRole = () => {
  try {
    const q = new URLSearchParams(window.location.search).get("role");
    if (q) localStorage.setItem("mockRole", q);
    return localStorage.getItem("mockRole") || "admin";
  } catch (e) {
    return "admin";
  }
};

// Landing page per role after login.
export const MOCK_HOME = {
  admin: "/clinics",
  "sub admin": "/clinics",
  coach: "/coachPatients",
  provider: "/mypatients",
  "clinic admin": "/patients",
};

// Sample-mode login: pick the role from the email (e.g. provider@x.com), else keep the last role used.
export const mockRoleFromEmail = (email = "") => {
  const name = String(email).toLowerCase().split("@")[0];
  if (/sub[ ._-]?admin/.test(name)) return "sub admin";
  if (/clinic/.test(name)) return "clinic admin";
  if (/provider|doctor|dr[._-]/.test(name)) return "provider";
  if (/coach/.test(name)) return "coach";
  if (/admin/.test(name)) return "admin";
  return getMockRole();
};

export const mockUser = () => ({
  email: "demo@reviveease.com",
  userType: getMockRole(),
  token: "mock-token",
  id: "mock-user-1",
  user_id: "mock-user-1",
  fcmToken: null,
  userData: {
    _id: "mock-user-1",
    id: "mock-user-1",
    first_name: "Demo",
    last_name: "User",
    name: "Demo User",
    email: "demo@reviveease.com",
    userType: getMockRole(),
    profile_image: "",
  },
});

// Provider and coach handlers only answer for their own context, so they go before the catch-all admin one.
const handlers = [providerHandler, coachHandler, adminHandler];
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

export const mockBaseQuery = async (args) => {
  const req = typeof args === "string" ? { url: args, method: "GET" } : { method: "GET", ...args };
  req.method = String(req.method).toUpperCase();
  const [path, qs = ""] = String(req.url).split("?");
  req.path = "/" + path.replace(/^\/+/, "");
  req.params = new URLSearchParams(qs);
  await delay(120);
  for (const h of handlers) {
    const data = h(req);
    if (data !== undefined) return { data };
  }
  if (req.method !== "GET") return { data: { success: true, status: true, message: "Done (mock)" } };
  console.warn("[mock] no handler for", req.method, req.url);
  return { data: { success: true, status: true, data: [], message: "mock" } };
};
