import {
  useState,
  useEffect,
  useCallback,
} from "react";

import {
  getSales,
  createSale,
  updateSale,
  deleteSale,
} from "../services/saleService";

import { getCustomers } from "../services/customerService";

import { getInventory } from "../services/inventoryService";

import { getErrorMessage } from "../services/api";

function getToday() {
  const date = new Date();

  return [
    date.getFullYear(),

    String(date.getMonth() + 1).padStart(2, "0"),

    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

const createEmptyForm = () => ({
  customerId: "",
  productId: "",
  date: getToday(),
  quantityKg: "",
  pricePerKg: "",
});

const formatCurrency = (value) => {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";

  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
  if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(1)}K`;
  return `${sign}₹${abs.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
};

const formatCompactKg = (value) => {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";

  if (abs >= 1000) {
    return `${sign}${(abs / 1000).toLocaleString("en-IN", {
      maximumFractionDigits: 1,
    })} t`;
  }
  return `${sign}${abs.toLocaleString("en-IN", { maximumFractionDigits: 0 })} kg`;
};

const formatQuantity = (value) =>
  Number(value).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });

function Sales() {
  const [sales, setSales] = useState([]);

  const [customers, setCustomers] = useState([]);

  const [inventory, setInventory] = useState(null);

  const [form, setForm] = useState(createEmptyForm);

  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [success, setSuccess] = useState("");

  const [error, setError] = useState("");

  // Load data from backend

  const loadData = useCallback(async () => {
    try {
      setLoading(true);

      const [
        salesData,
        customerData,
        inventoryData,
      ] = await Promise.all([
        getSales(),
        getCustomers(),
        getInventory(),
      ]);

      setSales(salesData);

      setCustomers(customerData);

      setInventory(inventoryData);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadData();
    });
  }, [loadData]);

  // Product stock

  const products = inventory?.productStocks ?? [];

  const selectedProduct = products.find(
    (product) =>
      product.id === Number(form.productId)
  );

  const editingSale = sales.find(
    (sale) => sale.id === editingId
  );

  const originalQuantity =
    editingSale?.productId === Number(form.productId)
      ? editingSale.quantityKg
      : 0;

  const availableStock = Math.round(
    (
      (selectedProduct?.stockKg ?? 0) +
      originalQuantity
    ) * 100
  ) / 100;

  // Calculate sales amount

  const totalAmount =
    Number(form.quantityKg) *
    Number(form.pricePerKg);

  const totalSalesValue = sales.reduce(
    (total, sale) => total + sale.total,
    0
  );

  const totalQuantitySold = sales.reduce(
    (total, sale) => total + sale.quantityKg,
    0
  );

  // Handle input changes

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,

      [name]: value,
    }));
  };

  // Reset form

  const resetForm = () => {
    setForm(createEmptyForm());

    setEditingId(null);

    setShowForm(false);
  };

  // Open add sales form

  const handleAdd = () => {
    setForm(createEmptyForm());

    setEditingId(null);

    setError("");

    setSuccess("");

    setShowForm(true);
  };

  // Save sales record

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");

    setSuccess("");

    const quantityKg = Number(form.quantityKg);

    const pricePerKg = Number(form.pricePerKg);

    if (
      !form.customerId ||
      !form.productId ||
      !form.date
    ) {
      setError("Please complete all required fields.");

      return;
    }

    if (
      !Number.isFinite(quantityKg) ||
      !Number.isFinite(pricePerKg) ||
      quantityKg <= 0 ||
      pricePerKg <= 0
    ) {
      setError(
        "Enter valid quantity and price values."
      );

      return;
    }

    if (quantityKg > availableStock) {
      setError(
        `Insufficient stock. Only ${availableStock} kg is available.`
      );

      return;
    }

    const saleData = {
      customerId: Number(form.customerId),

      productId: Number(form.productId),

      date: form.date,

      quantityKg,

      pricePerKg,
    };

    try {
      setSaving(true);

      if (editingId !== null) {
        await updateSale(
          editingId,
          saleData
        );

        setSuccess(
          "Sales record updated successfully."
        );
      } else {
        await createSale(saleData);

        setSuccess(
          "Sales record added successfully."
        );
      }

      resetForm();

      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Edit sale

  const handleEdit = (sale) => {
    setEditingId(sale.id);

    setForm({
      customerId: String(sale.customerId),

      productId: String(sale.productId),

      date: sale.date,

      quantityKg: String(sale.quantityKg),

      pricePerKg: String(sale.pricePerKg),
    });

    setSuccess("");

    setError("");

    setShowForm(true);
  };

  // Delete sale

  const handleDelete = async (sale) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this sales record?"
    );

    if (!confirmed) {
      return;
    }

    setSuccess("");

    setError("");

    try {
      setSaving(true);

      await deleteSale(sale.id);

      if (editingId === sale.id) {
        resetForm();
      }

      setSuccess(
        "Sales record deleted successfully."
      );

      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Search sales records

  const searchTerm = search.trim().toLowerCase();

  const filteredSales = sales.filter(
    (sale) =>
      sale.customerName
        .toLowerCase()
        .includes(searchTerm) ||

      sale.productName
        .toLowerCase()
        .includes(searchTerm) ||

      sale.date.includes(searchTerm) ||

      String(sale.id).includes(searchTerm)
  );

  return (
    <div className="management-page">

      {/* Page Heading */}

      <div className="management-heading">

        <div>

          <h1>Sales Management</h1>

          <p>
            Manage cotton product sales, customer
            orders and available finished stock.
            <span className="unit-hint">t (tonnes) = 1,000 kg</span>
          </p>

        </div>

        <button
          className="primary-button"
          onClick={handleAdd}
          disabled={loading || saving || !inventory}
        >
          + Add Sale
        </button>

      </div>

      {/* Success Message */}

      {success && (
        <div
          className="success-message"
          role="status"
        >
          {success}
        </div>
      )}

      {/* Error Message */}

      {error && (
        <div
          className="error-message"
          role="alert"
        >
          {error}
        </div>
      )}

      {/* Sales Summary Cards */}

      <div
        className="purchase-summary-grid"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}
      >

        <div className="purchase-summary-card">

          <p>Total Sales Records</p>

          <h2>{sales.length.toLocaleString("en-IN")}</h2>

        </div>

        <div className="purchase-summary-card">

          <p>Total Quantity Sold</p>

          <h2>
            {formatCompactKg(totalQuantitySold)}
          </h2>

        </div>

        <div className="purchase-summary-card">

          <p>Total Sales Value</p>

          <h2>
            {formatCurrency(totalSalesValue)}
          </h2>

        </div>

        <div className="purchase-summary-card">

          <p>Available Finished Stock</p>

          <h2
            style={
              (inventory?.finishedStock ?? 0) < 0
                ? { color: "#b91c1c" }
                : undefined
            }
          >
            {formatCompactKg(
              inventory?.finishedStock ?? 0
            )}
          </h2>

        </div>

      </div>

      {/* Sales Form */}

      {showForm && (
        <div className="management-card">

          <h2>
            {editingId !== null
              ? "Edit Sales Record"
              : "Add New Sale"}
          </h2>

          <form onSubmit={handleSubmit}>

            <div className="management-form-grid">

              {/* Customer */}

              <div className="form-group">

                <label htmlFor="customerId">
                  Customer
                </label>

                <select
                  id="customerId"
                  name="customerId"
                  value={form.customerId}
                  onChange={handleChange}
                  required
                >

                  <option value="">
                    Select Customer
                  </option>

                  {customers.map((customer) => (

                    <option
                      key={customer.id}
                      value={customer.id}
                    >
                      {customer.name}
                    </option>

                  ))}

                </select>

                {customers.length === 0 && (
                  <small>
                    Add a customer from the Customers page.
                  </small>
                )}

              </div>

              {/* Product */}

              <div className="form-group">

                <label htmlFor="productId">
                  Product
                </label>

                <select
                  id="productId"
                  name="productId"
                  value={form.productId}
                  onChange={handleChange}
                  required
                >

                  <option value="">
                    Select Product
                  </option>

                  {products.map((product) => (

                    <option
                      key={product.id}
                      value={product.id}
                    >
                      {product.name}
                    </option>

                  ))}

                </select>

                {selectedProduct && (

                  <small
                    className={
                      availableStock > 0
                        ? "stock-available"
                        : "stock-unavailable"
                    }
                  >
                    Available Stock:{" "}
                    {formatQuantity(availableStock)} kg
                  </small>

                )}

              </div>

              {/* Sales Date */}

              <div className="form-group">

                <label htmlFor="date">
                  Sales Date
                </label>

                <input
                  id="date"
                  type="date"
                  name="date"
                  value={form.date}
                  onChange={handleChange}
                  required
                />

              </div>

              {/* Quantity */}

              <div className="form-group">

                <label htmlFor="quantityKg">
                  Quantity (kg)
                </label>

                <input
                  id="quantityKg"
                  type="number"
                  name="quantityKg"
                  min="0.01"
                  max="100000000"
                  step="0.01"
                  placeholder="Enter quantity"
                  value={form.quantityKg}
                  onChange={handleChange}
                  required
                />

              </div>

              {/* Price */}

              <div className="form-group">

                <label htmlFor="pricePerKg">
                  Price per kg (₹)
                </label>

                <input
                  id="pricePerKg"
                  type="number"
                  name="pricePerKg"
                  min="0.01"
                  max="1000000"
                  step="0.01"
                  placeholder="Enter price per kg"
                  value={form.pricePerKg}
                  onChange={handleChange}
                  required
                />

              </div>

            </div>

            {/* Total Amount */}

            <div className="amount-box">

              <p>Total Sales Amount</p>

              <h2 className="amount-text">
                {formatCurrency(totalAmount)}
              </h2>

            </div>

            {Number(form.quantityKg) > availableStock &&
              selectedProduct && (

                <div className="error-message">
                  Sales quantity exceeds available stock.
                </div>

              )}

            {/* Form Buttons */}

            <div className="form-buttons">

              <button
                type="submit"
                className="primary-button"
                disabled={
                  saving ||
                  loading ||
                  !inventory
                }
              >
                {saving
                  ? "Saving..."
                  : editingId !== null
                    ? "Update Sale"
                    : "Save Sale"}
              </button>

              <button
                type="button"
                className="cancel-button"
                onClick={resetForm}
                disabled={saving}
              >
                Cancel
              </button>

            </div>

          </form>

        </div>
      )}

      {/* Sales Records Table */}

      <div className="management-card">

        <div className="table-header">

          <h2>Sales Records</h2>

          <input
            type="search"
            className="search-input"
            placeholder="Search sales..."
            aria-label="Search sales"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />

        </div>

        <div className="table-responsive">

          <table className="management-table">

            <thead>

              <tr>
                <th>ID</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Product</th>
                <th>Quantity (kg)</th>
                <th>Price/kg</th>
                <th>Total Amount</th>
                <th>Actions</th>
              </tr>

            </thead>

            <tbody>

              {loading ? (

                <tr>

                  <td
                    colSpan={8}
                    className="empty-table"
                  >

                    Loading sales records...

                  </td>

                </tr>

              ) : filteredSales.length === 0 ? (

                <tr>

                  <td
                    colSpan={8}
                    className="empty-table"
                  >

                    No sales records found.

                  </td>

                </tr>

              ) : (

                filteredSales.map((sale) => (

                  <tr key={sale.id}>

                    <td>#{sale.id}</td>

                    <td>{sale.date}</td>

                    <td>{sale.customerName}</td>

                    <td>{sale.productName}</td>

                    <td>
                      {formatQuantity(sale.quantityKg)}
                    </td>

                    <td>
                      {formatCurrency(sale.pricePerKg)}
                    </td>

                    <td>
                      {formatCurrency(sale.total)}
                    </td>

                    <td>

                      <div className="action-buttons">

                        <button
                          className="edit-button"
                          onClick={() =>
                            handleEdit(sale)
                          }
                          disabled={saving}
                        >
                          Edit
                        </button>

                        <button
                          className="delete-button"
                          onClick={() =>
                            handleDelete(sale)
                          }
                          disabled={saving}
                        >
                          Delete
                        </button>

                      </div>

                    </td>

                  </tr>

                ))

              )}

            </tbody>

          </table>

        </div>

      </div>

    </div>
  );
}

export default Sales;