import {
  readRecords,
  calculateInventory
} from "./inventory";

// Format Indian currency.

export const currency = (amount) =>
  Number(amount).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR"
  });

// Format cotton quantity.

export const kg = (value) =>
  Number(value).toLocaleString("en-IN", {
    maximumFractionDigits: 2
  }) + " kg";

// Calculate total transaction amount.

function sumAmount(records, field) {

  return records.reduce(
    (sum, record) =>
      sum + Math.round(Number(record[field]) * 100),
    0
  ) / 100;

}

// Read all business records.

export function readBusinessData() {

  return {
    suppliers: readRecords("suppliers"),
    customers: readRecords("customers"),
    employees: readRecords("employees"),
    products: readRecords("products"),
    purchases: readRecords("purchases"),
    productions: readRecords("productions"),
    sales: readRecords("sales"),
    payments: readRecords("payments")
  };

}

// Calculate dashboard summary.

export function calculateSummary(data) {

  const inventory = calculateInventory(
    data.purchases,
    data.productions,
    data.sales,
    data.products
  );

  const totalPurchases = sumAmount(
    data.purchases,
    "total"
  );

  const totalSales = sumAmount(
    data.sales,
    "total"
  );

  const supplierPayments = sumAmount(
    data.payments.filter(
      (payment) => payment.purchaseId !== null &&
                   payment.purchaseId
    ),
    "amount"
  );

  const customerPayments = sumAmount(
    data.payments.filter(
      (payment) => payment.saleId !== null &&
                   payment.saleId
    ),
    "amount"
  );

  const pendingBatches = data.productions.filter(
    (production) =>
      production.status === "Pending"
  ).length;

  const approvedProduction = data.productions
    .filter(
      (production) =>
        production.status === "Approved"
    )
    .reduce(
      (sum, production) =>
        sum + Number(production.outputKg),
      0
    );

  const totalWaste = data.productions.reduce(
    (sum, production) =>
      sum + Number(production.wasteKg),
    0
  );

  return {
    totalPurchases,
    totalSales,

    rawStock: inventory.rawStock,
    finishedStock: inventory.finishedStock,

    supplierCount: data.suppliers.length,
    customerCount: data.customers.length,
    employeeCount: data.employees.length,

    pendingBatches,
    approvedProduction,
    totalWaste,

    payable: totalPurchases - supplierPayments,

    receivable: totalSales - customerPayments
  };

}

// Month names.

const months = [
  "Jan", "Feb", "Mar", "Apr",
  "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec"
];

// Calculate monthly report.

export function calculateMonthlyReport(data, year) {

  return months.map((month, index) => {

    const monthNumber =
      String(index + 1).padStart(2, "0");

    const period = `${year}-${monthNumber}`;

    const monthlyPurchases = data.purchases.filter(
      (purchase) => purchase.date.startsWith(period)
    );

    const monthlySales = data.sales.filter(
      (sale) => sale.date.startsWith(period)
    );

    const monthlyProduction = data.productions.filter(
      (production) =>
        production.status === "Approved" &&
        (
          production.inspection?.date ||
          production.date
        ).startsWith(period)
    );

    return {
      month,

      purchases: sumAmount(
        monthlyPurchases,
        "total"
      ),

      sales: sumAmount(
        monthlySales,
        "total"
      ),

      productionKg: monthlyProduction.reduce(
        (sum, production) =>
          sum + Number(production.outputKg),
        0
      )
    };

  });

}

// Get available report years.

export function getReportYears(data) {

  const currentYear = new Date().getFullYear();

  const years = new Set([currentYear]);

  const records = [
    ...data.purchases,
    ...data.sales,
    ...data.productions.map((production) => ({
      date:
        production.inspection?.date ||
        production.date
    }))
  ];

  records.forEach((record) => {

    const year = Number(record.date.slice(0, 4));

    if (Number.isInteger(year) && year > 0) {

      years.add(year);

    }

  });

  return Array.from(years).sort(
    (a, b) => b - a
  );

}