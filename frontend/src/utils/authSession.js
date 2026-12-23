import { useSyncExternalStore } from "react";

let session = null;

let expiryTimer = null;

const listeners = new Set();

// Notify React components

function notifyListeners() {
  listeners.forEach((listener) => {
    listener();
  });
}

// Subscribe to session changes

function subscribe(listener) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

// Get current session

export function getSession() {
  return session;
}

// Save login session

export function saveSession(data) {
  const expiresAt = Date.parse(
    data.expiresAtUtc
  );

  if (
    !data.token ||
    !data.user ||
    !Number.isFinite(expiresAt) ||
    expiresAt <= Date.now()
  ) {
    throw new Error(
      "Invalid authentication response."
    );
  }

  clearTimeout(expiryTimer);

  session = {
    token: data.token,

    user: data.user,

    expiresAt,
  };

  const currentToken = session.token;

  // Automatically logout after token expiry

  expiryTimer = setTimeout(() => {
    clearSession(currentToken);
  }, expiresAt - Date.now());

  notifyListeners();
}

// Get JWT access token

export function getAccessToken() {
  if (!session) {
    return null;
  }

  if (session.expiresAt <= Date.now()) {
    clearSession(session.token);

    return null;
  }

  return session.token;
}

// Clear login session

export function clearSession(expectedToken) {
  if (
    expectedToken &&
    session?.token !== expectedToken
  ) {
    return;
  }

  clearTimeout(expiryTimer);

  expiryTimer = null;

  session = null;

  notifyListeners();
}

// React authentication hook

export function useSession() {
  return useSyncExternalStore(
    subscribe,
    getSession
  );
}