import api from "./api";

// Get payment history

export const getPayments = async () => {
  const response = await api.get("/payments");

  return response.data;
};

// Get payment summary

export const getPaymentOverview = async () => {
  const response = await api.get(
    "/payments/overview"
  );

  return response.data;
};

// Get individual payment

export const getPaymentById = async (id) => {
  const response = await api.get(
    `/payments/${id}`
  );

  return response.data;
};

// Add payment

export const createPayment = async (payment) => {
  const response = await api.post(
    "/payments",
    payment
  );

  return response.data;
};

// Update payment

export const updatePayment = async (id, payment) => {
  const response = await api.put(
    `/payments/${id}`,
    payment
  );

  return response.data;
};

// Delete payment

export const deletePayment = async (id) => {
  const response = await api.delete(
    `/payments/${id}`
  );

  return response.data;
};