import {
  useState,
  useEffect,
  useCallback
} from "react";

import {
  getSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier
} from "../services/supplierServices";

import {
  getErrorMessage
} from "../services/api";

const emptyForm = {
  name: "",
  phone: "",
  address: ""
};

function Suppliers() {

  const [suppliers, setSuppliers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Load suppliers from PostgreSQL.

  const loadSuppliers = useCallback(async () => {

    setLoading(true);
    setError("");

    try {

      const data = await getSuppliers();

      setSuppliers(data);

    } catch (error) {

      setError(getErrorMessage(error));

    } finally {

      setLoading(false);

    }

  }, []);

  // Load suppliers when page opens.

  useEffect(() => {

    queueMicrotask(() => {
      loadSuppliers();
    });

  }, [loadSuppliers]);

  // Handle input changes.

  const handleChange = (event) => {

    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));

  };

  // Open add supplier form.

  const handleAdd = () => {

    setForm(emptyForm);
    setEditingId(null);
    setMessage("");
    setError("");
    setShowForm(true);

  };

  // Add or update supplier.

  const handleSubmit = async (event) => {

    event.preventDefault();

    setMessage("");
    setError("");

    const supplierData = {

      name: form.name.trim(),

      phone: form.phone.trim(),

      address: form.address.trim()

    };

    if (
      !supplierData.name ||
      !supplierData.phone ||
      !supplierData.address
    ) {

      setError(
        "Please enter all supplier details."
      );

      return;

    }

    setSaving(true);

    try {

      if (editingId !== null) {

        // PUT request.

        const updatedSupplier =
          await updateSupplier(
            editingId,
            supplierData
          );

        setSuppliers((previous) =>
          previous.map((supplier) =>
            supplier.id === editingId
              ? updatedSupplier
              : supplier
          )
        );

        setMessage(
          "Supplier updated successfully."
        );

      } else {

        // POST request.

        const newSupplier =
          await createSupplier(supplierData);

        setSuppliers((previous) => [
          ...previous,
          newSupplier
        ]);

        setMessage(
          "Supplier added successfully."
        );

      }

      setForm(emptyForm);
      setEditingId(null);
      setShowForm(false);

    } catch (error) {

      setError(getErrorMessage(error));

    } finally {

      setSaving(false);

    }

  };

  // Edit supplier.

  const handleEdit = (supplier) => {

    setForm({
      name: supplier.name,
      phone: supplier.phone,
      address: supplier.address
    });

    setEditingId(supplier.id);
    setMessage("");
    setError("");
    setShowForm(true);

  };

  // Delete supplier.

  const handleDelete = async (id) => {

    const confirmed = window.confirm(
      "Are you sure you want to delete this supplier?"
    );

    if (!confirmed) {
      return;
    }

    setSaving(true);
    setMessage("");
    setError("");

    try {

      // DELETE request.

      await deleteSupplier(id);

      setSuppliers((previous) =>
        previous.filter(
          (supplier) => supplier.id !== id
        )
      );

      if (editingId === id) {

        setForm(emptyForm);
        setEditingId(null);
        setShowForm(false);

      }

      setMessage(
        "Supplier deleted successfully."
      );

    } catch (error) {

      setError(getErrorMessage(error));

    } finally {

      setSaving(false);

    }

  };

  // Cancel form.

  const handleCancel = () => {

    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
    setError("");

  };

  // Search supplier records.

  const searchText =
    search.trim().toLowerCase();

  const filteredSuppliers = suppliers.filter(
    (supplier) =>
      supplier.name
        .toLowerCase()
        .includes(searchText) ||
      supplier.phone
        .toLowerCase()
        .includes(searchText) ||
      supplier.address
        .toLowerCase()
        .includes(searchText)
  );

  return (

    <div className="management-page">

      {/* Page Heading */}

      <div className="management-heading">

        <div>

          <h1>Supplier Management</h1>

          <p>
            Manage cotton suppliers and contact details.
          </p>

        </div>

        <div className="action-buttons">

          <button
            className="cancel-button"
            onClick={loadSuppliers}
            disabled={loading || saving}
          >
            Refresh
          </button>

          <button
            className="primary-button"
            onClick={handleAdd}
            disabled={loading || saving}
          >
            + Add Supplier
          </button>

        </div>

      </div>

      {/* Supplier Summary */}

      <div className="management-summary">

        <p>Total Suppliers</p>

        <h2>
          {loading ? "..." : suppliers.length}
        </h2>

      </div>

      {/* Success Message */}

      {message && (

        <div
          className="success-message"
          role="status"
        >
          {message}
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

      {/* Supplier Form */}

      {showForm && (

        <div className="management-card">

          <h2>

            {editingId !== null
              ? "Edit Supplier"
              : "Add New Supplier"}

          </h2>

          <form onSubmit={handleSubmit}>

            <div className="management-form-grid">

              <div className="form-group">

                <label htmlFor="supplier-name">
                  Supplier Name
                </label>

                <input
                  id="supplier-name"
                  type="text"
                  name="name"
                  placeholder="Enter supplier name"
                  value={form.name}
                  onChange={handleChange}
                  maxLength={120}
                  disabled={saving}
                  required
                />

              </div>

              <div className="form-group">

                <label htmlFor="supplier-phone">
                  Phone Number
                </label>

                <input
                  id="supplier-phone"
                  type="tel"
                  name="phone"
                  placeholder="Enter phone number"
                  value={form.phone}
                  onChange={handleChange}
                  maxLength={30}
                  disabled={saving}
                  required
                />

              </div>

              <div className="form-group full-width">

                <label htmlFor="supplier-address">
                  Address
                </label>

                <textarea
                  id="supplier-address"
                  name="address"
                  placeholder="Enter complete address"
                  value={form.address}
                  onChange={handleChange}
                  rows="3"
                  maxLength={250}
                  disabled={saving}
                  required
                />

              </div>

            </div>

            <div className="form-buttons">

              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >

                {saving
                  ? "Saving..."
                  : editingId !== null
                  ? "Update Supplier"
                  : "Save Supplier"}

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

      {/* Supplier Table */}

      <div className="management-card">

        <div className="table-header">

          <h2>Supplier List</h2>

          <input
            type="search"
            className="search-input"
            placeholder="Search suppliers..."
            aria-label="Search suppliers"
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
                <th>Supplier ID</th>
                <th>Supplier Name</th>
                <th>Phone Number</th>
                <th>Address</th>
                <th>Actions</th>
              </tr>

            </thead>

            <tbody>

              {loading ? (

                <tr>

                  <td
                    colSpan="5"
                    className="empty-table"
                  >
                    Loading suppliers...
                  </td>

                </tr>

              ) : filteredSuppliers.length === 0 ? (

                <tr>

                  <td
                    colSpan="5"
                    className="empty-table"
                  >
                    No suppliers found.
                  </td>

                </tr>

              ) : (

                filteredSuppliers.map((supplier) => (

                  <tr key={supplier.id}>

                    <td>{supplier.id}</td>

                    <td className="supplier-name">

                      {supplier.name}

                    </td>

                    <td>{supplier.phone}</td>

                    <td>{supplier.address}</td>

                    <td>

                      <div className="action-buttons">

                        <button
                          className="edit-button"
                          disabled={saving}
                          onClick={() =>
                            handleEdit(supplier)
                          }
                        >
                          Edit
                        </button>

                        <button
                          className="delete-button"
                          disabled={saving}
                          onClick={() =>
                            handleDelete(supplier.id)
                          }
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

export default Suppliers;