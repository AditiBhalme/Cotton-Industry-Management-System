import api from "./api";

// Get all user accounts

export const getUsers = async () => {
  const response = await api.get("/users");

  return response.data;
};

// Get individual user

export const getUserById = async (id) => {
  const response = await api.get(
    `/users/${id}`
  );

  return response.data;
};

// Create user account

export const createUser = async (user) => {
  const response = await api.post(
    "/users",
    user
  );

  return response.data;
};

// Activate or deactivate user

export const updateUserStatus = async (
  id,
  isActive
) => {
  const response = await api.put(
    `/users/${id}/status`,
    {
      isActive,
    }
  );

  return response.data;
};