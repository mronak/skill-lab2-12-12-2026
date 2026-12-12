export type ConfidenceLevel = 'High' | 'Medium' | 'Low';

export interface LineItem {
  description: string;
  quantity: number;
  unit_price: number;
  amount: number;
}

export interface InvoiceExtraction {
  vendor: string;
  invoice_number: string;
  date: string;
  line_items: LineItem[];
  tax: number;
  total: number;
  extraction_confidence: ConfidenceLevel;
}

export type ValidationFlagCode =
  | 'SUM_MISMATCH'
  | 'INVALID_DATE'
  | 'MISSING_FIELD'
  | 'LOW_CONFIDENCE';

export type ValidationSeverity = 'error' | 'warning';

export interface ValidationFlag {
  code: ValidationFlagCode;
  severity: ValidationSeverity;
  message: string;
  field?: string;
}

export interface ValidationResult {
  isValid: boolean;
  hasErrors: boolean;
  hasWarnings: boolean;
  computedSubtotal: number;
  computedTotal: number;
  reportedTotal: number;
  variance: number;
  flags: ValidationFlag[];
}

export interface OriginalDocumentSource {
  kind: 'text' | 'image' | 'pdf';
  fileName?: string;
  mimeType?: string;
  rawText?: string;
  previewDataUrl?: string;
  extractedPdfText?: string;
}

export interface ExtractionApiResponse {
  extraction: InvoiceExtraction;
  validation: ValidationResult;
  parsedText: string;
  sourceKind: 'text' | 'image' | 'pdf';
}

export type InvoiceLayoutCategory =
  | 'Corporate B2B'
  | 'Retail POS Receipt'
  | 'Consulting T&M'
  | 'Cloud & SaaS Billing'
  | 'Logistics & Freight';

export interface SampleInvoice {
  id: string;
  title: string;
  layout: InvoiceLayoutCategory;
  isQuickSample: boolean;
  hasIntentionalMismatch: boolean;
  description: string;
  rawText: string;
  expected: InvoiceExtraction;
}

export interface FieldScoreBreakdown {
  vendor: boolean;
  invoice_number: boolean;
  date: boolean;
  line_items: boolean;
  tax: boolean;
  total: boolean;
  mismatch_flagged: boolean;
}

export interface BenchmarkSampleResult {
  sampleId: string;
  title: string;
  layout: InvoiceLayoutCategory;
  hasIntentionalMismatch: boolean;
  expected: InvoiceExtraction;
  actual: InvoiceExtraction | null;
  validation: ValidationResult | null;
  fieldScores: FieldScoreBreakdown;
  matchedFields: number;
  totalFields: number;
  accuracyPct: number;
  latencyMs: number;
  error?: string;
}
