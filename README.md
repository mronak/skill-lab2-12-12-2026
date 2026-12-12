# Invoice and Receipt Data Extraction Workbench

An accounts-payable document extraction and verification application built with **React**, **TypeScript**, **Express**, and **Gemini Structured Outputs**. It parses uploaded PDF, PNG, or JPG invoices—or pasted raw invoice text—into strict JSON, audits every figure with a deterministic rule-based validation engine, supports real-time inline editing, and exports flattened accounting-ready CSVs.

---

## Architecture & Tech Stack

### Why This Tech Stack?
- **End-to-End TypeScript (`React` + `Express` + Shared Validation)**: Allows the exact same data types and deterministic validation rules (`src/shared/validation.ts`) to run both on the backend during extraction and instantaneously in the browser whenever a reviewer edits a field.
- **Multimodal LLM with Structured Schema (`Gemini API`)**: Eliminates brittle regex templates and separate OCR pipelines by natively handling raw text, PDFs, and scanned images while enforcing a strict JSON contract (`responseSchema`, `temperature = 0`).
- **Express Backend Proxy**: Isolates `GEMINI_API_KEY` strictly on the server so credentials never leak into client-side bundles or public Git commits.

### System Components
- **Frontend (`React 19` + `TypeScript` + `Tailwind CSS`)**:
  - **Input Screen (`Invoice Data Extractor`)**: Dual-mode entry with a drag-and-drop file dropzone (`PDF`, `PNG`, `JPG`) alongside a raw text area and a **Load Sample Invoice** selector containing 5 varied layouts (including 2 deliberate math mismatch cases).
  - **Review Screen (`Invoice Data Extractor · Review`)**: Side-by-side workspace displaying the original uploaded document/text on the left and structured editable fields + line items table on the right. Every edit re-runs the deterministic validation engine in real time.
  - **Accuracy Benchmark (`Accuracy Benchmark (15 Samples)`)**: Live evaluation runner testing 15 varied invoices across 5 layouts against ground truth.
- **Backend (`Express` + `tsx` + `unpdf`)**:
  - Parses uploaded PDFs locally on the server with `unpdf` first to extract embedded text, then forwards the structured extraction request to Gemini via `@google/genai`.
  - Validates MIME types (`application/pdf`, `image/png`, `image/jpeg`) and enforces a 10 MB upload cap.
- **LLM Structured Output (`@google/genai` — `gemini-4-hydrogen`)**:
  - Uses `responseMimeType: "application/json"` with `temperature: 0` and a strict `responseSchema` (`Type.OBJECT`, `Type.ARRAY`, `Type.NUMBER`, `Type.STRING`) enforcing:
    - `vendor`: string
    - `invoice_number`: string
    - `date`: string (`YYYY-MM-DD`)
    - `line_items`: array of `{ description, quantity, unit_price, amount }`
    - `tax`: number
    - `total`: number (nullable if missing from document)
    - `extraction_confidence`: `"High" | "Medium" | "Low"`

---

## Deterministic Validation vs. LLM Reasoning

A core reliability principle of this application is **strict separation between probabilistic parsing and deterministic auditing**:

1. **LLM Responsibility (Extraction Only)**:
   - The system instruction explicitly directs Gemini
