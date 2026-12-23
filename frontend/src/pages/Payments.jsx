import {
  useState,
  useEffect,
  useCallback,
} from "react";

import {
  getPaymentOverview,
  createPayment,
  updatePayment,
  deletePayment,
} from "../services/paymentService";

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
  type: "Supplier",
  transactionId: "",
  date: getToday(),
  amount: "",
  method: "Cash",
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

function Payments() {
  const [overview, setOverview] = useState(null);

  const [form, setForm] = useState(createEmptyForm);

  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [success, setSuccess] = useState("");

  const [error, setError] = useState("");

  // Load payment data

  const loadData = useCallback(async () => {
    try {
      setLoading(true);

      const data = await getPaymentOverview();

      setOverview(data);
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

  const payments = overview?.payments ?? [];

  const purchaseBalances =
    overview?.purchaseBalances ?? [];

  const saleBalances =
    overview?.saleBalances ?? [];

  // Select transaction type

  const transactions =
    form.type === "Supplier"
      ? purchaseBalances
      : saleBalances;

  const selectedTransaction = transactions.find(
    (item) =>
      item.id === Number(form.transactionId)
  );

  // Calculate available payment balance

  const editingPayment = payments.find(
    (payment) => payment.id === editingId
  );

  const originalTransactionId =
    editingPayment?.purchaseId ??
    editingPayment?.saleId;

  const originalAmount =
    editingPayment?.type === form.type &&
    originalTransactionId === Number(form.transactionId)

      ? editingPayment.amount

      : 0;

  const availableBalance = Math.round(
    (
      (selectedTransaction?.balance ?? 0) +
      originalAmount
    ) * 100
  ) / 100;

  // Combine purchase and sales balances

  const balanceRecords = [

    ...purchaseBalances.map((item) => ({
      ...item,
      type: "Supplier",
    })),

    ...saleBalances.map((item) => ({
      ...item,
      type: "Customer",
    })),

  ];

  // Reset payment form

  const resetForm = () => {
    setForm(createEmptyForm());

    setEditingId(null);

    setShowForm(false);
  };

  // Open payment form

  const handleAdd = (
    type = "Supplier",
    transaction = null
  ) => {
    const today = getToday();

    setForm({
      ...createEmptyForm(),

      type,

      transactionId: transaction
        ? String(transaction.id)
        : "",

      date:
        transaction && transaction.date > today
          ? transaction.date
          : today,
    });

    setEditingId(null);

    setError("");

    setSuccess("");

    setShowForm(true);
  };

  // Handle form changes

  const handleChange = (event) => {
    const { name, value } = event.target;

    if (name === "type") {
      setForm((previous) => ({
        ...previous,

        type: value,

        transactionId: "",

        amount: "",
      }));

      return;
    }

    if (name === "transactionId") {
      const transaction = transactions.find(
        (item) => item.id === Number(value)
      );

      setForm((previous) => ({
        ...previous,

        transactionId: value,

        amount: "",

        date:
          transaction &&
          previous.date < transaction.date

            ? transaction.date

            : previous.date,
      }));

      return;
    }

    setForm((previous) => ({
      ...previous,

      [name]: value,
    }));
  };

  // Add or update payment

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");

    setSuccess("");

    if (!selectedTransaction || !form.date) {
      setError(
        "Please select a transaction and payment date."
      );

      return;
    }

    if (form.date < selectedTransaction.date) {
      setError(
        "Payment date cannot be before the transaction date."
      );

      return;
    }

    const paymentAmount = Number(form.amount);

    if (
      !Number.isFinite(paymentAmount) ||
      paymentAmount <= 0
    ) {
      setError("Enter a valid payment amount.");

      return;
    }

    if (paymentAmount > availableBalance) {
      setError(
        "Payment amount exceeds the outstanding balance."
      );

      return;
    }

    const paymentData = {

      purchaseId:
        form.type === "Supplier"
          ? Number(form.transactionId)
          : null,

      saleId:
        form.type === "Customer"
          ? Number(form.transactionId)
          : null,

      date: form.date,

      amount: paymentAmount,

      method: form.method,
    };

    try {
      setSaving(true);

      if (editingId !== null) {
        await updatePayment(
          editingId,
          paymentData
        );

        setSuccess(
          "Payment updated successfully."
        );
      } else {
        await createPayment(paymentData);

        setSuccess(
          "Payment recorded successfully."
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

  // Edit payment

  const handleEdit = (payment) => {
    setEditingId(payment.id);

    setForm({

      type: payment.type,

      transactionId: String(
        payment.purchaseId ?? payment.saleId
      ),

      date: payment.date,

      amount: String(payment.amount),

      method: payment.method,
    });

    setSuccess("");

    setError("");

    setShowForm(true);
  };

  // Delete payment

  const handleDelete = async (payment) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this payment record?"
    );

    if (!confirmed) {
      return;
    }

    setError("");

    setSuccess("");

    try {
      setSaving(true);

      await deletePayment(payment.id);

      if (editingId === payment.id) {
        resetForm();
      }

      setSuccess(
        "Payment record deleted successfully."
      );

      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Search payment records

  const searchTerm = search.trim().toLowerCase();

  const filteredPayments = payments.filter(
    (payment) =>

      payment.partyName
        .toLowerCase()
        .includes(searchTerm) ||

      payment.type
        .toLowerCase()
        .includes(searchTerm) ||

      payment.method
        .toLowerCase()
        .includes(searchTerm) ||

      payment.date.includes(searchTerm)
  );

  return (
    <div className="management-page">

      {/* Page Heading */}

      <div className="management-heading">

        <div>

          <h1>Payment Management</h1>

          <p>
            Manage supplier payments, customer
            receipts and outstanding balances.
          </p>

        </div>

        <button
          className="primary-button"
          onClick={() => handleAdd()}
          disabled={loading || saving || !overview}
        >
          + Record Payment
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

      {/* Payment Summary */}

      <div
        className="purchase-summary-grid"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}
      >

        <div className="purchase-summary-card">

          <p>Total Paid to Suppliers</p>

          <h2>
            {formatCurrency(
              overview?.totalPaid ?? 0
            )}
          </h2>

        </div>

        <div className="purchase-summary-card">

          <p>Total Received from Customers</p>

          <h2>
            {formatCurrency(
              overview?.totalReceived ?? 0
            )}
          </h2>

        </div>

        <div className="purchase-summary-card">

          <p>Outstanding Supplier Payments</p>

          <h2>
            {formatCurrency(
              overview?.totalPayable ?? 0
            )}
          </h2>

        </div>

        <div className="purchase-summary-card">

          <p>Outstanding Customer Receipts</p>

          <h2>
            {formatCurrency(
              overview?.totalReceivable ?? 0
            )}
          </h2>

        </div>

      </div>

      {/* Payment Form */}

      {showForm && (
        <div className="management-card">

          <h2>
            {editingId !== null
              ? "Edit Payment"
              : "Record New Payment"}
          </h2>

          <form onSubmit={handleSubmit}>

            <div className="management-form-grid">

              {/* Payment Type */}

              <div className="form-group">

                <label htmlFor="type">
                  Payment Type
                </label>

                <select
                  id="type"
                  name="type"
                  value={form.type}
                  onChange={handleChange}
                  required
                >

                  <option value="Supplier">
                    Supplier Payment
                  </option>

                  <option value="Customer">
                    Customer Receipt
                  </option>

                </select>

              </div>

              {/* Transaction */}

              <div className="form-group">

                <label htmlFor="transactionId">

                  {form.type === "Supplier"
                    ? "Purchase Record"
                    : "Sales Record"}

                </label>

                <select
                  id="transactionId"
                  name="transactionId"
                  value={form.transactionId}
                  onChange={handleChange}
                  required
                >

                  <option value="">
                    Select Transaction
                  </option>

                  {transactions.map((item) => (

                    <option
                      key={item.id}
                      value={item.id}
                    >

                      #{item.id} - {item.partyName}

                      {" - "}

                      {formatCurrency(item.balance)} due

                    </option>

                  ))}

                </select>

              </div>

              {/* Date */}

              <div className="form-group">

                <label htmlFor="date">
                  Payment Date
                </label>

                <input
                  id="date"
                  type="date"
                  name="date"
                  min={selectedTransaction?.date}
                  value={form.date}
                  onChange={handleChange}
                  required
                />

              </div>

              {/* Payment Amount */}

              <div className="form-group">

                <label htmlFor="amount">
                  Payment Amount (₹)
                </label>

                <input
                  id="amount"
                  type="number"
                  name="amount"
                  min="0.01"
                  step="0.01"
                  placeholder="Enter payment amount"
                  value={form.amount}
                  onChange={handleChange}
                  required
                />

              </div>

              {/* Payment Method */}

              <div className="form-group">

                <label htmlFor="method">
                  Payment Method
                </label>

                <select
                  id="method"
                  name="method"
                  value={form.method}
                  onChange={handleChange}
                  required
                >

                  <option value="Cash">
                    Cash
                  </option>

                  <option value="UPI">
                    UPI
                  </option>

                  <option value="Bank Transfer">
                    Bank Transfer
                  </option>

                  <option value="Cheque">
                    Cheque
                  </option>

                </select>

              </div>

            </div>

            {/* Outstanding Balance */}

            {selectedTransaction && (

              <div className="amount-box">

                <p>
                  Available Outstanding Balance
                </p>

                <h2 className="amount-text">
                  {formatCurrency(availableBalance)}
                </h2>

                <p>
                  Remaining balance after payment:{" "}

                  {Number(form.amount) > availableBalance
                    ? "Invalid amount"
                    : formatCurrency(
                        availableBalance -
                        Number(form.amount)
                      )}

                </p>

              </div>

            )}

            {selectedTransaction &&
              Number(form.amount) > availableBalance && (

                <div className="error-message">
                  Payment exceeds outstanding balance.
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
                  !selectedTransaction ||
                  availableBalance <= 0
                }
              >

                {saving
                  ? "Saving..."
                  : editingId !== null
                    ? "Update Payment"
                    : "Save Payment"}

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

      {/* Outstanding Balances Table */}

      <div className="management-card">

        <h2>Transaction Balances</h2>

        <div className="table-responsive">

          <table className="management-table">

            <thead>

              <tr>
                <th>Transaction</th>
                <th>Type</th>
                <th>Party Name</th>
                <th>Total Amount</th>
                <th>Paid Amount</th>
                <th>Balance</th>
                <th>Status</th>
                <th>Action</th>
              </tr>

            </thead>

            <tbody>

              {loading ? (

                <tr>
                  <td
                    colSpan={8}
                    className="empty-table"
                  >
                    Loading balances...
                  </td>
                </tr>

              ) : balanceRecords.length === 0 ? (

                <tr>
                  <td
                    colSpan={8}
                    className="empty-table"
                  >
                    No transaction records found.
                  </td>
                </tr>

              ) : (

                balanceRecords.map((item) => (

                  <tr key={`${item.type}-${item.id}`}>

                    <td>#{item.id}</td>

                    <td>{item.type}</td>

                    <td>{item.partyName}</td>

                    <td>
                      {formatCurrency(item.total)}
                    </td>

                    <td>
                      {formatCurrency(item.paid)}
                    </td>

                    <td>
                      {formatCurrency(item.balance)}
                    </td>

                    <td>

                      <span
                        className={`production-status ${
                          item.balance === 0
                            ? "approved"
                            : "pending"
                        }`}
                      >

                        {item.balance === 0
                          ? "Paid"
                          : item.paid > 0
                            ? "Partially Paid"
                            : "Unpaid"}

                      </span>

                    </td>

                    <td>

                      {item.balance > 0 ? (

                        <button
                          className="edit-button"
                          onClick={() =>
                            handleAdd(item.type, item)
                          }
                          disabled={saving}
                        >
                          Record Payment
                        </button>

                      ) : (

                        <span>Completed</span>

                      )}

                    </td>

                  </tr>

                ))

              )}

            </tbody>

          </table>

        </div>

      </div>

      {/* Payment History */}

      <div className="management-card">

        <div className="table-header">

          <h2>Payment History</h2>

          <input
            type="search"
            className="search-input"
            placeholder="Search payments..."
            aria-label="Search payments"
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
                <th>Type</th>
                <th>Party Name</th>
                <th>Transaction ID</th>
                <th>Amount</th>
                <th>Method</th>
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
                    Loading payment records...
                  </td>
                </tr>

              ) : filteredPayments.length === 0 ? (

                <tr>
                  <td
                    colSpan={8}
                    className="empty-table"
                  >
                    No payment records found.
                  </td>
                </tr>

              ) : (

                filteredPayments.map((payment) => (

                  <tr key={payment.id}>

                    <td>#{payment.id}</td>

                    <td>{payment.date}</td>

                    <td>{payment.type}</td>

                    <td>{payment.partyName}</td>

                    <td>
                      #{payment.purchaseId ?? payment.saleId}
                    </td>

                    <td>
                      {formatCurrency(payment.amount)}
                    </td>

                    <td>{payment.method}</td>

                    <td>

                      <div className="action-buttons">

                        <button
                          className="edit-button"
                          onClick={() =>
                            handleEdit(payment)
                          }
                          disabled={saving}
                        >
                          Edit
                        </button>

                        <button
                          className="delete-button"
                          onClick={() =>
                            handleDelete(payment)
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

export default Payments;