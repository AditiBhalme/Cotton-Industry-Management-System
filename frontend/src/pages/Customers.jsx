import {
  useState,
  useEffect,
  useCallback,
} from "react";

import {
  getCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} from "../services/customerService";

import { getErrorMessage } from "../services/api";

const emptyForm = {
  name: "",
  phone: "",
  address: "",
};

function Customers() {
  const [customers, setCustomers] = useState([]);

  const [form, setForm] = useState(emptyForm);

  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [success, setSuccess] = useState("");

  const [error, setError] = useState("");

  // Load customer records

  const loadCustomers = useCallback(async () => {
    try {
      setLoading(true);

      const data = await getCustomers();

      setCustomers(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadCustomers();
    });
  }, [loadCustomers]);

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
    setForm(emptyForm);

    setEditingId(null);

    setShowForm(false);
  };

  // Open add customer form

  const handleAdd = () => {
    setForm(emptyForm);

    setEditingId(null);

    setSuccess("");

    setError("");

    setShowForm(true);
  };

  // Save customer

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");

    setSuccess("");

    if (!form.name.trim()) {
      setError("Customer name is required.");
      return;
    }

    const customerData = {
      name: form.name.trim(),

      phone: form.phone.trim(),

      address: form.address.trim(),
    };

    try {
      setSaving(true);

      if (editingId !== null) {
        await updateCustomer(
          editingId,
          customerData
        );

        setSuccess(
          "Customer updated successfully."
        );
      } else {
        await createCustomer(customerData);

        setSuccess(
          "Customer added successfully."
        );
      }

      resetForm();

      await loadCustomers();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Edit customer

  const handleEdit = (customer) => {
    setEditingId(customer.id);

    setForm({
      name: customer.name,

      phone: customer.phone ?? "",

      address: customer.address ?? "",
    });

    setSuccess("");

    setError("");

    setShowForm(true);
  };

  // Delete customer

  const handleDelete = async (customer) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${customer.name}?`
    );

    if (!confirmed) {
      return;
    }

    setError("");

    setSuccess("");

    try {
      setSaving(true);

      await deleteCustomer(customer.id);

      if (editingId === customer.id) {
        resetForm();
      }

      setSuccess(
        "Customer deleted successfully."
      );

      await loadCustomers();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Search customers

  const searchTerm = search.trim().toLowerCase();

  const filteredCustomers = customers.filter(
    (customer) =>
      customer.name
        .toLowerCase()
        .includes(searchTerm) ||

      (customer.phone ?? "")
        .toLowerCase()
        .includes(searchTerm) ||

      (customer.address ?? "")
        .toLowerCase()
        .includes(searchTerm)
  );

  return (
    <div className="management-page">

      {/* Page Heading */}

      <div className="management-heading">

        <div>
          <h1>Customer Management</h1>

          <p>
            Manage customer information and business contacts.
          </p>
        </div>

        <button
          className="primary-button"
          onClick={handleAdd}
          disabled={saving || loading}
        >
          + Add Customer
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

      {/* Summary */}

      <div className="purchase-summary-grid">

        <div className="purchase-summary-card">

          <p>Total Customers</p>

          <h2>{customers.length}</h2>

        </div>

      </div>

      {/* Customer Form */}

      {showForm && (
        <div className="management-card">

          <h2>
            {editingId !== null
              ? "Edit Customer"
              : "Add New Customer"}
          </h2>

          <form onSubmit={handleSubmit}>

            <div className="management-form-grid">

              <div className="form-group">

                <label htmlFor="name">
                  Customer Name
                </label>

                <input
                  id="name"
                  type="text"
                  name="name"
                  placeholder="Enter customer name"
                  value={form.name}
                  onChange={handleChange}
                  maxLength={120}
                  required
                />

              </div>

              <div className="form-group">

                <label htmlFor="phone">
                  Phone Number
                </label>

                <input
                  id="phone"
                  type="tel"
                  name="phone"
                  placeholder="Enter phone number"
                  value={form.phone}
                  onChange={handleChange}
                  maxLength={30}
                />

              </div>

              <div className="form-group">

                <label htmlFor="address">
                  Address
                </label>

                <textarea
                  id="address"
                  name="address"
                  rows={3}
                  placeholder="Enter customer address"
                  value={form.address}
                  onChange={handleChange}
                  maxLength={250}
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
                    ? "Update Customer"
                    : "Save Customer"}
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

      {/* Customer Records */}

      <div className="management-card">

        <div className="table-header">

          <h2>Customer Records</h2>

          <input
            type="search"
            className="search-input"
            placeholder="Search customers..."
            aria-label="Search customers"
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
                <th>Customer Name</th>
                <th>Phone Number</th>
                <th>Address</th>
                <th>Actions</th>
              </tr>

            </thead>

            <tbody>

              {loading ? (

                <tr>

                  <td
                    colSpan={5}
                    className="empty-table"
                  >
                    Loading customer records...
                  </td>

                </tr>

              ) : filteredCustomers.length === 0 ? (

                <tr>

                  <td
                    colSpan={5}
                    className="empty-table"
                  >
                    No customers found.
                  </td>

                </tr>

              ) : (

                filteredCustomers.map((customer) => (

                  <tr key={customer.id}>

                    <td>#{customer.id}</td>

                    <td>{customer.name}</td>

                    <td>{customer.phone || "-"}</td>

                    <td>{customer.address || "-"}</td>

                    <td>

                      <div className="action-buttons">

                        <button
                          className="edit-button"
                          onClick={() =>
                            handleEdit(customer)
                          }
                          disabled={saving}
                        >
                          Edit
                        </button>

                        <button
                          className="delete-button"
                          onClick={() =>
                            handleDelete(customer)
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

export default Customers;