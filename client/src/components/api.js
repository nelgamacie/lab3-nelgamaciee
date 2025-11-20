// Axios instance to communicate with the backend API
import axios from "axios";

// IMPORTANT:
// Your backend is running on localhost:3000
// All API calls will be prefixed with /api/...
const api = axios.create({
  baseURL: "http://localhost:3000/api",
});

// Attach token automatically if it exists
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
