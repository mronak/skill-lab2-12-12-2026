import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  ConfidenceLevel,
  InvoiceExtraction,
  LineItem,
} from '../shared/invoiceTypes.ts';

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';

const EXTRACTION_SYSTEM_INSTRUCTION = `You are a high-precision accounts-payable invoice and receipt data extraction engine.

Your sole responsibility is to extract the exact structured data present in the provided invoice document (text, PDF, or image) into the required JSON schema.

CRITICAL RULES:
1. NEVER auto-correct, recalculate, or alter arithmetic errors on the invoice. Extract the exact printed numbers for each line item's quantity, unit_price, amount, tax, and total—even if sum(line_items.amount) + tax does NOT equal total. Downstream deterministic code audits the math.
2. Normalize "date" to YYYY-MM-DD whenever a valid calendar date is present (e.g., "Nov 4, 2026" -> "2026-11-04", "10/22/2026" -> "2026-10-22"). If no date appears on the document, return "". If an ambiguous or malformed date cannot be resolved, return the raw date text.
3. For "vendor", extract the primary merchant/issuer name in clean readable casing (preserving legal suffixes like Inc., LLC, LLP, Co. if shown).
4. For "invoice_number", extract only the identifier itself (e.g., "INV-2041", "MOS-88412", "HH-903412"), stripping prefixes like "Invoice #", "No:", or "RCPT:".
5. For "line_items", extract every billed line item row with its clean item/service description (without leading bullet symbols or trailing price/quantity text), numeric quantity, numeric unit_price, and numeric line amount. If quantity or unit_price is omitted on a flat fee line, set quantity to 1 and unit_price to amount.
6. For "tax", return 0 if no tax line is shown or tax is $0.00.
7. Set "extraction_confidence" to:
   - "High" when all key fields and line items are clearly legible and unambiguous.
   - "Medium" when minor formatting ambiguity or partial OCR noise exists.
   - "Low" when key fields (vendor, invoice_number, date, or total) are missing, illegible, or heavily degraded.`;

const INVOICE_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    vendor: {
      type: Type.STRING,
      description: 'Merchant, supplier, or issuer name shown on the invoice.',
    },
    invoice_number: {
      type: Type.STRING,
      description: 'Invoice, receipt, ticket, or waybill identifier without label prefixes.',
    },
    date: {
      type: Type.STRING,
      description: 'Invoice issue date normalized to YYYY-MM-DD format.',
    },
    line_items: {
      type: Type.ARRAY,
      description: 'Ordered list of line items extracted verbatim from the invoice.',
      items: {
        type: Type.OBJECT,
        properties: {
          description: {
            type: Type.STRING,
            description: 'Clean line item or service description.',
          },
          quantity: {
            type: Type.NUMBER,
            description: 'Numeric quantity billed for this line item.',
          },
          unit_price: {
            type: Type.NUMBER,
            description: 'Numeric unit price or hourly rate.',
          },
          amount: {
            type: Type.NUMBER,
            description: 'Exact line total amount printed on the invoice.',
          },
        },
        required: ['description', 'quantity', 'unit_price', 'amount'],
      },
    },
    tax: {
      type: Type.NUMBER,
      description: 'Exact tax amount printed on the invoice (0 if none).',
    },
    total: {
      type: Type.NUMBER,
      nullable: true,
      description: 'Exact grand total amount printed on the invoice. Do NOT recalculate or fix math errors.',
    },
    extraction_confidence: {
      type: Type.STRING,
      enum: ['High', 'Medium', 'Low'],
      description: 'Parser confidence in legibility and completeness of extracted fields.',
    },
  },
  required: [
    'vendor',
    'invoice_number',
    'date',
    'line_items',
    'tax',
    'total',
    'extraction_confidence',
  ],
};

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim().length === 0) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function normalizeConfidence(value: unknown): ConfidenceLevel {
  if (value === 'High' || value === 'Medium' || value === 'Low') {
    return value;
  }
  return 'Medium';
}

