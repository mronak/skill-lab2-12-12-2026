import {
  InvoiceExtraction,
  ValidationFlag,
  ValidationResult,
} from './invoiceTypes.ts';

const SUM_TOLERANCE = 0.02;

function roundCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(value: number): string {
  if (!Number.isFinite(value)) {
    return '$0.00';
  }
  const absFormatted = Math.abs(value).toFixed(2);
  return value < 0 ? `-$${absFormatted}` : `$${absFormatted}`;
}

export function isValidIsoDate(dateStr: string): boolean {
  const trimmed = dateStr.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

/**
 * Deterministic rule-based validation layer.
 * Runs independently of the LLM to catch arithmetic mismatches, malformed dates,
 * missing required fields, and low-confidence extractions.
 */
export function validateInvoiceExtraction(
  data: InvoiceExtraction
): ValidationResult {
  const flags: ValidationFlag[] = [];

  const safeLineItems = Array.isArray(data.line_items) ? data.line_items : [];
  const computedSubtotal = roundCents(
    safeLineItems.reduce((sum, item) => {
      const amt = Number(item?.amount);
      return sum + (Number.isFinite(amt) ? amt : 0);
    }, 0)
  );

  const taxVal = Number(data.tax);
  const safeTax = Number.isFinite(taxVal) ? roundCents(taxVal) : 0;
  const totalVal = Number(data.total);
  const hasValidTotalNumber =
    data.total !== null &&
    data.total !== undefined &&
    Number.isFinite(totalVal);
  const reportedTotal = hasValidTotalNumber ? roundCents(totalVal) : 0;

  const computedTotal = roundCents(computedSubtotal + safeTax);
  const variance = roundCents(reportedTotal - computedTotal);

  // 1. Missing required fields check (vendor, invoice_number, date, total)
  const missingFields: string[] = [];
  if (!data.vendor || data.vendor.trim().length === 0) {
    missingFields.push('vendor');
  }
  if (!data.invoice_number || data.invoice_number.trim().length === 0) {
    missingFields.push('invoice_number');
  }
  if (!data.date || data.date.trim().length === 0) {
    missingFields.push('date');
  }
  if (!hasValidTotalNumber) {
    missingFields.push('total');
  }

  if (missingFields.length > 0) {
    flags.push({
      code: 'MISSING_FIELD',
      severity: 'error',
      field: missingFields.join(', '),
      message: `Missing required field${missingFields.length > 1 ? 's' : ''}: ${missingFields.join(', ')}.`,
    });
  }

  // 2. Date format check (YYYY-MM-DD)
  if (data.date && data.date.trim().length > 0 && !isValidIsoDate(data.date)) {
    flags.push({
      code: 'INVALID_DATE',
      severity: 'warning',
      field: 'date',
      message: `Invalid date format "${data.date.trim()}". Expected YYYY-MM-DD.`,
    });
  }

  // 3. Arithmetic sum check: sum(line_items.amount) + tax == total (±$0.02 tolerance)
  if (hasValidTotalNumber && Math.abs(variance) > SUM_TOLERANCE) {
    flags.push({
      code: 'SUM_MISMATCH',
      severity: 'error',
      field: 'total',
      message: `Mismatch: items plus tax = ${formatCurrency(computedTotal)}, total reads ${formatCurrency(reportedTotal)}. Flagged for human review before export.`,
    });
  }

  // 4. Confidence check
  if (data.extraction_confidence === 'Low') {
    flags.push({
      code: 'LOW_CONFIDENCE',
      severity: 'warning',
      field: 'extraction_confidence',
      message:
        'Low extraction confidence reported by parser. Verify fields against original document.',
    });
  }

  const hasErrors = flags.some((f) => f.severity === 'error');
  const hasWarnings = flags.some((f) => f.severity === 'warning');

  return {
    isValid: flags.length === 0,
    hasErrors,
    hasWarnings,
    computedSubtotal,
    computedTotal,
    reportedTotal,
    variance,
    flags,
  };
}
