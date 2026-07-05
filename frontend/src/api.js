import axios from "axios";

const BASE_URL = "http://localhost:8000";

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Response interceptor to format errors
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message = error.response?.data?.detail || error.message || "An error occurred";
    return Promise.reject(message);
  }
);

// ── API Endpoints ──────────────────────────────────────────────────

/** Health Check */
export const healthCheck = () => api.get("/api/health");

/** List Seekers */
export const listSeekers = () => api.get("/api/seekers");

/** Get Redacted Profile */
export const getRedactedProfile = (id) => api.get(`/api/seekers/${id}/profile`);

/** Get Dashboard Info (Saved properties, saved searches, notifications, privacy status) */
export const getDashboardData = (seekerId) => api.get(`/api/seekers/${seekerId}/dashboard`);

/** Save a Property listing to Seeker profile */
export const saveProperty = (seekerId, propertyData) =>
  api.post(`/api/seekers/${seekerId}/save-property`, { property_data: propertyData });

/** Unsave a Property */
export const unsaveProperty = (seekerId, propertyId) =>
  api.post(`/api/seekers/${seekerId}/unsave-property/${propertyId}`);

/** Save a Search Query */
export const saveSearch = (seekerId, query) =>
  api.post(`/api/seekers/${seekerId}/save-search`, { query });

/** Search properties (Google Search Grounding pipeline) */
export const searchProperties = (query, sessionId) =>
  api.post("/api/search", { query, session_id: sessionId });

/** Find compatible seekers (Redacted co-seekers list) */
export const findMatches = (seekerId, message, sessionId) =>
  api.post("/api/match", {
    seeker_id: seekerId,
    message: message || "Find me compatible flatmates.",
    session_id: sessionId,
  });

/** Connect Request (Consent initialization) */
export const sendConsent = (requesterId, targetId) =>
  api.post("/api/consent", { requester_id: requesterId, target_id: targetId });

/** Reveal profile contact details (requires mutual consent) */
export const revealProfile = (requesterId, targetId) =>
  api.post("/api/reveal", { requester_id: requesterId, target_id: targetId });

/** AI Floating Concierge Assistant Chat */
export const sendChatMessage = (message, sessionId, currentSeekerId) =>
  api.post("/api/chat", {
    message,
    session_id: sessionId,
    current_seeker_id: currentSeekerId || null,
  });
