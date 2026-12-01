/**
 * CSV Export Sanitization & Hardening Utility (Phase 7.1)
 *
 * Implements protection against CSV Formula Injection (CWE-1236) and ensures
 * standard RFC-4180 escaping for commas, double quotes, and line breaks.
 */

/**
 * Sanitizes a single cell value to prevent CSV / Spreadsheet formula injection.
 * Spreadsheet engines (Excel, Google Sheets, Calc) treat cells starting with
 * `=`, `+`, `-`, `@`, `\t`, or `\r` (even after whitespace) as executable formulas.
 */
export function sanitizeCSVCell(value: unknown): string {
  if (value === null || value === undefined) {
    return '""';
  }

  let str = String(value);

  // Trim leading whitespace for formula trigger check
  const trimmed = str.trimStart();

  // If starts with potential formula trigger characters, neutralize by prefixing with a single quote
  if (
    trimmed.startsWith('=') ||
    trimmed.startsWith('+') ||
    trimmed.startsWith('-') ||
    trimmed.startsWith('@') ||
    trimmed.startsWith('\t') ||
    trimmed.startsWith('\r')
  ) {
    str = `'${str}`;
  }

  // Escape internal double quotes by doubling them
  const escaped = str.replace(/"/g, '""');

  // Always wrap in quotes for safety
  return `"${escaped}"`;
}

/**
 * Builds a hardened, safe CSV document from headers and rows.
 */
export function generateHardenedCSV(
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): string {
  const sanitizedHeaders = headers.map(h => sanitizeCSVCell(h)).join(',');
  const sanitizedRows = rows.map(row => row.map(cell => sanitizeCSVCell(cell)).join(','));

  return [sanitizedHeaders, ...sanitizedRows].join('\r\n');
}

/**
 * Triggers a client-side download of a generated CSV string.
 */
export function triggerCSVDownload(filename: string, csvContent: string): void {
  // Use UTF-8 Byte Order Mark (BOM) so Excel respects UTF-8 encoding
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
