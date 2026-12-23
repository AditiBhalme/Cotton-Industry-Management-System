import api from "./api";

export const getProductions = async () => {
  const response = await api.get("/productions");

  return response.data;
};

export const getProductionById = async (id) => {
  const response = await api.get(`/productions/${id}`);

  return response.data;
};

export const createProduction = async (production) => {
  const response = await api.post(
    "/productions",
    production
  );

  return response.data;
};

export const updateProduction = async (id, production) => {
  const response = await api.put(
    `/productions/${id}`,
    production
  );

  return response.data;
};

export const deleteProduction = async (id) => {
  const response = await api.delete(
    `/productions/${id}`
  );

  return response.data;
};