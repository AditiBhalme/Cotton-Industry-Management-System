// Format values for CSV export

function formatCsvValue(value) {
  let text = String(value ?? "");

  // Protect Excel from unwanted spreadsheet formulas

  if (
    typeof value === "string" &&
    (
      /^[\s\uFEFF]*[=+\-@]/.test(text) ||
      /^[\t\r\n]/.test(text)
    )
  ) {
    text = "'" + text;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

// Download CSV file

export function exportCsv(
  filename,
  columns,
  rows
) {
  const header = columns
    .map((column) =>
      formatCsvValue(column.label)
    )
    .join(",");

  const body = rows.map((row) =>
    columns
      .map((column) =>
        formatCsvValue(row[column.key])
      )
      .join(",")
  );

  const csvContent = [
    header,
    ...body,
  ].join("\r\n");

  const blob = new Blob(
    ["\uFEFF", csvContent],
    {
      type: "text/csv;charset=utf-8;",
    }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;

  link.download = `${filename}.csv`;

  document.body.appendChild(link);

  link.click();

  link.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}