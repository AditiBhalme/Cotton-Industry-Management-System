// Read records from local storage.

export function readRecords(key) {

  try {

    const records = JSON.parse(
      localStorage.getItem(key) || "[]"
    );

    return Array.isArray(records) ? records : [];

  } catch {

    return [];

  }

}

// Calculate inventory stock.

export function calculateInventory(
  purchases,
  productions,
  sales,
  products
) {

  // Total raw cotton purchased.

  const totalPurchased = purchases.reduce(
    (sum, purchase) =>
      sum + Number(purchase.quantityKg),
    0
  );

  // Raw cotton used in production.

  const totalUsed = productions.reduce(
    (sum, production) =>
      sum + Number(production.inputKg),
    0
  );

  // Remaining raw cotton.

  const rawStock = totalPurchased - totalUsed;

  // Calculate individual product stock.

  const productStocks = products.map((product) => {

    const approvedOutput = productions
      .filter(
        (production) =>
          production.productId === product.id &&
          production.status === "Approved"
      )
      .reduce(
        (sum, production) =>
          sum + Number(production.outputKg),
        0
      );

    const soldQuantity = sales
      .filter(
        (sale) => sale.productId === product.id
      )
      .reduce(
        (sum, sale) =>
          sum + Number(sale.quantityKg),
        0
      );

    return {
      ...product,
      stockKg: approvedOutput - soldQuantity
    };

  });

  const finishedStock = productStocks.reduce(
    (sum, product) =>
      sum + product.stockKg,
    0
  );

  return {
    totalPurchased,
    totalUsed,
    rawStock,
    finishedStock,
    productStocks
  };

}