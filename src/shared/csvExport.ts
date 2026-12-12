import { InvoiceExtraction, ValidationResult } from './invoiceTypes.ts';

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  const needsQuoting =
    str.includes(',') ||
    str.includes('"') ||
    str.includes('\n') ||
    str.includes('\r');
  if (!needsQuoting) {
    return str;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

/**
 * Generates a flattened CSV with one row per line item, suited for ERP/accounting imports.
 */
export function buildFlattenedInvoiceCsv(
  extraction: InvoiceExtraction,
  validation: ValidationResult
): string {
  const headers = [
    'vendor',
    'invoice_number',
    'date',
    'line_item_description',
    'quantity',
    'unit_price',
    'amount',
    'tax',
    'total',
    'extraction_confidence',
    'validation_status',
    'validation_flags',
  ];

  const status = validation.isValid ? 'VALID' : 'FLAGGED';
  const flagSummary = validation.flags.map((f) => f.message).join(' | ');

  const rows: string[] = [headers.join(',')];

  const items =
    extraction.line_items.length > 0
      ? extraction.line_items
      : [{ description: '', quantity: 0, unit_price: 0, amount: 0 }];

  for (const item of items) {
    const row = [
      escapeCsvCell(extraction.vendor),
      escapeCsvCell(extraction.invoice_number),
      escapeCsvCell(extraction.date),
      escapeCsvCell(item.description),
      escapeCsvCell(item.quantity),
      escapeCsvCell(Number(item.unit_price).toFixed(2)),
      escapeCsvCell(Number(item.amount).toFixed(2)),
      escapeCsvCell(Number(extraction.tax).toFixed(2)),
      escapeCsvCell(Number(extraction.total).toFixed(2)),
      escapeCsvCell(extraction.extraction_confidence),
      escapeCsvCell(status),
      escapeCsvCell(flagSummary),
    ];
    rows.push(row.join(','));
  }

  return rows.join('\n');
}

export function triggerCsvDownload(
  csvContent: string,
  invoiceNumber: string
): void {
  const safeName =
    (invoiceNumber || 'invoice')
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'invoice';
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${safeName}_extracted.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