function normalizeNumber(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function normalizeExtraction(raw: Record<string, unknown>): InvoiceExtraction {
  const rawItems = Array.isArray(raw.line_items) ? raw.line_items : [];
  const line_items: LineItem[] = rawItems.map((item) => {
    const obj = (item ?? {}) as Record<string, unknown>;
    return {
      description: typeof obj.description === 'string' ? obj.description.trim() : '',
      quantity: normalizeNumber(obj.quantity, 1),
      unit_price: normalizeNumber(obj.unit_price, 0),
      amount: normalizeNumber(obj.amount, 0),
    };
  });

  const totalRaw = raw.total;
  const total =
    totalRaw === null || totalRaw === undefined || !Number.isFinite(Number(totalRaw))
      ? Number.NaN
      : Number(totalRaw);

  return {
    vendor: typeof raw.vendor === 'string' ? raw.vendor.trim() : '',
    invoice_number:
      typeof raw.invoice_number === 'string' ? raw.invoice_number.trim() : '',
    date: typeof raw.date === 'string' ? raw.date.trim() : '',
    line_items,
    tax: normalizeNumber(raw.tax, 0),
    total,
    extraction_confidence: normalizeConfidence(raw.extraction_confidence),
  };
}

function formatGeminiErrorMessage(rawMessage: string): string {
  try {
    const parsed = JSON.parse(rawMessage) as {
      error?: { code?: number; status?: string; message?: string };
    };
    const code = parsed?.error?.code;
    const status = parsed?.error?.status;
    if (code === 429 || status === 'RESOURCE_EXHAUSTED') {
      return 'Gemini API quota limit reached (429). Please retry later or select a billing-enabled API key in Settings > Secrets.';
    }
    if (code === 401 || code === 403 || status === 'PERMISSION_DENIED') {
      return 'Gemini API key is invalid or unauthorized. Please check your key in Settings > Secrets.';
    }
    if (parsed?.error?.message) {
      return parsed.error.message;
    }
  } catch {
    // rawMessage is not JSON
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
    return 'Gemini API quota limit reached (429). Please retry later or select a billing-enabled API key in Settings > Secrets.';
  }
  return rawMessage;
}

export interface ExtractDocumentInput {
  rawText?: string;
  file?: {
    mimeType: 'application/pdf' | 'image/png' | 'image/jpeg';
    base64Data: string;
    parsedPdfText?: string;
  };
}

async function runExtractionWithModel(
  ai: GoogleGenAI,
  model: string,
  parts: Array<
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
  >
): Promise<InvoiceExtraction> {
  const thinkingLevel =
    model === FALLBACK_MODEL ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW;

  const response = await ai.models.generateContent({
    model,
    contents: { parts },
    config: {
      systemInstruction: EXTRACTION_SYSTEM_INSTRUCTION,
      responseMimeType: 'application/json',
      responseSchema: INVOICE_RESPONSE_SCHEMA,
      thinkingConfig: {
        thinkingLevel,
      },
    },
  });

  const text = (response.text ?? '').trim();
  if (!text) {
    throw new Error('Gemini returned an empty response.');
  }

  const parsed = JSON.parse(text) as Record<string, unknown>;
  return normalizeExtraction(parsed);
}

export async function extractInvoiceWithGemini(
  input: ExtractDocumentInput
): Promise<InvoiceExtraction> {
  const ai = getGeminiClient();

  const parts: Array<
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
  > = [];

  if (input.file) {
    parts.push({
      inlineData: {
        mimeType: input.file.mimeType,
        data: input.file.base64Data,
      },
    });
    if (input.file.parsedPdfText && input.file.parsedPdfText.trim().length > 0) {
      parts.push({
        text: `Locally extracted text from the uploaded PDF (use alongside the attached document):\n\n${input.file.parsedPdfText.trim()}`,
      });
    } else {
      parts.push({
        text: 'Extract all invoice fields and line items from this uploaded document exactly as printed.',
      });
    }
  } else if (input.rawText && input.rawText.trim().length > 0) {
    parts.push({
      text: `Extract all invoice fields and line items from the following invoice text exactly as printed:\n\n${input.rawText.trim()}`,
    });
  } else {
    throw new Error('No invoice file or text was provided for extraction.');
  }

  const modelsToTry = [PRIMARY_MODEL, FALLBACK_MODEL];
  let lastError: unknown;

  for (const model of modelsToTry) {
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        return await runExtractionWithModel(ai, model, parts);
      } catch (error) {
        lastError = error;
        const message = error instanceof Error ? error.message : String(error);
        const isQuota =
          message.includes('429') || message.includes('RESOURCE_EXHAUSTED');

        // If primary model hits free-tier quota limit, immediately switch to fallback Gemini model
        if (isQuota && model === PRIMARY_MODEL) {
          break;
        }

        const isTransient =
          message.includes('503') || message.toLowerCase().includes('fetch');
        if (!isTransient || attempt === 2) {
          if (!isQuota) {
            throw new Error(formatGeminiErrorMessage(message));
          }
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
      }
    }
  }

  const errMsg =
    lastError instanceof Error ? lastError.message : 'Failed to extract invoice data.';
  throw new Error(formatGeminiErrorMessage(errMsg));
}
