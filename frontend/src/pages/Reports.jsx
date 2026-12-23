import { useState, useEffect, useCallback, useMemo } from "react";
import MonthlyChart from "../components/MonthlyChart";
import { getReports } from "../services/reportService";
import { getErrorMessage } from "../services/api";

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const formatCurrency = (value) => {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";

  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
  if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(1)}K`;
  return `${sign}₹${abs.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
};

const formatKg = (value) => {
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

function Reports() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const availableYears = [currentYear, currentYear - 1, currentYear - 2];

  const loadReport = useCallback(async (selectedYear) => {
    try {
      setLoading(true);
      setError("");
      const from = `${selectedYear}-01-01`;
      const to = `${selectedYear}-12-31`;
      const response = await getReports(from, to);
      setReport(response);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadReport(year);
    });
  }, [loadReport, year]);

  const monthlyData = useMemo(() => {
    const months = MONTH_NAMES.map((month) => ({
      month,
      purchases: 0,
      sales: 0,
      productionKg: 0,
      purchaseCount: 0,
      salesCount: 0,
    }));

    if (!report) return months;

    for (const p of report.purchases || []) {
      const m = Number(String(p.date).slice(5, 7)) - 1;
      if (m >= 0 && m < 12) {
        months[m].purchases += Number(p.total) || 0;
        months[m].purchaseCount += 1;
      }
    }

    for (const s of report.sales || []) {
      const m = Number(String(s.date).slice(5, 7)) - 1;
      if (m >= 0 && m < 12) {
        months[m].sales += Number(s.total) || 0;
        months[m].salesCount += 1;
      }
    }

    for (const pr of report.productions || []) {
      if (pr.status !== "Approved") continue;
      const m = Number(String(pr.date).slice(5, 7)) - 1;
      if (m >= 0 && m < 12) {
        months[m].productionKg += Number(pr.outputKg) || 0;
      }
    }

    return months;
  }, [report]);

  const annualPurchases = report?.summary?.purchaseAmount ?? 0;
  const annualSales = report?.summary?.salesAmount ?? 0;
  const annualProduction = useMemo(
    () => monthlyData.reduce((sum, m) => sum + m.productionKg, 0),
    [monthlyData]
  );

  return (
    <div className="management-page">
      {/* Page Heading */}
      <div className="management-heading">
        <div>
          <h1>Reports & Analytics</h1>
          <p>
            Monitor yearly business performance and monthly transactions.
            <span className="unit-hint">t (tonnes) = 1,000 kg</span>
          </p>
        </div>

        <div
          className="report-actions"
          style={{ display: "flex", alignItems: "flex-end", gap: "12px" }}
        >
          <div className="form-group">
            <label htmlFor="report-year">Report Year</label>
            <select
              id="report-year"
              value={year}
              onChange={(event) => setYear(Number(event.target.value))}
            >
              {availableYears.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <button
            className="primary-button"
            onClick={() => loadReport(year)}
            disabled={loading}
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>
      </div>

      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}

      {/* Annual Summary Cards */}
      <div className="report-summary-grid">
        <div className="report-summary-card">
          <p>Annual Purchases</p>
          <h2>{formatCurrency(annualPurchases)}</h2>
        </div>

        <div className="report-summary-card">
          <p>Annual Sales</p>
          <h2>{formatCurrency(annualSales)}</h2>
        </div>

        <div className="report-summary-card">
          <p>Approved Production</p>
          <h2>{formatKg(annualProduction)}</h2>
        </div>
      </div>

      {/* Purchase & Sales Chart */}
      <div className="management-card">
        {loading && !report ? (
          <p className="empty-table">Loading report data...</p>
        ) : (
          <MonthlyChart monthlyData={monthlyData} year={year} />
        )}
      </div>

      {/* Monthly Table */}
      <div className="management-card">
        <div className="table-header">
          <h2>Monthly Business Report — {year}</h2>
        </div>

        <div className="table-responsive">
          <table className="management-table">
            <thead>
              <tr>
                <th>Month</th>
                <th>Purchases</th>
                <th>Sales</th>
                <th>Approved Output</th>
                <th>Purchase Count</th>
                <th>Sales Count</th>
              </tr>
            </thead>
            <tbody>
              {monthlyData.map((row) => (
                <tr key={row.month}>
                  <td>{row.month}</td>
                  <td>{formatCurrency(row.purchases)}</td>
                  <td>{formatCurrency(row.sales)}</td>
                  <td>{formatKg(row.productionKg)}</td>
                  <td>{row.purchaseCount.toLocaleString("en-IN")}</td>
                  <td>{row.salesCount.toLocaleString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Reports;
