import api from "./api";

// Get all purchases.

export async function getPurchases() {

  const response = await api.get("/purchases");

  return response.data;

}

// Add purchase.

export async function createPurchase(purchase) {

  const response = await api.post(
    "/purchases",
    purchase
  );

  return response.data;

}

// Update purchase.

export async function updatePurchase(id, purchase) {

  const response = await api.put(
    `/purchases/${id}`,
    purchase
  );

  return response.data;

}

// Delete purchase.

export async function deletePurchase(id) {

  await api.delete(`/purchases/${id}`);

}