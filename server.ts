import 'dotenv/config';
import { createServer as createHttpServer } from 'http';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { extractText } from 'unpdf';
import { extractInvoiceWithGemini } from './src/server/geminiExtractor.ts';
import { validateInvoiceExtraction } from './src/shared/validation.ts';
import type { ExtractionApiResponse } from './src/shared/invoiceTypes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
]);

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_TEXT_LENGTH = 60000;

interface ExtractRequestBody {
  rawText?: unknown;
  file?: {
    fileName?: unknown;
    mimeType?: unknown;
    base64Data?: unknown;
  };
}

function normalizeMimeType(mime: string): 'application/pdf' | 'image/png' | 'image/jpeg' | null {
  const lower = mime.toLowerCase().trim();
  if (lower === 'image/jpg') {
    return 'image/jpeg';
  }
  if (ALLOWED_MIME_TYPES.has(lower)) {
    return lower as 'application/pdf' | 'image/png' | 'image/jpeg';
  }
  return null;
}

async function startServer(): Promise<void> {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/extract', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as ExtractRequestBody;
      const rawText = typeof body.rawText === 'string' ? body.rawText.trim() : '';

      if (body.file && typeof body.file === 'object') {
        const rawMime =
          typeof body.file.mimeType === 'string' ? body.file.mimeType : '';
        const mimeType = normalizeMimeType(rawMime);
        if (!mimeType) {
          res.status(400).json({
            error: 'Unsupported file type. Please upload a PDF, PNG, or JPG invoice.',
          });
          return;
        }

        const base64Data =
          typeof body.file.base64Data === 'string'
            ? body.file.base64Data.replace(/^data:[^;]+;base64,/, '').trim()
            : '';

        if (!base64Data) {
          res.status(400).json({
            error: 'Uploaded file payload is empty.',
          });
          return;
        }

        const buffer = Buffer.from(base64Data, 'base64');
        if (buffer.byteLength === 0 || buffer.byteLength > MAX_FILE_BYTES) {
          res.status(400).json({
            error: 'Uploaded file must be between 1 byte and 10 MB.',
          });
          return;
        }

        let parsedPdfText = '';
        if (mimeType === 'application/pdf') {
          try {
            const pdfResult = await extractText(new Uint8Array(buffer), {
              mergePages: true,
            });
            parsedPdfText = (pdfResult.text ?? '').trim();
          } catch {
            // Scanned or image-only PDFs may yield no embedded text; Gemini processes the PDF bytes directly.
            parsedPdfText = '';
          }
        }

        const extraction = await extractInvoiceWithGemini({
          file: {
            mimeType,
            base64Data,
            parsedPdfText,
          },
        });
        const validation = validateInvoiceExtraction(extraction);

        const payload: ExtractionApiResponse = {
          extraction,
          validation,
          parsedText: parsedPdfText,
          sourceKind: mimeType === 'application/pdf' ? 'pdf' : 'image',
        };
        res.json(payload);
        return;
      }

      if (!rawText) {
        res.status(400).json({
          error: 'Please upload an invoice file (PDF, PNG, JPG) or paste invoice text.',
        });
        return;
      }

      if (rawText.length > MAX_TEXT_LENGTH) {
        res.status(400).json({
          error: `Invoice text exceeds the ${MAX_TEXT_LENGTH.toLocaleString()} character limit.`,
        });
        return;
      }

      const extraction = await extractInvoiceWithGemini({ rawText });
      const validation = validateInvoiceExtraction(extraction);

      const payload: ExtractionApiResponse = {
        extraction,
        validation,
        parsedText: rawText,
        sourceKind: 'text',
      };
      res.json(payload);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unexpected server error during extraction.';
      const status =
        message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')
          ? 401
          : message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 500;
      res.status(status).json({ error: message });
    }
  });

  const httpServer = createHttpServer(app);

  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr:
          process.env.DISABLE_HMR === 'true'
            ? false
            : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Invoice Data Extractor server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
