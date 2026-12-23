import {
  useState,
  useEffect,
  useCallback,
} from "react";

import {
  getEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee,
} from "../services/employeeService";

import { getErrorMessage } from "../services/api";

const emptyForm = {
  name: "",
  phone: "",
  department: "",
  designation: "",
};

const suggestedDepartments = [
  "Administration",
  "Production",
  "Quality Control",
  "Inventory",
  "Sales",
  "Accounts",
  "Human Resources",
  "Maintenance",
  "Logistics",
];

function Employees() {
  const [employees, setEmployees] = useState([]);

  const [form, setForm] = useState(emptyForm);

  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState("");

  const [departmentFilter, setDepartmentFilter] =
    useState("");

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [success, setSuccess] = useState("");

  const [error, setError] = useState("");

  // Load employees from backend

  const loadEmployees = useCallback(async () => {
    try {
      setLoading(true);

      const data = await getEmployees();

      setEmployees(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadEmployees();
    });
  }, [loadEmployees]);

  // Get department names

  const departments = [
    ...new Set(
      employees.map(
        (employee) => employee.department
      )
    ),
  ].sort();

  // Department suggestions

  const departmentOptions = [
    ...new Set([
      ...suggestedDepartments,
      ...departments,
    ]),
  ].sort();

  // Total designations

  const totalDesignations = new Set(
    employees.map(
      (employee) => employee.designation
    )
  ).size;

  // Handle form changes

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

  // Open add employee form

  const handleAdd = () => {
    setForm(emptyForm);

    setEditingId(null);

    setError("");

    setSuccess("");

    setShowForm(true);
  };

  // Save employee

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");

    setSuccess("");

    if (
      !form.name.trim() ||
      !form.department.trim() ||
      !form.designation.trim()
    ) {
      setError(
        "Please complete all required fields."
      );

      return;
    }

    const employeeData = {

      name: form.name.trim(),

      phone: form.phone.trim(),

      department: form.department.trim(),

      designation: form.designation.trim(),
    };

    try {
      setSaving(true);

      if (editingId !== null) {
        await updateEmployee(
          editingId,
          employeeData
        );

        setSuccess(
          "Employee updated successfully."
        );
      } else {
        await createEmployee(employeeData);

        setSuccess(
          "Employee added successfully."
        );
      }

      resetForm();

      setDepartmentFilter("");

      await loadEmployees();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Edit employee

  const handleEdit = (employee) => {
    setEditingId(employee.id);

    setForm({

      name: employee.name,

      phone: employee.phone ?? "",

      department: employee.department,

      designation: employee.designation,
    });

    setSuccess("");

    setError("");

    setShowForm(true);
  };

  // Delete employee

  const handleDelete = async (employee) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${employee.name}?`
    );

    if (!confirmed) {
      return;
    }

    setError("");

    setSuccess("");

    try {
      setSaving(true);

      await deleteEmployee(employee.id);

      if (editingId === employee.id) {
        resetForm();
      }

      setSuccess(
        "Employee deleted successfully."
      );

      setDepartmentFilter("");

      await loadEmployees();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Search and filter employees

  const searchTerm = search
    .trim()
    .toLowerCase();

  const filteredEmployees = employees.filter(
    (employee) => {

      const matchesSearch =

        employee.name
          .toLowerCase()
          .includes(searchTerm) ||

        (employee.phone ?? "")
          .toLowerCase()
          .includes(searchTerm) ||

        employee.department
          .toLowerCase()
          .includes(searchTerm) ||

        employee.designation
          .toLowerCase()
          .includes(searchTerm);

      const matchesDepartment =

        departmentFilter === "" ||

        employee.department === departmentFilter;

      return matchesSearch && matchesDepartment;
    }
  );

  return (
    <div className="management-page">

      {/* Page Heading */}

      <div className="management-heading">

        <div>

          <h1>Employee Management</h1>

          <p>
            Manage employee records, departments
            and job designations.
          </p>

        </div>

        <button
          className="primary-button"
          onClick={handleAdd}
          disabled={loading || saving}
        >
          + Add Employee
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

      {/* Employee Summary */}

      <div className="purchase-summary-grid">

        <div className="purchase-summary-card">

          <p>Total Employees</p>

          <h2>{employees.length}</h2>

        </div>

        <div className="purchase-summary-card">

          <p>Total Departments</p>

          <h2>{departments.length}</h2>

        </div>

        <div className="purchase-summary-card">

          <p>Job Designations</p>

          <h2>{totalDesignations}</h2>

        </div>

      </div>

      {/* Employee Form */}

      {showForm && (
        <div className="management-card">

          <h2>
            {editingId !== null
              ? "Edit Employee"
              : "Add New Employee"}
          </h2>

          <form onSubmit={handleSubmit}>

            <div className="management-form-grid">

              {/* Employee Name */}

              <div className="form-group">

                <label htmlFor="name">
                  Employee Name
                </label>

                <input
                  id="name"
                  type="text"
                  name="name"
                  placeholder="Enter employee name"
                  value={form.name}
                  onChange={handleChange}
                  maxLength={120}
                  required
                />

              </div>

              {/* Phone Number */}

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

              {/* Department */}

              <div className="form-group">

                <label htmlFor="department">
                  Department
                </label>

                <input
                  id="department"
                  type="text"
                  name="department"
                  list="department-options"
                  placeholder="Select or enter department"
                  value={form.department}
                  onChange={handleChange}
                  maxLength={100}
                  required
                />

                <datalist id="department-options">

                  {departmentOptions.map(
                    (department) => (

                      <option
                        key={department}
                        value={department}
                      />

                    )
                  )}

                </datalist>

              </div>

              {/* Designation */}

              <div className="form-group">

                <label htmlFor="designation">
                  Designation
                </label>

                <input
                  id="designation"
                  type="text"
                  name="designation"
                  placeholder="Enter job designation"
                  value={form.designation}
                  onChange={handleChange}
                  maxLength={100}
                  required
                />

              </div>

            </div>

            {/* Form Buttons */}

            <div className="form-buttons">

              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >

                {saving
                  ? "Saving..."
                  : editingId !== null
                    ? "Update Employee"
                    : "Save Employee"}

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

      {/* Employee Records Table */}

      <div className="management-card">

        <div className="table-header">

          <h2>Employee Records</h2>

          <div className="action-buttons">

            <input
              type="search"
              className="search-input"
              placeholder="Search employees..."
              aria-label="Search employees"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />

            <select
              className="search-input"
              aria-label="Filter employees by department"
              value={departmentFilter}
              onChange={(event) =>
                setDepartmentFilter(
                  event.target.value
                )
              }
            >

              <option value="">
                All Departments
              </option>

              {departments.map((department) => (

                <option
                  key={department}
                  value={department}
                >

                  {department}

                </option>

              ))}

            </select>

          </div>

        </div>

        <div className="table-responsive">

          <table className="management-table">

            <thead>

              <tr>
                <th>Employee ID</th>
                <th>Employee Name</th>
                <th>Phone Number</th>
                <th>Department</th>
                <th>Designation</th>
                <th>Actions</th>
              </tr>

            </thead>

            <tbody>

              {loading ? (

                <tr>

                  <td
                    colSpan={6}
                    className="empty-table"
                  >
                    Loading employee records...
                  </td>

                </tr>

              ) : filteredEmployees.length === 0 ? (

                <tr>

                  <td
                    colSpan={6}
                    className="empty-table"
                  >
                    No employees found.
                  </td>

                </tr>

              ) : (

                filteredEmployees.map((employee) => (

                  <tr key={employee.id}>

                    <td>
                      EMP-{String(employee.id).padStart(3, "0")}
                    </td>

                    <td>{employee.name}</td>

                    <td>{employee.phone || "-"}</td>

                    <td>{employee.department}</td>

                    <td>{employee.designation}</td>

                    <td>

                      <div className="action-buttons">

                        <button
                          className="edit-button"
                          onClick={() =>
                            handleEdit(employee)
                          }
                          disabled={saving}
                        >
                          Edit
                        </button>

                        <button
                          className="delete-button"
                          onClick={() =>
                            handleDelete(employee)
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

export default Employees;