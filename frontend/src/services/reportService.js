import api from "./api";

export const getReports = async (
  from = "",
  to = ""
) => {
  const params = {};

  if (from) {
    params.from = from;
  }

  if (to) {
    params.to = to;
  }

  const response = await api.get(
    "/reports",
    {
      params,
    }
  );

  return response.data;
};