import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  FileText,
  Image as ImageIcon,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import { QUICK_SAMPLES } from '../shared/sampleInvoices.ts';

export interface SelectedUploadFile {
  fileName: string;
  mimeType: 'application/pdf' | 'image/png' | 'image/jpeg';
  sizeBytes: number;
  base64Data: string;
  previewDataUrl: string;
}

interface InputScreenProps {
  rawText: string;
  selectedSampleId: string;
  selectedFile: SelectedUploadFile | null;
  isExtracting: boolean;
  errorMessage: string | null;
  onChangeRawText: (text: string) => void;
  onSelectSample: (sampleId: string) => void;
  onSelectFile: (file: SelectedUploadFile | null) => void;
  onExtract: () => void;
}

const ACCEPTED_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
]);

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const InputScreen: React.FC<InputScreenProps> = ({
  rawText,
  selectedSampleId,
  selectedFile,
  isExtracting,
  errorMessage,
  onChangeRawText,
  onSelectSample,
  onSelectFile,
  onExtract,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localFileError, setLocalFileError] = useState<string | null>(null);

  const processFile = (file: File) => {
    setLocalFileError(null);
    const mimeLower = file.type.toLowerCase();
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';

    let resolvedMime: 'application/pdf' | 'image/png' | 'image/jpeg' | null = null;
    if (mimeLower === 'application/pdf' || ext === 'pdf') {
      resolvedMime = 'application/pdf';
    } else if (mimeLower === 'image/png' || ext === 'png') {
      resolvedMime = 'image/png';
    } else if (
      mimeLower === 'image/jpeg' ||
      mimeLower === 'image/jpg' ||
      ext === 'jpg' ||
      ext === 'jpeg'
    ) {
      resolvedMime = 'image/jpeg';
    }

    if (!resolvedMime && !ACCEPTED_TYPES.has(mimeLower)) {
      setLocalFileError(
        `Unsupported file "${file.name}". Please upload a PDF, PNG, or JPG invoice.`
      );
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setLocalFileError('File exceeds the 10 MB upload limit.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
      if (!base64 || !resolvedMime) {
        setLocalFileError('Could not read file contents.');
        return;
      }
      onSelectFile({
        fileName: file.name,
        mimeType: resolvedMime,
        sizeBytes: file.size,
        base64Data: base64,
        previewDataUrl: dataUrl,
      });
    };
    reader.onerror = () => {
      setLocalFileError('Failed to read the selected file.');
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      processFile(dropped);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
    e.target.value = '';
  };

  const canExtract =
    !isExtracting && (Boolean(selectedFile) || rawText.trim().length > 0);
  const combinedError = localFileError ?? errorMessage;

  return (
    <section aria-labelledby="extractor-heading" className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1
          id="extractor-heading"
          className="font-display text-2xl font-bold tracking-tight text-slate-900"
        >
          Invoice Data Extractor
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Upload a PDF or image invoice, or paste raw text to extract structured
          line items and run deterministic arithmetic checks.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-stretch">
        {/* Left Column: File Dropzone */}
        <div className="flex flex-col rounded-lg border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <label className="text-sm font-semibold text-slate-900">
              Upload a file
            </label>
            <span className="text-xs text-slate-500">PDF · PNG · JPG (max 10 MB)</span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
            onChange={handleFileInputChange}
            className="sr-only"
            aria-label="Choose invoice file"
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setIsDragging(false);
            }}
            onDrop={handleDrop}
            className={`flex flex-1 flex-col items-center justify-center rounded-md border-2 border-dashed px-6 py-10 text-center transition-colors ${
              isDragging
                ? 'border-blue-600 bg-blue-50/50'
                : selectedFile
                  ? 'border-slate-300 bg-slate-50'
                  : 'border-slate-300 bg-slate-50/60 hover:border-slate-400'
            }`}
          >
            {selectedFile ? (
              <div className="flex w-full max-w-sm flex-col items-center space-y-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-md border border-slate-200 bg-white text-blue-700">
                  {selectedFile.mimeType === 'application/pdf' ? (
                    <FileText className="h-5 w-5" />
                  ) : (
                    <ImageIcon className="h-5 w-5" />
                  )}
                </div>
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-slate-900 break-all">
                    {selectedFile.fileName}
                  </p>
                  <p className="font-mono text-xs text-slate-500">
                    {selectedFile.mimeType === 'application/pdf'
                      ? 'PDF Document'
                      : selectedFile.mimeType === 'image/png'
                        ? 'PNG Image'
                        : 'JPEG Image'}{' '}
                    · {formatFileSize(selectedFile.sizeBytes)}
                  </p>
                </div>
                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
                  >
                    Replace file
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectFile(null)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
                  >
                    <X className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center space-y-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600">
                  <Upload className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-900">
                    Drop an invoice here
                  </p>
                  <p className="text-xs text-slate-500">PDF, PNG, or JPG</p>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  Choose file
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Paste Raw Invoice Text + Quick Load Sample */}
        <div className="flex flex-col rounded-lg border border-slate-200 bg-white p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <label
              htmlFor="raw-invoice-textarea"
              className="text-sm font-semibold text-slate-900"
            >
              Or paste invoice text
            </label>

            <div className="flex items-center gap-2">
              <label
                htmlFor="sample-invoice-select"
                className="text-xs font-medium text-slate-600 whitespace-nowrap"
              >
                Load Sample Invoice:
              </label>
              <select
                id="sample-invoice-select"
                value={selectedSampleId}
                onChange={(e) => onSelectSample(e.target.value)}
                className="max-w-[230px] rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <option value="">Select a sample...</option>
                {QUICK_SAMPLES.map((sample) => (
                  <option key={sample.id} value={sample.id}>
                    {sample.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <textarea
            id="raw-invoice-textarea"
            value={rawText}
            onChange={(e) => onChangeRawText(e.target.value)}
            rows={11}
            placeholder={`ACME Supplies\nInvoice INV-2041\nDate 2026-11-18\n\nWidgets x 4    40.00\nCables x 2     15.00\nTax             5.50\nTotal          62.00`}
            className="w-full flex-1 resize-y rounded-md border border-slate-300 bg-slate-50/40 p-3.5 font-mono text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
          />

          {selectedFile && rawText.trim().length > 0 && (
            <p className="mt-2 text-xs text-amber-700">
              Uploaded file ({selectedFile.fileName}) takes priority over pasted
              text. Remove the file to extract pasted text instead.
            </p>
          )}
        </div>
      </div>

      {combinedError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{combinedError}</span>
        </div>
      )}

      {/* Primary Action + Pipeline Note */}
      <div className="flex flex-col items-start gap-2.5 pt-1">
        <button
          type="button"
          onClick={onExtract}
          disabled={!canExtract}
          className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          {isExtracting && <Loader2 className="h-4 w-4 animate-spin" />}
          {isExtracting ? 'Extracting data...' : 'Extract data'}
        </button>
        <p className="text-xs text-slate-500">
          The file is parsed locally/server-side first, then sent to Gemini with a
          strict JSON schema.
        </p>
      </div>
    </section>
  );
};
