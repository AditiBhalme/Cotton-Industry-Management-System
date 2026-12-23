import {
  useState,
  useEffect,
  useCallback
} from "react";

import { getSuppliers } from "../services/supplierServices";

import {
  getPurchases,
  createPurchase,
  updatePurchase,
  deletePurchase
} from "../services/purchaseService";

import { getErrorMessage } from "../services/api";

// Today's date.

function getToday() {

  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");

}

const emptyForm = () => ({
  supplierId: "",
  date: getToday(),
  quantityKg: "",
  pricePerKg: ""
});

const currency = (amount) => {
  const num = Number(amount) || 0;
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

function Purchases() {

  const [suppliers, setSuppliers] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Load database records.

  const loadData = useCallback(async () => {

    setLoading(true);
    setError("");

    try {

      const [
        supplierData,
        purchaseData
      ] = await Promise.all([
        getSuppliers(),
        getPurchases()
      ]);

      setSuppliers(supplierData);
      setPurchases(purchaseData);

    } catch (error) {

      setError(getErrorMessage(error));

    } finally {

      setLoading(false);

    }

  }, []);

  useEffect(() => {

    queueMicrotask(() => {
      loadData();
    });

  }, [loadData]);

  // Calculate purchase amount.

  const totalAmount =
    Number(form.quantityKg) *
    Number(form.pricePerKg);

  const totalQuantity = purchases.reduce(
    (sum, purchase) =>
      sum + Number(purchase.quantityKg),
    0
  );

  const totalPurchaseValue = purchases.reduce(
    (sum, purchase) =>
      sum + Number(purchase.total),
    0
  );

  // Handle form changes.

  const handleChange = (event) => {

    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));

  };

  // Open purchase form.

  const handleAdd = () => {

    setForm(emptyForm());
    setEditingId(null);
    setError("");
    setMessage("");
    setShowForm(true);

  };

  // Add or update purchase.

  const handleSubmit = async (event) => {

    event.preventDefault();

    setError("");
    setMessage("");

    const purchaseData = {

      supplierId: Number(form.supplierId),

      date: form.date,

      quantityKg: Number(form.quantityKg),

      pricePerKg: Number(form.pricePerKg)

    };

    if (
      !purchaseData.supplierId ||
      !purchaseData.date ||
      !Number.isFinite(purchaseData.quantityKg) ||
      !Number.isFinite(purchaseData.pricePerKg) ||
      purchaseData.quantityKg <= 0 ||
      purchaseData.pricePerKg <= 0
    ) {

      setError(
        "Please enter valid purchase details."
      );

      return;

    }

    setSaving(true);

    try {

      if (editingId !== null) {

        const updatedPurchase =
          await updatePurchase(
            editingId,
            purchaseData
          );

        setPurchases((previous) =>
          previous.map((purchase) =>
            purchase.id === editingId
              ? updatedPurchase
              : purchase
          )
        );

        setMessage(
          "Purchase updated successfully."
        );

      } else {

        const newPurchase =
          await createPurchase(purchaseData);

        setPurchases((previous) => [
          ...previous,
          newPurchase
        ]);

        setMessage(
          "Purchase added successfully."
        );

      }

      setForm(emptyForm());
      setEditingId(null);
      setShowForm(false);

    } catch (error) {

      setError(getErrorMessage(error));

    } finally {

      setSaving(false);

    }

  };

  // Edit purchase.

  const handleEdit = (purchase) => {

    setForm({
      supplierId: String(purchase.supplierId),
      date: purchase.date,
      quantityKg: purchase.quantityKg,
      pricePerKg: purchase.pricePerKg
    });

    setEditingId(purchase.id);
    setShowForm(true);
    setMessage("");
    setError("");

  };

  // Delete purchase.

  const handleDelete = async (id) => {

    if (
      !window.confirm(
        "Are you sure you want to delete this purchase?"
      )
    ) {

      return;

    }

    setSaving(true);
    setMessage("");
    setError("");

    try {

      await deletePurchase(id);

      setPurchases((previous) =>
        previous.filter(
          (purchase) => purchase.id !== id
        )
      );

      if (editingId === id) {
        setForm(emptyForm());
        setEditingId(null);
        setShowForm(false);
      }

      setMessage(
        "Purchase deleted successfully."
      );

    } catch (error) {

      setError(getErrorMessage(error));

    } finally {

      setSaving(false);

    }

  };

  // Cancel purchase form.

  const handleCancel = () => {

    setForm(emptyForm());
    setEditingId(null);
    setShowForm(false);
    setError("");

  };

  // Search purchases.

  const searchText = search.trim().toLowerCase();

  const filteredPurchases = purchases.filter(
    (purchase) =>
      purchase.supplierName
        .toLowerCase()
        .includes(searchText) ||
      purchase.date.includes(searchText)
  );

  return (

    <div className="management-page">

      <div className="management-heading">

        <div>

          <h1>Cotton Purchase Management</h1>

          <p>
            Manage raw cotton purchases and supplier transactions.
            <span className="unit-hint">t (tonnes) = 1,000 kg</span>
          </p>

        </div>

        <div className="action-buttons">

          <button
            className="cancel-button"
            onClick={loadData}
            disabled={loading || saving}
          >
            Refresh
          </button>

          <button
            className="primary-button"
            onClick={handleAdd}
            disabled={loading || saving}
          >
            + Add Purchase
          </button>

        </div>

      </div>

      {/* Purchase Summary */}

      <div className="purchase-summary-grid">

        <div className="purchase-summary-card">

          <p>Total Purchases</p>

          <h2>{purchases.length.toLocaleString("en-IN")}</h2>

        </div>

        <div className="purchase-summary-card">

          <p>Total Cotton Purchased</p>

          <h2>{formatCompactKg(totalQuantity)}</h2>

        </div>

        <div className="purchase-summary-card">

          <p>Total Purchase Amount</p>

          <h2>{currency(totalPurchaseValue)}</h2>

        </div>

      </div>

      {message && (
        <div className="success-message" role="status">
          {message}
        </div>
      )}

      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}

      {/* Purchase Form */}

      {showForm && (

        <div className="management-card">

          <h2>
            {editingId !== null
              ? "Edit Purchase"
              : "Add New Purchase"}
          </h2>

          {suppliers.length === 0 && (

            <div className="error-message">
              Please add a supplier first.
            </div>

          )}

          <form onSubmit={handleSubmit}>

            <div className="management-form-grid">

              <div className="form-group">

                <label htmlFor="supplierId">
                  Select Supplier
                </label>

                <select
                  id="supplierId"
                  name="supplierId"
                  value={form.supplierId}
                  onChange={handleChange}
                  disabled={saving}
                  required
                >

                  <option value="">
                    Select Supplier
                  </option>

                  {suppliers.map((supplier) => (

                    <option
                      key={supplier.id}
                      value={supplier.id}
                    >
                      {supplier.name}
                    </option>

                  ))}

                </select>

              </div>

              <div className="form-group">

                <label htmlFor="purchaseDate">
                  Purchase Date
                </label>

                <input
                  id="purchaseDate"
                  type="date"
                  name="date"
                  value={form.date}
                  onChange={handleChange}
                  disabled={saving}
                  required
                />

              </div>

              <div className="form-group">

                <label htmlFor="quantityKg">
                  Cotton Quantity (kg)
                </label>

                <input
                  id="quantityKg"
                  type="number"
                  name="quantityKg"
                  min="0.01"
                  max="100000000"
                  step="0.01"
                  value={form.quantityKg}
                  onChange={handleChange}
                  disabled={saving}
                  required
                />

              </div>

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
                  value={form.pricePerKg}
                  onChange={handleChange}
                  disabled={saving}
                  required
                />

              </div>

            </div>

            <div className="amount-box">

              <span>Total Purchase Amount</span>

              <strong>{currency(totalAmount || 0)}</strong>

            </div>

            <div className="form-buttons">

              <button
                type="submit"
                className="primary-button"
                disabled={saving || suppliers.length === 0}
              >

                {saving
                  ? "Saving..."
                  : editingId !== null
                  ? "Update Purchase"
                  : "Save Purchase"}

              </button>

              <button
                type="button"
                className="cancel-button"
                onClick={handleCancel}
                disabled={saving}
              >
                Cancel
              </button>

            </div>

          </form>

        </div>

      )}

      {/* Purchase Records */}

      <div className="management-card">

        <div className="table-header">

          <h2>Purchase Records</h2>

          <input
            type="search"
            className="search-input"
            placeholder="Search purchases..."
            aria-label="Search purchases"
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
                <th>Purchase ID</th>
                <th>Supplier</th>
                <th>Date</th>
                <th>Quantity</th>
                <th>Price/kg</th>
                <th>Total Amount</th>
                <th>Actions</th>
              </tr>

            </thead>

            <tbody>

              {loading ? (

                <tr>

                  <td colSpan="7" className="empty-table">
                    Loading purchases...
                  </td>

                </tr>

              ) : filteredPurchases.length === 0 ? (

                <tr>

                  <td colSpan="7" className="empty-table">
                    No purchase records found.
                  </td>

                </tr>

              ) : (

                filteredPurchases.map((purchase) => (

                  <tr key={purchase.id}>

                    <td>{purchase.id}</td>

                    <td>{purchase.supplierName}</td>

                    <td>{purchase.date}</td>

                    <td>{purchase.quantityKg} kg</td>

                    <td>{currency(purchase.pricePerKg)}</td>

                    <td className="amount-text">
                      {currency(purchase.total)}
                    </td>

                    <td>

                      <div className="action-buttons">

                        <button
                          className="edit-button"
                          onClick={() => handleEdit(purchase)}
                          disabled={saving}
                        >
                          Edit
                        </button>

                        <button
                          className="delete-button"
                          onClick={() => handleDelete(purchase.id)}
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

export default Purchases;