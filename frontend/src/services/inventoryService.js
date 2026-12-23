import api from "./api";

// Get inventory.

export async function getInventory() {

  const response = await api.get("/inventory");

  return response.data;

}

// Get products.

export async function getProducts() {

  const response = await api.get("/products");

  return response.data;

}

// Add product.

export async function createProduct(product) {

  const response = await api.post(
    "/products",
    product
  );

  return response.data;

}

// Update product.

export async function updateProduct(id, product) {

  const response = await api.put(
    `/products/${id}`,
    product
  );

  return response.data;

}

// Delete product.

export async function deleteProduct(id) {

  await api.delete(`/products/${id}`);

}

// Update minimum stock level.

export async function updateReorderLevel(level) {

  const response = await api.put(
    "/inventory/reorder-level",
    {
      reorderLevelKg: level
    }
  );

  return response.data;

}