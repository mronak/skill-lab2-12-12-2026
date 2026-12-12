import type {
  BenchmarkSampleResult,
  FieldScoreBreakdown,
  InvoiceExtraction,
  InvoiceLayoutCategory,
  SampleInvoice,
  ValidationResult,
} from './invoiceTypes.ts';

function normalizeLabel(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[.,]+$/g, '')
    .replace(/\s+/g, ' ');
}

function numbersMatch(a: number, b: number, tolerance = 0.02): boolean {
  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    return false;
  }
  return Math.abs(a - b) <= tolerance;
}

function lineItemsMatch(
  expected: InvoiceExtraction['line_items'],
  actual: InvoiceExtraction['line_items']
): boolean {
  if (!Array.isArray(actual) || actual.length !== expected.length) {
    return false;
  }
  return expected.every((expItem, idx) => {
    const actItem = actual[idx];
    if (!actItem) return false;
    const descExp = normalizeLabel(expItem.description);
    const descAct = normalizeLabel(actItem.description);
    const descOk =
      descAct === descExp ||
      descAct.includes(descExp) ||
      descExp.includes(descAct);

    return (
      descOk &&
      numbersMatch(actItem.quantity, expItem.quantity, 0.01) &&
      numbersMatch(actItem.unit_price, expItem.unit_price, 0.02) &&
      numbersMatch(actItem.amount, expItem.amount, 0.02)
    );
  });
}

export function scoreBenchmarkSample(
  sample: SampleInvoice,
  actual: InvoiceExtraction,
  validation: ValidationResult,
  latencyMs: number
): BenchmarkSampleResult {
  const sumFlagged = validation.flags.some((f) => f.code === 'SUM_MISMATCH');

  const fieldScores: FieldScoreBreakdown = {
    vendor: normalizeLabel(actual.vendor) === normalizeLabel(sample.expected.vendor),
    invoice_number:
      actual.invoice_number.trim().toUpperCase() ===
      sample.expected.invoice_number.trim().toUpperCase(),
    date: actual.date.trim() === sample.expected.date.trim(),
    line_items: lineItemsMatch(sample.expected.line_items, actual.line_items),
    tax: numbersMatch(actual.tax, sample.expected.tax, 0.02),
    total: numbersMatch(actual.total, sample.expected.total, 0.02),
    mismatch_flagged: sumFlagged === sample.hasIntentionalMismatch,
  };

  const values = Object.values(fieldScores);
  const matchedFields = values.filter(Boolean).length;
  const totalFields = values.length;
  const accuracyPct = Math.round((matchedFields / totalFields) * 1000) / 10;

  return {
    sampleId: sample.id,
    title: sample.title,
    layout: sample.layout,
    hasIntentionalMismatch: sample.hasIntentionalMismatch,
    expected: sample.expected,
    actual,
    validation,
    fieldScores,
    matchedFields,
    totalFields,
    accuracyPct,
    latencyMs,
  };
}

export interface BenchmarkSummary {
  completedCount: number;
  overallAccuracyPct: number;
  avgLatencyMs: number;
  mismatchDetectedCount: number;
  mismatchExpectedCount: number;
  byField: Array<{ key: keyof FieldScoreBreakdown; label: string; accuracyPct: number }>;
  byLayout: Array<{ layout: InvoiceLayoutCategory; count: number; accuracyPct: number }>;
}

const FIELD_LABELS: Array<{ key: keyof FieldScoreBreakdown; label: string }> = [
  { key: 'vendor', label: 'Vendor' },
  { key: 'invoice_number', label: 'Invoice No.' },
  { key: 'date', label: 'Date (YYYY-MM-DD)' },
  { key: 'line_items', label: 'Line Items' },
  { key: 'tax', label: 'Tax' },
  { key: 'total', label: 'Total' },
  { key: 'mismatch_flagged', label: 'Mismatch Check' },
];

export function computeBenchmarkSummary(
  results: BenchmarkSampleResult[]
): BenchmarkSummary {
  const validResults = results.filter((r) => !r.error);
  const completedCount = results.length;

  const totalMatched = results.reduce((sum, r) => sum + r.matchedFields, 0);
  const totalPossible = results.reduce((sum, r) => sum + r.totalFields, 0);
  const overallAccuracyPct =
    totalPossible > 0 ? Math.round((totalMatched / totalPossible) * 1000) / 10 : 0;

  const avgLatencyMs =
    validResults.length > 0
      ? Math.round(
          validResults.reduce((sum, r) => sum + r.latencyMs, 0) / validResults.length
        )
      : 0;

  const mismatchExpected = results.filter((r) => r.hasIntentionalMismatch);
  const mismatchDetectedCount = mismatchExpected.filter(
    (r) => r.fieldScores.mismatch_flagged
  ).length;

  const byField = FIELD_LABELS.map(({ key, label }) => {
    const passed = results.filter((r) => r.fieldScores[key]).length;
    return {
      key,
      label,
      accuracyPct:
        completedCount > 0 ? Math.round((passed / completedCount) * 1000) / 10 : 0,
    };
  });

  const layouts: InvoiceLayoutCategory[] = [
    'Corporate B2B',
    'Retail POS Receipt',
    'Consulting T&M',
    'Cloud & SaaS Billing',
    'Logistics & Freight',
  ];

  const byLayout = layouts
    .map((layout) => {
      const subset = results.filter((r) => r.layout === layout);
      const matched = subset.reduce((s, r) => s + r.matchedFields, 0);
      const total = subset.reduce((s, r) => s + r.totalFields, 0);
      return {
        layout,
        count: subset.length,
        accuracyPct: total > 0 ? Math.round((matched / total) * 1000) / 10 : 0,
      };
    })
    .filter((entry) => entry.count > 0);

  return {
    completedCount,
    overallAccuracyPct,
    avgLatencyMs,
    mismatchDetectedCount,
    mismatchExpectedCount: mismatchExpected.length,
    byField,
    byLayout,
  };
}
