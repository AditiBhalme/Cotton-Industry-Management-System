const formatShortCurrency = (value) => {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";

  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
  if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(1)}K`;
  return `${sign}₹${abs.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
};

function MonthlyChart({ monthlyData, year }) {

  // Find maximum chart value.

  const highestValue = Math.max(
    0,
    ...monthlyData.flatMap((item) => [
      item.purchases,
      item.sales
    ])
  );

  const maxValue = highestValue || 1;

  return (

    <div className="chart-card">

      <div className="report-chart-heading">

        <div>

          <h2>Purchase and Sales Overview</h2>

          <p>Monthly transaction values — {year}</p>

        </div>

        <div className="chart-legend">

          <span>

            <i className="purchase-color"></i>
            Purchases

          </span>

          <span>

            <i className="sales-color"></i>
            Sales

          </span>

        </div>

      </div>

      {highestValue === 0 ? (

        <div className="report-empty-chart">
          No purchase or sales records for this year.
        </div>

      ) : (

        <div className="chart-wrapper">

          <div className="report-chart-content">

            <div className="chart-axis">

              <span>{formatShortCurrency(maxValue)}</span>

              <span>{formatShortCurrency(maxValue / 2)}</span>

              <span>₹0</span>

            </div>

            <div className="chart report-chart">

              {monthlyData.map((item) => (

                <div
                  className="chart-group"
                  key={item.month}
                >

                  <div className="bar-container">

                    <div
                      className="purchase-bar"
                      style={{
                        height:
                          `${item.purchases / maxValue * 100}%`
                      }}
                      title={
                        `Purchases: ${formatShortCurrency(item.purchases)}`
                      }
                      role="img"
                      aria-label={
                        `${item.month} purchases ${formatShortCurrency(item.purchases)}`
                      }
                    />

                    <div
                      className="sales-bar"
                      style={{
                        height:
                          `${item.sales / maxValue * 100}%`
                      }}
                      title={
                        `Sales: ${formatShortCurrency(item.sales)}`
                      }
                      role="img"
                      aria-label={
                        `${item.month} sales ${formatShortCurrency(item.sales)}`
                      }
                    />

                  </div>

                  <span className="month-label">
                    {item.month}
                  </span>

                </div>

              ))}

            </div>

          </div>

        </div>

      )}

    </div>

  );
}

export default MonthlyChart;