import { useState, useEffect, useCallback } from "react";

import {
  getProductions,
  createProduction,
  updateProduction,
  deleteProduction,
} from "../services/productionService";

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
  productId: "",
  date: getToday(),
  inputKg: "",
  outputKg: "",
});

const formatQuantity = (value) =>
  Number(value).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });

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

function Production() {
  const [productions, setProductions] = useState([]);
  const [inventory, setInventory] = useState(null);

  const [form, setForm] = useState(createEmptyForm);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  // Load backend data

  const loadData = useCallback(async () => {
    try {
      setLoading(true);

      const [productionData, inventoryData] =
        await Promise.all([
          getProductions(),
          getInventory(),
        ]);

      setProductions(productionData);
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

  const rawStock = inventory?.rawStock ?? 0;

  const products = inventory?.productStocks ?? [];

  const editingRecord = productions.find(
    (production) => production.id === editingId
  );

  const availableStock =
    rawStock + (editingRecord?.inputKg ?? 0);

  // Calculate production waste

  const wasteKg =
    Number(form.inputKg) - Number(form.outputKg);

  const totalInput = productions.reduce(
    (total, production) => total + production.inputKg,
    0
  );

  const totalOutput = productions.reduce(
    (total, production) => total + production.outputKg,
    0
  );

  const totalWaste = productions.reduce(
    (total, production) => total + production.wasteKg,
    0
  );

  // Handle form input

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

  // Open add production form

  const handleAdd = () => {
    setForm(createEmptyForm());
    setEditingId(null);
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  // Add or update production

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const inputKg = Number(form.inputKg);
    const outputKg = Number(form.outputKg);

    if (!form.productId || !form.date) {
      setError("Please complete all required fields.");
      return;
    }

    if (
      !Number.isFinite(inputKg) ||
      !Number.isFinite(outputKg) ||
      inputKg <= 0 ||
      outputKg <= 0
    ) {
      setError("Enter valid input and output quantities.");
      return;
    }

    if (outputKg > inputKg) {
      setError("Output quantity cannot exceed input quantity.");
      return;
    }

    if (inputKg > availableStock) {
      setError("Insufficient raw cotton stock.");
      return;
    }

    const productionData = {
      productId: Number(form.productId),
      date: form.date,
      inputKg,
      outputKg,
    };

    try {
      setSaving(true);

      if (editingId !== null) {
        await updateProduction(
          editingId,
          productionData
        );

        setSuccess(
          "Production record updated successfully."
        );
      } else {
        await createProduction(productionData);

        setSuccess(
          "Production record added successfully."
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

  // Edit production

  const handleEdit = (production) => {
    if (production.status !== "Pending") {
      setError(
        "Only pending production records can be edited."
      );

      return;
    }

    setEditingId(production.id);

    setForm({
      productId: String(production.productId),
      date: production.date,
      inputKg: String(production.inputKg),
      outputKg: String(production.outputKg),
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  };

  // Delete production

  const handleDelete = async (production) => {
    if (production.status !== "Pending") {
      setError(
        "Only pending production records can be deleted."
      );

      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this production record?"
    );

    if (!confirmed) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      setSaving(true);

      await deleteProduction(production.id);

      if (editingId === production.id) {
        resetForm();
      }

      setSuccess(
        "Production record deleted successfully."
      );

      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Search productions

  const filteredProductions = productions.filter(
    (production) =>
      production.productName
        .toLowerCase()
        .includes(search.toLowerCase()) ||
      production.status
        .toLowerCase()
        .includes(search.toLowerCase()) ||
      production.date.includes(search)
  );

  return (
    <div className="management-page">

      {/* Page Heading */}

      <div className="management-heading">
        <div>
          <h1>Production Management</h1>

          <p>
            Manage cotton processing, production output
            and material waste.
            <span className="unit-hint">t (tonnes) = 1,000 kg</span>
          </p>
        </div>

        <button
          className="primary-button"
          onClick={handleAdd}
          disabled={loading || saving || !inventory}
        >
          + Add Production
        </button>
      </div>

      {/* Success and Error Messages */}

      {success && (
        <div className="success-message" role="status">
          {success}
        </div>
      )}

      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}

      {/* Production Summary */}

      <div className="purchase-summary-grid">

        <div className="purchase-summary-card">
          <p>Available Raw Cotton</p>

          <h2>
            {formatCompactKg(rawStock)}
          </h2>
        </div>

        <div className="purchase-summary-card">
          <p>Total Input</p>

          <h2>
            {formatCompactKg(totalInput)}
          </h2>
        </div>

        <div className="purchase-summary-card">
          <p>Total Production Output</p>

          <h2>
            {formatCompactKg(totalOutput)}
          </h2>
        </div>

        <div className="purchase-summary-card">
          <p>Total Production Waste</p>

          <h2>
            {formatCompactKg(totalWaste)}
          </h2>
        </div>

      </div>

      {/* Raw Stock Warning */}

      {inventory && inventory.lowStock && (
        <div className="stock-warning">
          Raw cotton stock has reached the reorder level.
          Please purchase additional cotton.
        </div>
      )}

      {/* Production Form */}

      {showForm && (
        <div className="management-card">

          <h2>
            {editingId !== null
              ? "Edit Production"
              : "New Production Record"}
          </h2>

          <form onSubmit={handleSubmit}>

            <div className="management-form-grid">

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

                {products.length === 0 && (
                  <small>
                    Add a product from the Inventory page first.
                  </small>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="date">
                  Production Date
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

              <div className="form-group">
                <label htmlFor="inputKg">
                  Raw Cotton Input (kg)
                </label>

                <input
                  id="inputKg"
                  type="number"
                  name="inputKg"
                  min="0.01"
                  max={availableStock}
                  step="0.01"
                  placeholder="Enter input quantity"
                  value={form.inputKg}
                  onChange={handleChange}
                  required
                />

                <small>
                  Available: {formatQuantity(availableStock)} kg
                </small>
              </div>

              <div className="form-group">
                <label htmlFor="outputKg">
                  Production Output (kg)
                </label>

                <input
                  id="outputKg"
                  type="number"
                  name="outputKg"
                  min="0.01"
                  step="0.01"
                  placeholder="Enter output quantity"
                  value={form.outputKg}
                  onChange={handleChange}
                  required
                />
              </div>

            </div>

            {/* Automatically Calculated Waste */}

            <div className="production-waste-box">
              <p>Calculated Production Waste</p>

              <h2>
                {wasteKg >= 0
                  ? `${formatQuantity(wasteKg)} kg`
                  : "Invalid quantity"}
              </h2>
            </div>

            {wasteKg < 0 && (
              <div className="error-message">
                Output cannot exceed input quantity.
              </div>
            )}

            <div className="form-buttons">

              <button
                type="submit"
                className="primary-button"
                disabled={saving || loading || !inventory}
              >
                {saving
                  ? "Saving..."
                  : editingId !== null
                    ? "Update Production"
                    : "Save Production"}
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

      {/* Production Records Table */}

      <div className="management-card">

        <div className="table-header">
          <h2>Production Records</h2>

          <input
            type="search"
            className="search-input"
            placeholder="Search production..."
            aria-label="Search production records"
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
                <th>Date</th>
                <th>Product</th>
                <th>Input (kg)</th>
                <th>Output (kg)</th>
                <th>Waste (kg)</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="7" className="empty-table">
                    Loading production records...
                  </td>
                </tr>
              ) : filteredProductions.length === 0 ? (
                <tr>
                  <td colSpan="7" className="empty-table">
                    No production records found.
                  </td>
                </tr>
              ) : (
                filteredProductions.map((production) => (

                  <tr key={production.id}>

                    <td>{production.date}</td>

                    <td>{production.productName}</td>

                    <td>
                      {formatQuantity(production.inputKg)}
                    </td>

                    <td>
                      {formatQuantity(production.outputKg)}
                    </td>

                    <td>
                      {formatQuantity(production.wasteKg)}
                    </td>

                    <td>
                      <span
                        className={`production-status ${production.status.toLowerCase()}`}
                      >
                        {production.status}
                      </span>
                    </td>

                    <td>
                      {production.status === "Pending" ? (
                        <div className="action-buttons">

                          <button
                            className="edit-button"
                            onClick={() =>
                              handleEdit(production)
                            }
                            disabled={saving}
                          >
                            Edit
                          </button>

                          <button
                            className="delete-button"
                            onClick={() =>
                              handleDelete(production)
                            }
                            disabled={saving}
                          >
                            Delete
                          </button>

                        </div>
                      ) : (
                        <span>Locked</span>
                      )}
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

export default Production;