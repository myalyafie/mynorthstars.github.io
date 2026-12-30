/**
 * Safe CSV helpers for admin exports.
 *
 * - neutralises spreadsheet formula injection (= + - @ tab CR at the start)
 * - quotes every cell and doubles embedded quotes
 * - downloads with a UTF-8 BOM so Arabic text opens correctly in Excel
 */
export function csvEscape(value: unknown): string {
  const text = String(value == null ? '' : value);
  const safe = /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
  return '"' + safe.replace(/"/g, '""') + '"';
}

export function downloadCsv(filename: string, rows: unknown[][]): void {
  const csv = '\uFEFF' + rows.map((row) => row.map(csvEscape).join(',')).join('\r\n');
  const blobUrl = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(blobUrl);
}
