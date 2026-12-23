import {
  useState,
  useEffect,
  useCallback,
} from "react";

import { Link } from "react-router-dom";

import { getDashboard } from "../services/dashboardServices";

import { getErrorMessage } from "../services/api";

import AdminOnly from "../components/AdminOnly";

import "../styles/dashboard-api.css";

const formatCurrency = (value) => {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";

  if (abs >= 1e7) {
    return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  }
  if (abs >= 1e5) {
    return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
  }
  if (abs >= 1e3) {
    return `${sign}₹${(abs / 1e3).toFixed(1)}K`;
  }
  return `${sign}₹${abs.toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;
};

const formatWeight = (value) => {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";

  if (abs >= 1000) {
    return `${sign}${(abs / 1000).toLocaleString("en-IN", {
      maximumFractionDigits: 1,
    })} t`;
  }
  return `${sign}${abs.toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })} kg`;
};

// Dashboard summary card

function DashboardCard({
  title,
  value,
  description,
  path,
  variant = "",
}) {
  return (
    <article
      className={`live-stat-card ${variant}`}
    >

      <p>{title}</p>

      <h2>{value}</h2>

      <div className="live-stat-footer">

        <small>{description}</small>

        <Link to={path}>
          View
        </Link>

      </div>

    </article>
  );
}

// Purchase and sales chart

function MonthlyChart({ data }) {
  const maximum = Math.max(
    1,
    ...data.flatMap((item) => [
      item.purchases,
      item.sales,
    ])
  );

  return (
    <section className="live-panel">

      <div className="live-panel-heading">

        <div>

          <h2>Purchase & Sales Overview</h2>

          <p>Last six calendar months</p>

        </div>

      </div>

      <div className="live-chart-legend">

        <span>

          <i className="purchase-color" />

          Purchases

        </span>

        <span>

          <i className="sale-color" />

          Sales

        </span>

      </div>

      <div className="live-chart">

        {data.map((item) => (

          <div
            className="live-chart-month"
            key={item.month}
          >

            <strong>{item.month}</strong>

            <div className="live-bar-group">

              <div className="live-bar-row">

                <div
                  className="live-bar-track"
                  aria-hidden="true"
                >

                  <div
                    className="live-bar purchase-color"
                    style={{
                      width: `${
                        (item.purchases / maximum) * 100
                      }%`,
                    }}
                  />

                </div>

                <span>
                  {formatCurrency(item.purchases)}
                </span>

              </div>

              <div className="live-bar-row">

                <div
                  className="live-bar-track"
                  aria-hidden="true"
                >

                  <div
                    className="live-bar sale-color"
                    style={{
                      width: `${
                        (item.sales / maximum) * 100
                      }%`,
                    }}
                  />

                </div>

                <span>
                  {formatCurrency(item.sales)}
                </span>

              </div>

            </div>

          </div>

        ))}

      </div>

    </section>
  );
}

// Main Dashboard

function Dashboard() {
  const [data, setData] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  // Load dashboard data

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);

      setError("");

      const response = await getDashboard();

      setData(response);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadDashboard();
    });
  }, [loadDashboard]);

  const productionStatuses = data
    ? [
        {
          label: "Approved",
          value: data.approvedProductions,
          color: "approved-color",
        },
        {
          label: "Pending",
          value: data.pendingProductions,
          color: "pending-color",
        },
        {
          label: "Rejected",
          value: data.rejectedProductions,
          color: "rejected-color",
        },
      ]
    : [];

  const totalProductions =
    data?.totalProductionRecords ?? 0;

  return (
    <main className="live-dashboard">

      {/* Dashboard Heading */}

      <div className="live-dashboard-header">

        <div>

          <h1>Dashboard</h1>

          <p>
            Cotton industry operations and business overview.
            <span className="unit-hint">t (tonnes) = 1,000 kg</span>
          </p>

        </div>

        <button
          className="primary-button"
          onClick={loadDashboard}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "Refresh Dashboard"}
        </button>

      </div>

      {/* Error Message */}

      {error && (

        <div
          className="error-message"
          role="alert"
        >
          {error}
        </div>

      )}

      {/* Loading */}

      {!data && loading && (

        <div
          className="live-panel live-empty"
          role="status"
        >
          Loading dashboard data...
        </div>

      )}

      {data && (

        <>

          {/* Stock Alert */}

          {data.lowStock && (

            <div className="live-stock-alert">

              <div>

                <strong>Low Raw Cotton Stock</strong>

                <p>
                  Available:{" "}
                  {formatWeight(data.rawStock)}.
                  Reorder level:{" "}
                  {formatWeight(data.reorderLevel)}.
                </p>

              </div>

              <Link to="/purchases">
                Manage Purchases
              </Link>

            </div>

          )}

          {/* Main Summary Cards */}

          <div className="live-stat-grid">

            <DashboardCard
              title="Total Purchases"
              value={formatCurrency(
                data.totalPurchaseAmount
              )}
              description="All recorded purchases"
              path="/purchases"
            />

            <DashboardCard
              title="Total Sales"
              value={formatCurrency(
                data.totalSalesAmount
              )}
              description="All recorded sales"
              path="/sales"
              variant="green-card"
            />

            <DashboardCard
              title="Raw Cotton Stock"
              value={formatWeight(data.rawStock)}
              description="Available raw cotton"
              path="/inventory"
            />

            <DashboardCard
              title="Finished Stock"
              value={formatWeight(data.finishedStock)}
              description="Available for sale"
              path="/inventory"
              variant="green-card"
            />

            <DashboardCard
              title="Supplier Payable"
              value={formatCurrency(
                data.totalPayable
              )}
              description="Outstanding supplier payments"
              path="/payments"
              variant="amber-card"
            />

            <DashboardCard
              title="Customer Receivable"
              value={formatCurrency(
                data.totalReceivable
              )}
              description="Outstanding customer receipts"
              path="/payments"
              variant="amber-card"
            />

          </div>

          {/* Business Directory Summary */}

          <div className="live-directory-grid">

            <Link
              to="/suppliers"
              className="live-directory-card"
            >
              <span>Suppliers</span>

              <strong>{data.totalSuppliers}</strong>
            </Link>

            <Link
              to="/customers"
              className="live-directory-card"
            >
              <span>Customers</span>

              <strong>{data.totalCustomers}</strong>
            </Link>

            <Link
              to="/employees"
              className="live-directory-card"
            >
              <span>Employees</span>

              <strong>{data.totalEmployees}</strong>
            </Link>

            <Link
              to="/inventory"
              className="live-directory-card"
            >
              <span>Products</span>

              <strong>{data.totalProducts}</strong>
            </Link>

          </div>

          {/* Charts and Production Overview */}

          <div className="live-analysis-grid">

            <MonthlyChart
              data={data.monthlyData}
            />

            <section className="live-panel">

              <div className="live-panel-heading">

                <div>

                  <h2>Production Overview</h2>

                  <p>
                    {totalProductions} production records
                  </p>

                </div>

              </div>

              <div className="live-production-list">

                <div>
                  <span>Raw Cotton Processed</span>

                  <strong>
                    {formatWeight(data.totalInputKg)}
                  </strong>
                </div>

                <div>
                  <span>Total Production Output</span>

                  <strong>
                    {formatWeight(data.totalOutputKg)}
                  </strong>
                </div>

                <div>
                  <span>Approved Output</span>

                  <strong>
                    {formatWeight(data.approvedOutputKg)}
                  </strong>
                </div>

                <div>
                  <span>Production Waste</span>

                  <strong>
                    {formatWeight(data.totalWasteKg)}
                  </strong>
                </div>

              </div>

              <h3 className="live-quality-heading">
                Quality Inspection
              </h3>

              <div className="live-quality-list">

                {productionStatuses.map((status) => (

                  <div key={status.label}>

                    <div className="live-quality-label">

                      <span>
                        {status.label}
                      </span>

                      <strong>
                        {status.value}
                      </strong>

                    </div>

                    <div
                      className="live-bar-track"
                      aria-hidden="true"
                    >

                      <div
                        className={`live-bar ${status.color}`}
                        style={{
                          width: `${
                            totalProductions > 0

                              ? (status.value /
                                  totalProductions) * 100

                              : 0
                          }%`,
                        }}
                      />

                    </div>

                  </div>

                ))}

              </div>

              <Link
                className="live-panel-link"
                to="/quality"
              >
                View Quality Inspections
              </Link>

            </section>

          </div>

          {/* Payment Overview (Owner/Admin only) */}

          <AdminOnly>

          <section className="live-panel">

            <div className="live-panel-heading">

              <h2>Payment Overview</h2>

              <Link
                className="live-panel-link"
                to="/payments"
              >
                View Payments
              </Link>

            </div>

            <div className="live-payment-grid">

              <div>

                <p>Paid to Suppliers</p>

                <strong>
                  {formatCurrency(data.totalPaid)}
                </strong>

              </div>

              <div>

                <p>Received from Customers</p>

                <strong>
                  {formatCurrency(data.totalReceived)}
                </strong>

              </div>

              <div>

                <p>Pending Supplier Payments</p>

                <strong>
                  {formatCurrency(data.totalPayable)}
                </strong>

              </div>

              <div>

                <p>Pending Customer Receipts</p>

                <strong>
                  {formatCurrency(data.totalReceivable)}
                </strong>

              </div>

            </div>

          </section>

          </AdminOnly>

          {/* Recent Transactions */}

          <div className="live-transaction-grid">

            {/* Recent Purchases */}

            <section className="live-panel">

              <div className="live-panel-heading">

                <h2>Recent Purchases</h2>

                <Link
                  className="live-panel-link"
                  to="/purchases"
                >
                  View All
                </Link>

              </div>

              <div className="table-responsive">

                <table className="management-table">

                  <thead>

                    <tr>
                      <th>Supplier</th>
                      <th>Date</th>
                      <th>Amount</th>
                    </tr>

                  </thead>

                  <tbody>

                    {data.recentPurchases.length === 0 ? (

                      <tr>
                        <td
                          colSpan={3}
                          className="empty-table"
                        >
                          No purchase records.
                        </td>
                      </tr>

                    ) : (

                      data.recentPurchases.map(
                        (purchase) => (

                          <tr key={purchase.id}>

                            <td>{purchase.supplierName}</td>

                            <td>{purchase.date}</td>

                            <td>
                              {formatCurrency(purchase.total)}
                            </td>

                          </tr>

                        )
                      )

                    )}

                  </tbody>

                </table>

              </div>

            </section>

            {/* Recent Sales */}

            <section className="live-panel">

              <div className="live-panel-heading">

                <h2>Recent Sales</h2>

                <Link
                  className="live-panel-link"
                  to="/sales"
                >
                  View All
                </Link>

              </div>

              <div className="table-responsive">

                <table className="management-table">

                  <thead>

                    <tr>
                      <th>Customer</th>
                      <th>Product</th>
                      <th>Amount</th>
                    </tr>

                  </thead>

                  <tbody>

                    {data.recentSales.length === 0 ? (

                      <tr>
                        <td
                          colSpan={3}
                          className="empty-table"
                        >
                          No sales records.
                        </td>
                      </tr>

                    ) : (

                      data.recentSales.map((sale) => (

                        <tr key={sale.id}>

                          <td>{sale.customerName}</td>

                          <td>{sale.productName}</td>

                          <td>
                            {formatCurrency(sale.total)}
                          </td>

                        </tr>

                      ))

                    )}

                  </tbody>

                </table>

              </div>

            </section>

          </div>

        </>

      )}

    </main>
  );
}

export default Dashboard;