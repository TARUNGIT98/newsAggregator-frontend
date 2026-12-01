import axios from "axios";

const API_BASE =
  process.env.REACT_APP_API_URL || "https://newsaggregator-backend-ijc1.onrender.com";

// Render's free tier sleeps when idle; a cold start can take close to a minute.
export const api = axios.create({ baseURL: API_BASE, timeout: 90000 });

export const errorMessage = (err) =>
  err.response?.data?.error ||
  (err.code === "ECONNABORTED"
    ? "The server took too long to respond. Please try again."
    : "Couldn't reach the server. Please try again in a moment.");
