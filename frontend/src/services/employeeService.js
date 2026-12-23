import api from "./api";

// Get all employees

export const getEmployees = async () => {
  const response = await api.get("/employees");

  return response.data;
};

// Get individual employee

export const getEmployeeById = async (id) => {
  const response = await api.get(
    `/employees/${id}`
  );

  return response.data;
};

// Add employee

export const createEmployee = async (employee) => {
  const response = await api.post(
    "/employees",
    employee
  );

  return response.data;
};

// Update employee

export const updateEmployee = async (
  id,
  employee
) => {
  const response = await api.put(
    `/employees/${id}`,
    employee
  );

  return response.data;
};

// Delete employee

export const deleteEmployee = async (id) => {
  const response = await api.delete(
    `/employees/${id}`
  );

  return response.data;
};