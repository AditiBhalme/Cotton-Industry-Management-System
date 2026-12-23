import api from "./api";

export const getQualityRecords = async () => {
  const response = await api.get("/quality");

  return response.data;
};

export const getQualityRecordById = async (productionId) => {
  const response = await api.get(
    `/quality/${productionId}`
  );

  return response.data;
};

export const inspectProduction = async (
  productionId,
  inspection
) => {
  const response = await api.post(
    `/quality/${productionId}/inspect`,
    inspection
  );

  return response.data;
};