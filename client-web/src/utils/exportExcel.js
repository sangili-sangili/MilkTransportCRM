import * as XLSX from 'xlsx';

/**
 * Exports an array of plain objects to an Excel (.xlsx) download.
 */
export function exportToExcel(rows, fileName = 'milk-transport-export', sheetName = 'Sheet1') {
  if (!Array.isArray(rows) || rows.length === 0) {
    return false;
  }

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  const safeName = fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`;
  XLSX.writeFile(workbook, safeName);
  return true;
}
