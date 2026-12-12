import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Eye,
  Loader2,
  Play,
  Square,
  X,
} from 'lucide-react';
import { SAMPLE_INVOICES } from '../shared/sampleInvoices.ts';
import type {
  BenchmarkSampleResult,
  ExtractionApiResponse,
  InvoiceExtraction,
  OriginalDocumentSource,
  SampleInvoice,
} from '../shared/invoiceTypes.ts';
import {
  computeBenchmarkSummary,
  scoreBenchmarkSample,
} from '../shared/benchmarkScoring.ts';

interface BenchmarkScreenProps {
  onInspectResult: (
    source: OriginalDocumentSource,
    extraction: InvoiceExtraction
  ) => void;
  onLoadInExtractor: (sample: SampleInvoice) => void;
}

export const BenchmarkScreen: React.FC<BenchmarkScreenProps> = ({
  onInspectResult,
  onLoadInExtractor,
}) => {
  const [results, setResults] = useState<Record<string, BenchmarkSampleResult>>({});
  const [isRunning, setIsRunning] = useState(false);
  const [activeSampleId, setActiveSampleId] = useState<string | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const orderedResults = useMemo(
    () =>
      SAMPLE_INVOICES.map((s) => results[s.id]).filter(
        (r): r is BenchmarkSampleResult => Boolean(r)
      ),
    [results]
  );

  const summary = useMemo(
    () => computeBenchmarkSummary(orderedResults),
    [orderedResults]
  );

  const handleStop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsRunning(false);
    setActiveSampleId(null);
  };

  const handleRunEvaluation = async () => {
    setRunError(null);
    setResults({});
    setIsRunning(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      for (const sample of SAMPLE_INVOICES) {
        if (controller.signal.aborted) {
          break;
        }
        setActiveSampleId(sample.id);
        const startedAt = performance.now();

        try {
          const response = await fetch('/api/extract', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rawText: sample.rawText }),
            signal: controller.signal,
          });

          const latencyMs = Math.round(performance.now() - startedAt);
          const payload = (await response.json()) as
            | ExtractionApiResponse
            | { error?: string };

          if (!response.ok || !('extraction' in payload)) {
            const msg =
              'error' in payload && payload.error
                ? payload.error
                : `HTTP ${response.status}`;
            setResults((prev) => ({
              ...prev,
              [sample.id]: {
                sampleId: sample.id,
                title: sample.title,
                layout: sample.layout,
                hasIntentionalMismatch: sample.hasIntentionalMismatch,
                expected: sample.expected,
                actual: null,
                validation: null,
                fieldScores: {
                  vendor: false,
                  invoice_number: false,
                  date: false,
                  line_items: false,
                  tax: false,
                  total: false,
                  mismatch_flagged: false,
                },
                matchedFields: 0,
                totalFields: 7,
                accuracyPct: 0,
                latencyMs,
                error: msg,
              },
            }));

            // Stop early if API key is invalid or quota limit reached
            if (
              response.status === 401 ||
              response.status === 429 ||
              msg.includes('GEMINI_API_KEY')
            ) {
              setRunError(msg);
              break;
            }
          } else {
            const scored = scoreBenchmarkSample(
              sample,
              payload.extraction,
              payload.validation,
              latencyMs
            );
            setResults((prev) => ({
              ...prev,
              [sample.id]: scored,
            }));
          }
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') {
            break;
          }
          const latencyMs = Math.round(performance.now() - startedAt);
          const msg =
            err instanceof Error ? err.message : 'Network error during evaluation.';
          setResults((prev) => ({
            ...prev,
            [sample.id]: {
              sampleId: sample.id,
              title: sample.title,
              layout: sample.layout,
              hasIntentionalMismatch: sample.hasIntentionalMismatch,
              expected: sample.expected,
              actual: null,
              validation: null,
              fieldScores: {
                vendor: false,
                invoice_number: false,
                date: false,
                line_items: false,
                tax: false,
                total: false,
                mismatch_flagged: false,
              },
              matchedFields: 0,
              totalFields: 7,
              accuracyPct: 0,
              latencyMs,
              error: msg,
            },
          }));
        }
      }
    } finally {
      setIsRunning(false);
      setActiveSampleId(null);
      abortRef.current = null;
    }
  };

  const progressPct = Math.round(
    (orderedResults.length / SAMPLE_INVOICES.length) * 100
  );

  return (
    <section aria-labelledby="benchmark-heading" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1
            id="benchmark-heading"
            className="font-display text-2xl font-bold tracking-tight text-slate-900"
          >
            Accuracy Benchmark (15 Samples)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Live Gemini structured extraction across 5 distinct invoice layouts,
            including 4 deliberate arithmetic mismatches verified by the
            deterministic rule layer.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {isRunning ? (
            <button
              type="button"
              onClick={handleStop}
              className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              Stop Run ({orderedResults.length}/{SAMPLE_INVOICES.length})
            </button>
          ) : (
            <button
              type="button"
              onClick={handleRunEvaluation}
              className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <Play className="h-4 w-4" />
              Run 15-Sample Evaluation
            </button>
          )}
        </div>
      </div>

      {/* Live Progress Bar */}
      {(isRunning || orderedResults.length > 0) && (
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-700">
            <span>
              {isRunning
                ? `Running live evaluation (${orderedResults.length} of ${SAMPLE_INVOICES.length} completed)...`
                : `Evaluation complete (${orderedResults.length} of ${SAMPLE_INVOICES.length} samples)`}
            </span>
            <span className="font-mono tabular-nums">{progressPct}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full bg-blue-700 transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {runError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{runError}</span>
        </div>
      )}

      {/* 4-Column Ledger KPI Strip */}
      <div className="grid grid-cols-2 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-4">
          <p className="text-xs font-medium text-slate-500">
            Field-Level Accuracy
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {orderedResults.length > 0 ? `${summary.overallAccuracyPct}%` : '—'}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs font-medium text-slate-500">
            Samples Evaluated
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {orderedResults.length} / {SAMPLE_INVOICES.length}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs font-medium text-slate-500">
            Mismatch Traps Caught
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {orderedResults.length > 0
              ? `${summary.mismatchDetectedCount} / ${summary.mismatchExpectedCount}`
              : '0 / 4'}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs font-medium text-slate-500">Avg Latency</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {summary.avgLatencyMs > 0 ? `${summary.avgLatencyMs} ms` : '—'}
          </p>
        </div>
      </div>

      {/* Breakdown Grids when results exist */}
      {orderedResults.length > 0 && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5">
              <h2 className="text-xs font-semibold text-slate-700">
                Accuracy by Extracted Field
              </h2>
            </div>
            <div className="divide-y divide-slate-200">
              {summary.byField.map((row) => (
                <div
                  key={row.key}
                  className="flex items-center justify-between px-4 py-2.5 text-xs"
                >
                  <span className="font-medium text-slate-800">{row.label}</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {row.accuracyPct}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5">
              <h2 className="text-xs font-semibold text-slate-700">
                Accuracy by Invoice Layout
              </h2>
            </div>
            <div className="divide-y divide-slate-200">
              {summary.byLayout.map((row) => (
                <div
                  key={row.layout}
                  className="flex items-center justify-between px-4 py-2.5 text-xs"
                >
                  <span className="font-medium text-slate-800">
                    {row.layout}{' '}
                    <span className="text-slate-500">({row.count} samples)</span>
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {row.accuracyPct}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Full 15-Sample Ledger Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
          <h2 className="text-xs font-semibold text-slate-700">
            15-Sample Test Suite ({SAMPLE_INVOICES.length} invoices · 5 layouts)
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/60 text-slate-600">
                <th className="px-4 py-2.5 font-semibold">#</th>
                <th className="px-4 py-2.5 font-semibold">Sample Invoice</th>
                <th className="px-4 py-2.5 font-semibold">Layout</th>
                <th className="px-4 py-2.5 font-semibold">Expected Math</th>
                <th className="px-4 py-2.5 text-right font-semibold">
                  Field Accuracy
                </th>
                <th className="px-4 py-2.5 text-right font-semibold">
                  Latency
                </th>
                <th className="px-4 py-2.5 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {SAMPLE_INVOICES.map((sample, index) => {
                const res = results[sample.id];
                const isCurrentlyRunning = activeSampleId === sample.id;

                return (
                  <tr key={sample.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-mono tabular-nums text-slate-500">
                      {String(index + 1).padStart(2, '0')}
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-slate-900">{sample.title}</p>
                      <p className="text-slate-500">{sample.description}</p>
                    </td>
                    <td className="px-4 py-2.5 text-slate-700 whitespace-nowrap">
                      {sample.layout}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      {sample.hasIntentionalMismatch ? (
                        <span className="font-medium text-amber-800">
                          Deliberate mismatch
                        </span>
                      ) : (
                        <span className="text-slate-600">Clean arithmetic</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                      {isCurrentlyRunning ? (
                        <span className="inline-flex items-center gap-1.5 text-blue-700">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Running
                        </span>
                      ) : res?.error ? (
                        <span className="inline-flex items-center gap-1 text-red-700">
                          <X className="h-3.5 w-3.5" />
                          Error
                        </span>
                      ) : res ? (
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            res.accuracyPct === 100
                              ? 'text-emerald-700'
                              : res.accuracyPct >= 75
                                ? 'text-amber-700'
                                : 'text-red-700'
                          }`}
                        >
                          {res.accuracyPct === 100 && (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          {res.accuracyPct}% ({res.matchedFields}/{res.totalFields})
                        </span>
                      ) : (
                        <span className="text-slate-400">Pending</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {res ? `${res.latencyMs} ms` : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      {res?.actual ? (
                        <button
                          type="button"
                          onClick={() =>
                            onInspectResult(
                              {
                                kind: 'text',
                                fileName: sample.title,
                                rawText: sample.rawText,
                              },
                              res.actual!
                            )
                          }
                          className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <Eye className="h-3 w-3" />
                          Inspect
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onLoadInExtractor(sample)}
                          className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Load
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
