import {
  useState,
  useEffect,
  useCallback,
} from "react";

import {
  getUsers,
  createUser,
  updateUserStatus,
} from "../services/userService";

import { getErrorMessage } from "../services/api";

import { useSession } from "../utils/authSession";

const emptyForm = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
  role: "Staff",
};

function Users() {
  const session = useSession();

  const [users, setUsers] = useState([]);

  const [form, setForm] = useState(emptyForm);

  const [showForm, setShowForm] = useState(false);

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [success, setSuccess] = useState("");

  const [error, setError] = useState("");

  // Load user accounts

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);

      const data = await getUsers();

      setUsers(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadUsers();
    });
  }, [loadUsers]);

  // Account summary

  const totalAdmins = users.filter(
    (user) => user.role === "Admin"
  ).length;

  const totalStaff = users.filter(
    (user) => user.role === "Staff"
  ).length;

  const activeUsers = users.filter(
    (user) => user.isActive
  ).length;

  // Open account creation form

  const handleAdd = () => {
    setForm(emptyForm);

    setError("");

    setSuccess("");

    setShowForm(true);
  };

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

    setShowForm(false);
  };

  // Create user account

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");

    setSuccess("");

    if (!form.name.trim() || !form.email.trim()) {
      setError("Name and email are required.");

      return;
    }

    if (form.password.length < 12) {
      setError(
        "Password must contain at least 12 characters."
      );

      return;
    }

    if (form.password !== form.confirmPassword) {
      setError(
        "Passwords do not match."
      );

      return;
    }

    const userData = {

      name: form.name.trim(),

      email: form.email.trim(),

      password: form.password,

      role: form.role,
    };

    try {
      setSaving(true);

      await createUser(userData);

      setSuccess(
        "User account created successfully."
      );

      resetForm();

      await loadUsers();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Activate or deactivate account

  const handleStatus = async (user) => {
    const newStatus = !user.isActive;

    const action = newStatus
      ? "activate"
      : "deactivate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${user.name}'s account?`
    );

    if (!confirmed) {
      return;
    }

    setSuccess("");

    setError("");

    try {
      setSaving(true);

      await updateUserStatus(
        user.id,
        newStatus
      );

      setSuccess(
        `User account ${newStatus
          ? "activated"
          : "deactivated"} successfully.`
      );

      await loadUsers();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Search user accounts

  const searchTerm = search.trim().toLowerCase();

  const filteredUsers = users.filter(
    (user) =>

      user.name
        .toLowerCase()
        .includes(searchTerm) ||

      user.email
        .toLowerCase()
        .includes(searchTerm) ||

      user.role
        .toLowerCase()
        .includes(searchTerm)
  );

  return (
    <div className="management-page">

      {/* Page Heading */}

      <div className="management-heading">

        <div>

          <h1>User Management</h1>

          <p>
            Manage administrator and staff accounts
            and control system access.
          </p>

        </div>

        <button
          className="primary-button"
          onClick={handleAdd}
          disabled={loading || saving}
        >
          + Create User
        </button>

      </div>

      {/* Messages */}

      {success && (

        <div
          className="success-message"
          role="status"
        >
          {success}
        </div>

      )}

      {error && (

        <div
          className="error-message"
          role="alert"
        >
          {error}
        </div>

      )}

      {/* Summary Cards */}

      <div className="purchase-summary-grid">

        <div className="purchase-summary-card">

          <p>Total Users</p>

          <h2>{users.length}</h2>

        </div>

        <div className="purchase-summary-card">

          <p>Administrators</p>

          <h2>{totalAdmins}</h2>

        </div>

        <div className="purchase-summary-card">

          <p>Staff Members</p>

          <h2>{totalStaff}</h2>

        </div>

        <div className="purchase-summary-card">

          <p>Active Accounts</p>

          <h2>{activeUsers}</h2>

        </div>

      </div>

      {/* Create User Form */}

      {showForm && (

        <div className="management-card">

          <h2>Create New User</h2>

          <form onSubmit={handleSubmit}>

            <div className="management-form-grid">

              <div className="form-group">

                <label htmlFor="name">
                  Full Name
                </label>

                <input
                  id="name"
                  type="text"
                  name="name"
                  placeholder="Enter full name"
                  value={form.name}
                  onChange={handleChange}
                  maxLength={120}
                  required
                />

              </div>

              <div className="form-group">

                <label htmlFor="email">
                  Email Address
                </label>

                <input
                  id="email"
                  type="email"
                  name="email"
                  placeholder="Enter email address"
                  value={form.email}
                  onChange={handleChange}
                  maxLength={254}
                  required
                />

              </div>

              <div className="form-group">

                <label htmlFor="role">
                  User Role
                </label>

                <select
                  id="role"
                  name="role"
                  value={form.role}
                  onChange={handleChange}
                  required
                >

                  <option value="Staff">
                    Staff
                  </option>

                  <option value="Admin">
                    Administrator
                  </option>

                </select>

              </div>

              <div className="form-group">

                <label htmlFor="password">
                  Password
                </label>

                <input
                  id="password"
                  type="password"
                  name="password"
                  placeholder="Minimum 12 characters"
                  value={form.password}
                  onChange={handleChange}
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  required
                />

              </div>

              <div className="form-group">

                <label htmlFor="confirmPassword">
                  Confirm Password
                </label>

                <input
                  id="confirmPassword"
                  type="password"
                  name="confirmPassword"
                  placeholder="Confirm password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  required
                />

              </div>

            </div>

            {form.role === "Admin" && (

              <div className="stock-warning">
                Administrator accounts have full system access.
              </div>

            )}

            <div className="form-buttons">

              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                {saving
                  ? "Creating Account..."
                  : "Create Account"}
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

      {/* User Accounts Table */}

      <div className="management-card">

        <div className="table-header">

          <h2>User Accounts</h2>

          <input
            type="search"
            className="search-input"
            placeholder="Search users..."
            aria-label="Search users"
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
                <th>User ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Action</th>
              </tr>

            </thead>

            <tbody>

              {loading ? (

                <tr>
                  <td
                    colSpan={6}
                    className="empty-table"
                  >
                    Loading user accounts...
                  </td>
                </tr>

              ) : filteredUsers.length === 0 ? (

                <tr>
                  <td
                    colSpan={6}
                    className="empty-table"
                  >
                    No user accounts found.
                  </td>
                </tr>

              ) : (

                filteredUsers.map((user) => (

                  <tr key={user.id}>

                    <td>#{user.id}</td>

                    <td>

                      {user.name}

                      {user.id === session.user.id && (
                        <small> (You)</small>
                      )}

                    </td>

                    <td>{user.email}</td>

                    <td>{user.role}</td>

                    <td>

                      <span
                        className={`production-status ${
                          user.isActive
                            ? "approved"
                            : "rejected"
                        }`}
                      >

                        {user.isActive
                          ? "Active"
                          : "Inactive"}

                      </span>

                    </td>

                    <td>

                      {user.id === session.user.id ? (

                        <span>Current Account</span>

                      ) : (

                        <button
                          type="button"
                          className={
                            user.isActive
                              ? "delete-button"
                              : "edit-button"
                          }
                          onClick={() =>
                            handleStatus(user)
                          }
                          disabled={saving}
                        >

                          {user.isActive
                            ? "Deactivate"
                            : "Activate"}

                        </button>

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

export default Users;