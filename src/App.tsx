import React, { useState } from 'react';
import { TopNav, type ActiveTab } from './components/TopNav.tsx';
import { InputScreen, type SelectedUploadFile } from './components/InputScreen.tsx';
import { ReviewScreen } from './components/ReviewScreen.tsx';
import { BenchmarkScreen } from './components/BenchmarkScreen.tsx';
import { QUICK_SAMPLES } from './shared/sampleInvoices.ts';
import type {
  ExtractionApiResponse,
  InvoiceExtraction,
  OriginalDocumentSource,
  SampleInvoice,
} from './shared/invoiceTypes.ts';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('extractor');
  const [rawText, setRawText] = useState<string>('');
  const [selectedSampleId, setSelectedSampleId] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<SelectedUploadFile | null>(null);
  const [isExtracting, setIsExtracting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [reviewSource, setReviewSource] =
    useState<OriginalDocumentSource | null>(null);
  const [reviewExtraction, setReviewExtraction] =
    useState<InvoiceExtraction | null>(null);

  const handleSelectSample = (sampleId: string) => {
    setSelectedSampleId(sampleId);
    setErrorMessage(null);
    if (!sampleId) {
      return;
    }
    const found = QUICK_SAMPLES.find((s) => s.id === sampleId);
    if (found) {
      setSelectedFile(null);
      setRawText(found.rawText);
    }
  };

  const handleChangeRawText = (text: string) => {
    setRawText(text);
    setErrorMessage(null);
    if (selectedSampleId) {
      const currentSample = QUICK_SAMPLES.find((s) => s.id === selectedSampleId);
      if (currentSample && currentSample.rawText !== text) {
        setSelectedSampleId('');
      }
    }
  };

  const handleSelectFile = (file: SelectedUploadFile | null) => {
    setSelectedFile(file);
    setErrorMessage(null);
  };

  const handleExtract = async () => {
    setErrorMessage(null);

    if (!selectedFile && rawText.trim().length === 0) {
      setErrorMessage(
        'Please upload an invoice file (PDF, PNG, JPG) or paste invoice text.'
      );
      return;
    }

    setIsExtracting(true);
    try {
      const bodyPayload = selectedFile
        ? {
            file: {
              fileName: selectedFile.fileName,
              mimeType: selectedFile.mimeType,
              base64Data: selectedFile.base64Data,
            },
          }
        : {
            rawText: rawText.trim(),
          };

      const response = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });

      const data = (await response.json()) as
        | ExtractionApiResponse
        | { error?: string };

      if (!response.ok || !('extraction' in data)) {
        const err =
          'error' in data && data.error
            ? data.error
            : `Extraction failed with status ${response.status}.`;
        setErrorMessage(err);
        return;
      }

      const nextSource: OriginalDocumentSource = selectedFile
        ? {
            kind: selectedFile.mimeType === 'application/pdf' ? 'pdf' : 'image',
            fileName: selectedFile.fileName,
            mimeType: selectedFile.mimeType,
            previewDataUrl: selectedFile.previewDataUrl,
            extractedPdfText: data.parsedText,
          }
        : {
            kind: 'text',
            rawText: rawText.trim(),
          };

      setReviewSource(nextSource);
      setReviewExtraction(data.extraction);
      setActiveTab('review');
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Failed to reach extraction server. Please try again.'
      );
    } finally {
      setIsExtracting(false);
    }
  };

  const handleNewInvoice = () => {
    setRawText('');
    setSelectedSampleId('');
    setSelectedFile(null);
    setErrorMessage(null);
    setActiveTab('extractor');
  };

  const handleInspectBenchmark = (
    source: OriginalDocumentSource,
    extraction: InvoiceExtraction
  ) => {
    setReviewSource(source);
    setReviewExtraction(extraction);
    setActiveTab('review');
  };

  const handleLoadSampleFromBenchmark = (sample: SampleInvoice) => {
    setSelectedFile(null);
    setRawText(sample.rawText);
    setSelectedSampleId(sample.isQuickSample ? sample.id : '');
    setErrorMessage(null);
    setActiveTab('extractor');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <TopNav
        activeTab={activeTab}
        hasReviewData={Boolean(reviewSource && reviewExtraction)}
        onSelectTab={setActiveTab}
        onNewInvoice={handleNewInvoice}
      />

      <main className="mx-auto max-w-6xl px-6 py-8">
        {activeTab === 'extractor' && (
          <InputScreen
            rawText={rawText}
            selectedSampleId={selectedSampleId}
            selectedFile={selectedFile}
            isExtracting={isExtracting}
            errorMessage={errorMessage}
            onChangeRawText={handleChangeRawText}
            onSelectSample={handleSelectSample}
            onSelectFile={handleSelectFile}
            onExtract={handleExtract}
          />
        )}

        {activeTab === 'review' && reviewSource && reviewExtraction && (
          <ReviewScreen
            source={reviewSource}
            extraction={reviewExtraction}
            onChangeExtraction={setReviewExtraction}
            onBackToExtractor={() => setActiveTab('extractor')}
          />
        )}

        {activeTab === 'benchmark' && (
          <BenchmarkScreen
            onInspectResult={handleInspectBenchmark}
            onLoadInExtractor={handleLoadSampleFromBenchmark}
          />
        )}
      </main>
    </div>
  );
}
