import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  InvoiceExtraction,
  LineItem,
  OriginalDocumentSource,
} from '../shared/invoiceTypes.ts';
import { formatCurrency, validateInvoiceExtraction } from '../shared/validation.ts';
import { buildFlattenedInvoiceCsv, triggerCsvDownload } from '../shared/csvExport.ts';

interface ReviewScreenProps {
  source: OriginalDocumentSource;
  extraction: InvoiceExtraction;
  onChangeExtraction: (updated: InvoiceExtraction) => void;
  onBackToExtractor: () => void;
}

export const ReviewScreen: React.FC<ReviewScreenProps> = ({
  source,
  extraction,
  onChangeExtraction,
  onBackToExtractor,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [pdfViewMode, setPdfViewMode] = useState<'preview' | 'text'>(
    source.extractedPdfText ? 'text' : 'preview'
  );
  const [imageLoadFailed, setImageLoadFailed] = useState(false);

  const validation = useMemo(
    () => validateInvoiceExtraction(extraction),
    [extraction]
  );

  const updateField = <K extends keyof InvoiceExtraction>(
    key: K,
    value: InvoiceExtraction[K]
  ) => {
    onChangeExtraction({
      ...extraction,
      [key]: value,
    });
  };

  const updateLineItem = (
    index: number,
    patch: Partial<LineItem>
  ) => {
    const nextItems = extraction.line_items.map((item, idx) =>
      idx === index ? { ...item, ...patch } : item
    );
    onChangeExtraction({
      ...extraction,
      line_items: nextItems,
    });
  };

  const addLineItem = () => {
    onChangeExtraction({
      ...extraction,
      line_items: [
        ...extraction.line_items,
        { description: '', quantity: 1, unit_price: 0, amount: 0 },
      ],
    });
  };

  const removeLineItem = (index: number) => {
    onChangeExtraction({
      ...extraction,
      line_items: extraction.line_items.filter((_, idx) => idx !== index),
    });
  };

  const handleExportCsv = () => {
    const csv = buildFlattenedInvoiceCsv(extraction, validation);
    triggerCsvDownload(csv, extraction.invoice_number);
  };

  const bannerStyles = validation.hasErrors
    ? 'border-red-300 bg-red-50 text-red-900'
    : validation.hasWarnings
      ? 'border-amber-300 bg-amber-50 text-amber-900'
      : 'border-emerald-300 bg-emerald-50 text-emerald-900';

  return (
    <section aria-labelledby="review-heading" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1
            id="review-heading"
            className="font-display text-2xl font-bold tracking-tight text-slate-900"
          >
            Invoice Data Extractor · Review
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Source: {source.fileName ?? 'Pasted invoice text'} · Confidence:{' '}
            <span className="font-semibold text-slate-900">
              {extraction.extraction_confidence}
            </span>{' '}
            · Items: {extraction.line_items.length}
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToExtractor}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Input
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Original Invoice */}
        <div className="lg:col-span-5 rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Original invoice
            </h2>
            {source.kind === 'pdf' && source.extractedPdfText && (
              <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setPdfViewMode('text')}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    pdfViewMode === 'text'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Parsed Text
                </button>
                <button
                  type="button"
                  onClick={() => setPdfViewMode('preview')}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    pdfViewMode === 'preview'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  PDF Preview
                </button>
              </div>
            )}
          </div>

          <div className="p-5">
            {source.kind === 'image' && source.previewDataUrl && !imageLoadFailed ? (
              <div className="overflow-hidden rounded border border-slate-200 bg-slate-50">
                <img
                  src={source.previewDataUrl}
                  alt={source.fileName ?? 'Uploaded invoice image'}
                  referrerPolicy="no-referrer"
                  onError={() => setImageLoadFailed(true)}
                  className="max-h-[620px] w-full object-contain"
                />
              </div>
            ) : source.kind === 'image' ? (
              <div className="flex h-64 flex-col items-center justify-center rounded border border-slate-200 bg-slate-50 p-6 text-center">
                <FileText className="h-8 w-8 text-slate-400" />
                <p className="mt-2 text-sm font-medium text-slate-700">
                  {source.fileName ?? 'Invoice image'}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Image preview unavailable.
                </p>
              </div>
            ) : source.kind === 'pdf' ? (
              pdfViewMode === 'preview' && source.previewDataUrl ? (
                <iframe
                  src={source.previewDataUrl}
                  title={source.fileName ?? 'Uploaded PDF invoice'}
                  className="h-[580px] w-full rounded border border-slate-200 bg-slate-50"
                />
              ) : (
                <pre className="max-h-[580px] overflow-auto whitespace-pre-wrap rounded border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800">
                  {source.extractedPdfText ||
                    'No embedded text found in PDF (processed visually by Gemini). Switch to PDF Preview to view the document.'}
                </pre>
              )
            ) : (
              <pre className="max-h-[580px] overflow-auto whitespace-pre-wrap rounded border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800">
                {source.rawText ?? ''}
              </pre>
            )}
          </div>
        </div>

        {/* Right Column: Extracted Fields & Deterministic Validation */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Extracted fields
              </h2>
              <span className="text-xs text-slate-500">
                {isEditing ? 'Editing active — checks update live' : 'Verified view'}
              </span>
            </div>

            <div className="p-5 space-y-5">
              {/* Header Key-Value Ledger Fields */}
              <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="field-vendor"
                    className="block text-xs font-medium text-slate-500"
                  >
                    Vendor
                  </label>
                  {isEditing ? (
                    <input
                      id="field-vendor"
                      type="text"
                      value={extraction.vendor}
                      onChange={(e) => updateField('vendor', e.target.value)}
                      className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                    />
                  ) : (
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {extraction.vendor || '—'}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="field-invoice-number"
                    className="block text-xs font-medium text-slate-500"
                  >
                    Invoice no.
                  </label>
                  {isEditing ? (
                    <input
                      id="field-invoice-number"
                      type="text"
                      value={extraction.invoice_number}
                      onChange={(e) =>
                        updateField('invoice_number', e.target.value)
                      }
                      className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                    />
                  ) : (
                    <p className="mt-1 font-mono text-sm font-semibold text-slate-900">
                      {extraction.invoice_number || '—'}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="field-date"
                    className="block text-xs font-medium text-slate-500"
                  >
                    Date (YYYY-MM-DD)
                  </label>
                  {isEditing ? (
                    <input
                      id="field-date"
                      type="text"
                      value={extraction.date}
                      placeholder="YYYY-MM-DD"
                      onChange={(e) => updateField('date', e.target.value)}
                      className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                    />
                  ) : (
                    <p className="mt-1 font-mono text-sm font-medium text-slate-900">
                      {extraction.date || '—'}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="field-confidence"
                    className="block text-xs font-medium text-slate-500"
                  >
                    Extraction confidence
                  </label>
                  {isEditing ? (
                    <select
                      id="field-confidence"
                      value={extraction.extraction_confidence}
                      onChange={(e) =>
                        updateField(
                          'extraction_confidence',
                          e.target.value as InvoiceExtraction['extraction_confidence']
                        )
                      }
                      className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                    >
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  ) : (
                    <p className="mt-1 text-sm font-medium text-slate-900">
                      {extraction.extraction_confidence}
                    </p>
                  )}
                </div>
              </div>

              {/* Line Items Table */}
              <div className="border-t border-slate-200 pt-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-xs font-semibold tracking-wide text-slate-700">
                    Line Items ({extraction.line_items.length})
                  </h3>
                  {isEditing && (
                    <button
                      type="button"
                      onClick={addLineItem}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add row
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto rounded border border-slate-200">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <th className="px-3 py-2 font-semibold">Description</th>
                        <th className="px-3 py-2 text-right font-semibold w-20">
                          Qty
                        </th>
                        <th className="px-3 py-2 text-right font-semibold w-28">
                          Unit Price
                        </th>
                        <th className="px-3 py-2 text-right font-semibold w-28">
                          Amount
                        </th>
                        {isEditing && (
                          <th className="px-2 py-2 text-center font-semibold w-10">
                            <span className="sr-only">Remove</span>
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {extraction.line_items.length === 0 ? (
                        <tr>
                          <td
                            colSpan={isEditing ? 5 : 4}
                            className="px-3 py-4 text-center text-slate-500"
                          >
                            No line items extracted.
                          </td>
                        </tr>
                      ) : (
                        extraction.line_items.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/70">
                            <td className="px-3 py-2 text-slate-900">
                              {isEditing ? (
                                <input
                                  type="text"
                                  aria-label={`Line item ${idx + 1} description`}
                                  value={item.description}
                                  onChange={(e) =>
                                    updateLineItem(idx, {
                                      description: e.target.value,
                                    })
                                  }
                                  className="w-full rounded border border-slate-300 px-2 py-1 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                                />
                              ) : (
                                item.description || '—'
                              )}
                            </td>
                            <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-900">
                              {isEditing ? (
                                <input
                                  type="number"
                                  step="any"
                                  aria-label={`Line item ${idx + 1} quantity`}
                                  value={Number.isFinite(item.quantity) ? item.quantity : 0}
                                  onChange={(e) =>
                                    updateLineItem(idx, {
                                      quantity: parseFloat(e.target.value) || 0,
                                    })
                                  }
                                  className="w-full rounded border border-slate-300 px-2 py-1 text-right font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                                />
                              ) : (
                                item.quantity
                              )}
                            </td>
                            <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-900">
                              {isEditing ? (
                                <input
                                  type="number"
                                  step="0.01"
                                  aria-label={`Line item ${idx + 1} unit price`}
                                  value={Number.isFinite(item.unit_price) ? item.unit_price : 0}
                                  onChange={(e) =>
                                    updateLineItem(idx, {
                                      unit_price: parseFloat(e.target.value) || 0,
                                    })
                                  }
                                  className="w-full rounded border border-slate-300 px-2 py-1 text-right font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                                />
                              ) : (
                                formatCurrency(item.unit_price)
                              )}
                            </td>
                            <td className="px-3 py-2 text-right font-mono font-medium tabular-nums text-slate-900">
                              {isEditing ? (
                                <input
                                  type="number"
                                  step="0.01"
                                  aria-label={`Line item ${idx + 1} amount`}
                                  value={Number.isFinite(item.amount) ? item.amount : 0}
                                  onChange={(e) =>
                                    updateLineItem(idx, {
                                      amount: parseFloat(e.target.value) || 0,
                                    })
                                  }
                                  className="w-full rounded border border-slate-300 px-2 py-1 text-right font-mono text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
                                />
                              ) : (
                                formatCurrency(item.amount)
                              )}
                            </td>
                            {isEditing && (
                              <td className="px-2 py-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => removeLineItem(idx)}
                                  aria-label={`Remove line item ${idx + 1}`}
                                  className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Tax & Total Summary Ledger */}
              <div className="border-t border-slate-200 pt-4">
                <div className="ml-auto max-w-xs space-y-2 text-sm">
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Items subtotal (computed)</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      {formatCurrency(validation.computedSubtotal)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-slate-600">
                    <label htmlFor="field-tax">Tax</label>
                    {isEditing ? (
                      <input
                        id="field-tax"
                        type="number"
                        step="0.01"
                        value={Number.isFinite(extraction.tax) ? extraction.tax : 0}
                        onChange={(e) =>
                          updateField('tax', parseFloat(e.target.value) || 0)
                        }
                        className="w-28 rounded border border-slate-300 px-2 py-1 text-right font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    ) : (
                      <span className="font-mono tabular-nums text-slate-900">
                        {formatCurrency(extraction.tax)}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-200 pt-2 font-semibold text-slate-900">
                    <label htmlFor="field-total">Total</label>
                    {isEditing ? (
                      <input
                        id="field-total"
                        type="number"
                        step="0.01"
                        value={Number.isFinite(extraction.total) ? extraction.total : ''}
                        placeholder="Missing"
                        onChange={(e) => {
                          const raw = e.target.value;
                          updateField(
                            'total',
                            raw === '' ? Number.NaN : parseFloat(raw)
                          );
                        }}
                        className="w-28 rounded border border-slate-300 px-2 py-1 text-right font-mono text-sm font-semibold text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    ) : (
                      <span className="font-mono tabular-nums text-base text-slate-900">
                        {Number.isFinite(extraction.total)
                          ? formatCurrency(extraction.total)
                          : 'Missing'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Deterministic Validation Alert Banner */}
          <div
            role={validation.isValid ? 'status' : 'alert'}
            className={`rounded-lg border px-4 py-3.5 text-sm ${bannerStyles}`}
          >
            {validation.isValid ? (
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                <div>
                  <p className="font-semibold">Validation passed</p>
                  <p className="mt-0.5 text-xs">
                    Line items ({formatCurrency(validation.computedSubtotal)}) + tax (
                    {formatCurrency(extraction.tax)}) ={' '}
                    {formatCurrency(validation.computedTotal)}, matching invoice
                    total. Date and required fields verified.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    validation.hasErrors ? 'text-red-700' : 'text-amber-700'
                  }`}
                />
                <div className="space-y-1">
                  <p className="font-semibold">
                    {validation.hasErrors
                      ? 'Validation flagged for human review'
                      : 'Validation warning'}
                  </p>
                  <ul className="space-y-1 text-xs">
                    {validation.flags.map((flag, idx) => (
                      <li key={`${flag.code}-${idx}`}>{flag.message}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              className={`inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                isEditing
                  ? 'border-blue-700 bg-blue-50 text-blue-800 hover:bg-blue-100'
                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
              }`}
            >
              <Pencil className="h-4 w-4" />
              {isEditing ? 'Done editing' : 'Edit fields'}
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
