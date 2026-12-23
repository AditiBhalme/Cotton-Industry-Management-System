import axios from "axios";

import {
  getAccessToken,
  clearSession,
} from "../utils/authSession";

// Backend API URL

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5080/api"
).replace(/\/+$/, "");

// Axios instance

const api = axios.create({

  baseURL: API_URL,

  headers: {
    "Content-Type": "application/json",
  },

  timeout: 90000,
});

// Add JWT to API requests

api.interceptors.request.use(
  (config) => {

    const path = config.url ?? "";

    // Only allow requests to our configured backend

    if (
      !path.startsWith("/") ||
      path.startsWith("//") ||
      path.includes("\\") ||
      config.baseURL !== API_URL
    ) {
      throw new Error(
        "Invalid API request URL."
      );
    }

    const token = getAccessToken();

    if (
      token &&
      path !== "/auth/login"
    ) {
      config.headers.Authorization =
        `Bearer ${token}`;

      config._sessionToken = token;
    }

    return config;
  },

  (error) => Promise.reject(error)
);

// Handle expired or invalid JWT

api.interceptors.response.use(
  (response) => response,

  (error) => {

    if (
      error.response?.status === 401 &&
      error.config?._sessionToken
    ) {
      clearSession(
        error.config._sessionToken
      );
    }

    return Promise.reject(error);
  }
);

// Handle API error messages

export function getErrorMessage(error) {
  if (!error.response) {
    return (
      error.message === "Invalid API request URL."
        ? error.message
        : "Unable to connect to the backend. Please check that the server is running."
    );
  }

  const status = error.response.status;

  const data = error.response.data;

  if (status === 429) {
    return "Too many login attempts. Please try again after one minute.";
  }

  if (
    data?.errors &&
    typeof data.errors === "object"
  ) {
    const messages = Object.values(data.errors)
      .flat()
      .join(" ");

    if (messages) {
      return messages;
    }
  }

  if (data?.message) {
    return data.message;
  }

  if (status === 401) {
    return "Your session is invalid or has expired. Please log in again.";
  }

  if (status === 403) {
    return "You do not have permission to perform this action.";
  }

  if (data?.title) {
    return data.title;
  }

  return `Request failed with status ${status}.`;
}

export default api;