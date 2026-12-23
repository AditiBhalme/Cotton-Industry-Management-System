import api from "./api";

// Get all suppliers.

export async function getSuppliers() {

  const response = await api.get("/suppliers");

  return response.data;

}

// Get supplier by ID.

export async function getSupplierById(id) {

  const response = await api.get(
    `/suppliers/${id}`
  );

  return response.data;

}

// Add supplier.

export async function createSupplier(supplier) {

  const response = await api.post(
    "/suppliers",
    supplier
  );

  return response.data;

}

// Update supplier.

export async function updateSupplier(id, supplier) {

  const response = await api.put(
    `/suppliers/${id}`,
    supplier
  );

  return response.data;

}

// Delete supplier.

export async function deleteSupplier(id) {

  await api.delete(`/suppliers/${id}`);

}