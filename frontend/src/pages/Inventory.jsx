import {
  useState,
  useEffect,
  useCallback
} from "react";

import {
  getInventory,
  createProduct,
  updateProduct,
  deleteProduct,
  updateReorderLevel
} from "../services/inventoryService";

import { getErrorMessage } from "../services/api";

function Inventory() {

  const [inventory, setInventory] = useState(null);
  const [productName, setProductName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [levelInput, setLevelInput] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Format quantity.

  const kg = (value) => {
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

  // Load inventory from API.

  const loadInventory = useCallback(async () => {

    setLoading(true);
    setError("");

    try {

      const data = await getInventory();

      setInventory(data);

      setLevelInput(data.reorderLevel);

    } catch (error) {

      setError(getErrorMessage(error));

    } finally {

      setLoading(false);

    }

  }, []);

  useEffect(() => {

    queueMicrotask(() => {
      loadInventory();
    });

  }, [loadInventory]);

  // Open product form.

  const handleAdd = () => {

    setProductName("");
    setEditingId(null);
    setShowForm(true);
    setMessage("");
    setError("");

  };

  // Add or update product.

  const handleSubmit = async (event) => {

    event.preventDefault();

    const name = productName.trim();

    if (!name) {

      setError("Enter a product name.");

      return;

    }

    setSaving(true);
    setMessage("");
    setError("");

    try {

      if (editingId !== null) {

        await updateProduct(
          editingId,
          { name }
        );

        setMessage(
          "Product updated successfully."
        );

      } else {

        await createProduct({ name });

        setMessage(
          "Product added successfully."
        );

      }

      setFormClosed();

      await loadInventory();

    } catch (error) {

      setError(getErrorMessage(error));

    } finally {

      setSaving(false);

    }

  };

  // Close product form.

  const setFormClosed = () => {

    setProductName("");
    setEditingId(null);
    setShowForm(false);

  };

  // Edit product.

  const handleEdit = (product) => {

    setProductName(product.name);
    setEditingId(product.id);
    setShowForm(true);
    setMessage("");
    setError("");

  };

  // Delete product.

  const handleDelete = async (id) => {

    if (
      !window.confirm(
        "Are you sure you want to delete this product?"
      )
    ) {

      return;

    }

    setSaving(true);
    setError("");
    setMessage("");

    try {

      await deleteProduct(id);

      if (editingId === id) {

        setFormClosed();

      }

      setMessage(
        "Product deleted successfully."
      );

      await loadInventory();

    } catch (error) {

      setError(getErrorMessage(error));

    } finally {

      setSaving(false);

    }

  };

  // Update reorder level.

  const handleReorder = async (event) => {

    event.preventDefault();

    const level = Number(levelInput);

    if (
      levelInput === "" ||
      !Number.isFinite(level) ||
      level < 0
    ) {

      setError(
        "Enter a valid reorder level."
      );

      return;

    }

    setSaving(true);
    setError("");
    setMessage("");

    try {

      await updateReorderLevel(level);

      setMessage(
        "Reorder level updated successfully."
      );

      await loadInventory();

    } catch (error) {

      setError(getErrorMessage(error));

    } finally {

      setSaving(false);

    }

  };

  const busy = loading || saving;

  return (

    <div className="management-page">

      <div className="management-heading">

        <div>

          <h1>Inventory Management</h1>

          <p>
            Monitor raw cotton and finished product stock.
            <span className="unit-hint">t (tonnes) = 1,000 kg</span>
          </p>

        </div>

        <div className="action-buttons">

          <button
            className="cancel-button"
            onClick={loadInventory}
            disabled={busy}
          >
            Refresh
          </button>

          <button
            className="primary-button"
            onClick={handleAdd}
            disabled={busy || !inventory}
          >
            + Add Product
          </button>

        </div>

      </div>

      {loading && (

        <div className="management-card">
          Loading inventory...
        </div>

      )}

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

      {inventory && (

        <>

          {/* Inventory Summary */}

          <div className="inventory-summary-grid">

            <div className="purchase-summary-card">

              <p>Total Purchased</p>

              <h2>{kg(inventory.totalPurchased)}</h2>

            </div>

            <div className="purchase-summary-card">

              <p>Used in Production</p>

              <h2>{kg(inventory.totalUsed)}</h2>

            </div>

            <div className="purchase-summary-card">

              <p>Available Raw Cotton</p>

              <h2>{kg(inventory.rawStock)}</h2>

            </div>

            <div className="purchase-summary-card">

              <p>Finished Product Stock</p>

              <h2
                style={
                  inventory.finishedStock < 0
                    ? { color: "#b91c1c" }
                    : undefined
                }
              >
                {kg(inventory.finishedStock)}
              </h2>

            </div>

          </div>

          {/* Low Stock Alert */}

          {inventory.lowStock && (

            <div className="stock-warning" role="status">

              <strong>Low Stock Alert!</strong>

              <p>

                Available stock: {kg(inventory.rawStock)}.
                Reorder level: {kg(inventory.reorderLevel)}.

              </p>

            </div>

          )}

          {/* Reorder Level */}

          <div className="management-card">

            <h2>Stock Reorder Level</h2>

            <form
              className="reorder-form"
              onSubmit={handleReorder}
            >

              <div className="form-group">

                <label htmlFor="reorderLevel">
                  Minimum Stock Level (kg)
                </label>

                <input
                  id="reorderLevel"
                  type="number"
                  min="0"
                  max="100000000"
                  step="0.01"
                  value={levelInput}
                  onChange={(event) =>
                    setLevelInput(event.target.value)
                  }
                  disabled={busy}
                  required
                />

              </div>

              <button
                type="submit"
                className="primary-button"
                disabled={busy}
              >
                Update Level
              </button>

            </form>

          </div>

          {/* Add Product Form */}

          {showForm && (

            <div className="management-card">

              <h2>

                {editingId !== null
                  ? "Edit Product"
                  : "Add Finished Product"}

              </h2>

              <form onSubmit={handleSubmit}>

                <div className="form-group">

                  <label htmlFor="productName">
                    Product Name
                  </label>

                  <input
                    id="productName"
                    type="text"
                    placeholder="Enter product name"
                    value={productName}
                    onChange={(event) =>
                      setProductName(event.target.value)
                    }
                    maxLength={120}
                    disabled={busy}
                    required
                  />

                </div>

                <div className="form-buttons">

                  <button
                    type="submit"
                    className="primary-button"
                    disabled={busy}
                  >

                    {saving ? "Saving..." :
                      editingId !== null
                        ? "Update Product"
                        : "Save Product"}

                  </button>

                  <button
                    type="button"
                    className="cancel-button"
                    onClick={setFormClosed}
                    disabled={busy}
                  >
                    Cancel
                  </button>

                </div>

              </form>

            </div>

          )}

          {/* Product Table */}

          <div className="management-card">

            <h2>Finished Product Inventory</h2>

            <div className="table-responsive">

              <table className="management-table">

                <thead>

                  <tr>
                    <th>Product ID</th>
                    <th>Product Name</th>
                    <th>Available Stock</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>

                </thead>

                <tbody>

                  {inventory.productStocks.length === 0 ? (

                    <tr>

                      <td colSpan="5" className="empty-table">
                        No products found.
                      </td>

                    </tr>

                  ) : (

                    inventory.productStocks.map((product) => (

                      <tr key={product.id}>

                        <td>{product.id}</td>

                        <td>{product.name}</td>

                        <td>{kg(product.stockKg)}</td>

                        <td>

                          <span
                            className={
                              product.stockKg > 0
                                ? "stock-available"
                                : "stock-unavailable"
                            }
                          >

                            {product.stockKg > 0
                              ? "In Stock"
                              : "Out of Stock"}

                          </span>

                        </td>

                        <td>

                          <div className="action-buttons">

                            <button
                              className="edit-button"
                              onClick={() =>
                                handleEdit(product)
                              }
                              disabled={busy}
                            >
                              Edit
                            </button>

                            <button
                              className="delete-button"
                              onClick={() =>
                                handleDelete(product.id)
                              }
                              disabled={busy}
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

        </>

      )}

    </div>

  );

}

export default Inventory;