import { useState, useEffect, useCallback } from "react";
import {
  getQualityRecords,
  inspectProduction,
} from "../services/qualityService";
import { getErrorMessage } from "../services/api";

function getToday() {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

const emptyForm = () => ({
  productionId: "",
  date: getToday(),
  moisturePercent: "",
  status: "",
  notes: "",
});

const formatQty = (val) =>
  Number(val || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

const PAGE_LIMIT = 100;

function QualityControl() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadRecords = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getQualityRecords();
      setRecords(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadRecords();
    });
  }, [loadRecords]);

  const pendingBatches = records.filter((r) => r.status === "Pending");
  const approvedBatches = records.filter((r) => r.status === "Approved");
  const rejectedBatches = records.filter((r) => r.status === "Rejected");

  const selectedBatch = records.find(
    (r) => String(r.id) === String(form.productionId)
  );

  const handleOpenNew = () => {
    setForm(emptyForm());
    setMessage("");
    setError("");
    setShowForm(true);
  };

  const handleInspectClick = (batch) => {
    setForm({
      productionId: String(batch.id),
      date: getToday(),
      moisturePercent: "",
      status: "Approved",
      notes: "",
    });
    setMessage("");
    setError("");
    setShowForm(true);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    const moisture = Number(form.moisturePercent);
    if (!form.productionId || !form.date || !form.status) {
      setError("Please fill all required inspection fields.");
      return;
    }
    if (!Number.isFinite(moisture) || moisture < 0 || moisture > 100) {
      setError("Moisture percent must be between 0 and 100.");
      return;
    }

    try {
      setSaving(true);
      await inspectProduction(Number(form.productionId), {
        date: form.date,
        moisturePercent: moisture,
        status: form.status,
        notes: form.notes.trim(),
      });
      setMessage("Quality inspection saved successfully.");
      setShowForm(false);
      setForm(emptyForm());
      await loadRecords();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const query = search.trim().toLowerCase();
  const filteredRecords = records.filter((r) => {
    if (!query) return true;
    return (
      (r.productName || "").toLowerCase().includes(query) ||
      (r.status || "").toLowerCase().includes(query) ||
      (r.inspection?.notes || "").toLowerCase().includes(query) ||
      String(r.id).includes(query)
    );
  });

  const visibleRecords = filteredRecords.slice(0, PAGE_LIMIT);

  return (
    <div className="management-page">
      <div className="management-heading">
        <div>
          <h1>Quality Control</h1>
          <p>Inspect finished cotton products and manage quality approvals.</p>
        </div>

        <button
          className="primary-button"
          onClick={handleOpenNew}
          disabled={loading || pendingBatches.length === 0}
        >
          + New Inspection
        </button>
      </div>

      {/* Summary Cards */}
      <div className="purchase-summary-grid">
        <div
          className="purchase-summary-card"
          style={{ borderTop: "4px solid #d97706" }}
        >
          <p>Pending Inspections</p>
          <h2 style={{ color: "#b45309" }}>
            {pendingBatches.length.toLocaleString("en-IN")}
          </h2>
        </div>

        <div
          className="purchase-summary-card"
          style={{ borderTop: "4px solid #15803d" }}
        >
          <p>Approved Batches</p>
          <h2 style={{ color: "#15803d" }}>
            {approvedBatches.length.toLocaleString("en-IN")}
          </h2>
        </div>

        <div
          className="purchase-summary-card"
          style={{ borderTop: "4px solid #b91c1c" }}
        >
          <p>Rejected Batches</p>
          <h2 style={{ color: "#b91c1c" }}>
            {rejectedBatches.length.toLocaleString("en-IN")}
          </h2>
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

      {/* Inspection Form */}
      {showForm && (
        <div className="management-card">
          <h2>Record Quality Inspection</h2>

          <form onSubmit={handleSubmit}>
            <div className="management-form-grid">
              <div className="form-group">
                <label htmlFor="qc-batch">Production Batch</label>
                <select
                  id="qc-batch"
                  name="productionId"
                  value={form.productionId}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select pending batch</option>
                  {pendingBatches.slice(0, 200).map((batch) => (
                    <option key={batch.id} value={batch.id}>
                      #{batch.id} — {batch.productName} ({formatQty(batch.outputKg)} kg, {batch.date})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="qc-date">Inspection Date</label>
                <input
                  id="qc-date"
                  type="date"
                  name="date"
                  value={form.date}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="qc-moisture">Moisture (%)</label>
                <input
                  id="qc-moisture"
                  type="number"
                  name="moisturePercent"
                  min="0"
                  max="100"
                  step="0.01"
                  placeholder="e.g. 7.5"
                  value={form.moisturePercent}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="qc-status">Inspection Result</label>
                <select
                  id="qc-status"
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select result</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
            </div>

            {selectedBatch && (
              <p style={{ margin: "12px 0", color: "#52635c", fontSize: "13px" }}>
                Batch #{selectedBatch.id}: Input {formatQty(selectedBatch.inputKg)} kg → Output{" "}
                {formatQty(selectedBatch.outputKg)} kg (Waste {formatQty(selectedBatch.wasteKg)} kg)
              </p>
            )}

            <div className="form-group" style={{ marginTop: "12px" }}>
              <label htmlFor="qc-notes">Remarks / Notes</label>
              <input
                id="qc-notes"
                type="text"
                name="notes"
                maxLength={500}
                placeholder="Optional inspection notes..."
                value={form.notes}
                onChange={handleChange}
              />
            </div>

            <div className="form-buttons">
              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Inspection"}
              </button>

              <button
                type="button"
                className="cancel-button"
                onClick={() => {
                  setShowForm(false);
                  setError("");
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Records Table */}
      <div className="management-card">
        <div className="table-header">
          <div>
            <h2>Quality Inspection Records</h2>
            {filteredRecords.length > PAGE_LIMIT && (
              <small style={{ color: "#64748b" }}>
                Showing latest {PAGE_LIMIT} of{" "}
                {filteredRecords.length.toLocaleString("en-IN")} records (use search to filter)
              </small>
            )}
          </div>

          <input
            type="search"
            className="search-input"
            placeholder="Search by product or status..."
            aria-label="Search quality records"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="table-responsive">
          <table className="management-table">
            <thead>
              <tr>
                <th>Sr. No.</th>
                <th>Product</th>
                <th>Output</th>
                <th>Inspection Date</th>
                <th>Moisture</th>
                <th>Status</th>
                <th>Remarks</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="empty-table">
                    Loading quality records...
                  </td>
                </tr>
              ) : visibleRecords.length === 0 ? (
                <tr>
                  <td colSpan="8" className="empty-table">
                    No production batches found.
                  </td>
                </tr>
              ) : (
                visibleRecords.map((record, index) => (
                  <tr key={record.id}>
                    <td>{index + 1}</td>
                    <td>{record.productName}</td>
                    <td>{formatQty(record.outputKg)} kg</td>
                    <td>{record.inspection?.date || "—"}</td>
                    <td>
                      {record.inspection
                        ? `${record.inspection.moisturePercent}%`
                        : "—"}
                    </td>
                    <td>
                      <span
                        className="status-badge"
                        style={{
                          padding: "4px 10px",
                          borderRadius: "999px",
                          fontSize: "12px",
                          fontWeight: 600,
                          backgroundColor:
                            record.status === "Approved"
                              ? "#dcfce7"
                              : record.status === "Rejected"
                                ? "#fee2e2"
                                : "#fef3c7",
                          color:
                            record.status === "Approved"
                              ? "#166534"
                              : record.status === "Rejected"
                                ? "#991b1b"
                                : "#92400e",
                        }}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td>{record.inspection?.notes || "—"}</td>
                    <td>
                      {record.status === "Pending" ? (
                        <button
                          className="edit-button"
                          onClick={() => handleInspectClick(record)}
                        >
                          Inspect
                        </button>
                      ) : (
                        <span style={{ color: "#64748b", fontSize: "12px" }}>
                          Completed
                        </span>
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

export default QualityControl;
