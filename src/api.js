import axios from "axios";

const API_BASE =
  process.env.REACT_APP_API_URL || "https://newsaggregator-backend-ijc1.onrender.com";

const TOKEN_KEY = "curator.token";

export const getToken = () => {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setToken = (token) => {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Storage blocked: the session lasts until the tab closes
  }
};

// Render's free tier sleeps when idle; a cold start can take close to a minute.
export const api = axios.create({ baseURL: API_BASE, timeout: 90000 });

// Send the login token unless a request opts out (the guest news feed does, so an
// expired token can never break browsing).
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token && !config.guest) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// A rejected token means the session is over: tell the app so it can sign out.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && err.config?.headers?.Authorization) {
      setToken(null);
      window.dispatchEvent(new Event("curator:signed-out"));
    }
    return Promise.reject(err);
  }
);

export const errorMessage = (err) =>
  err.response?.data?.error ||
  (err.code === "ECONNABORTED"
    ? "The server took too long to respond. Please try again."
    : "Couldn't reach the server. Please try again in a moment.");
