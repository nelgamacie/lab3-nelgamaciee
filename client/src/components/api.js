// -------------------------------------------------------------
// api.js
// Axios instance for talking to your Node backend.
//
// This file:
// 1. Points Axios to your backend API
// 2. Automatically attaches JWT token to every request
// 3. Handles token storage in localStorage
// -------------------------------------------------------------

import axios from "axios";

// -------------------------------------------------------------
// Create axios instance
// Backend runs on http://localhost:3000
// All backend routes begin with /api
// -------------------------------------------------------------
const api = axios.create({
  baseURL: "http://localhost:3000/api",
});

// -------------------------------------------------------------
// Automatically attach JWT token to every request
// Token is stored inside localStorage under "user"
// Example: { token: "...", username: "...", role: "TA" }
// -------------------------------------------------------------
api.interceptors.request.use(
  (config) => {
    try {
      const raw = localStorage.getItem("user");
      if (raw) {
        const user = JSON.parse(raw);
        if (user.token) {
          config.headers.Authorization = `Bearer ${user.token}`;
        }
      }
    } catch (err) {
      console.warn("Couldn't parse stored user:", err);
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
