import React from 'react';

export type ActiveTab = 'extractor' | 'review' | 'benchmark';

interface TopNavProps {
  activeTab: ActiveTab;
  hasReviewData: boolean;
  onSelectTab: (tab: ActiveTab) => void;
  onNewInvoice: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  hasReviewData,
  onSelectTab,
  onNewInvoice,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-3.5">
        <button
          type="button"
          onClick={() => onSelectTab('extractor')}
          className="font-display text-left text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          Invoice Data Extractor
        </button>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-6 overflow-x-auto"
        >
          <button
            type="button"
            onClick={() => onSelectTab('extractor')}
            className={`border-b-2 py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              activeTab === 'extractor'
                ? 'border-blue-700 text-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Extractor
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('review')}
            disabled={!hasReviewData}
            className={`border-b-2 py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              activeTab === 'review'
                ? 'border-blue-700 text-slate-900'
                : hasReviewData
                  ? 'border-transparent text-slate-600 hover:text-slate-900'
                  : 'border-transparent text-slate-400 cursor-not-allowed'
            }`}
          >
            Review
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('benchmark')}
            className={`border-b-2 py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              activeTab === 'benchmark'
                ? 'border-blue-700 text-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Accuracy Benchmark (15 Samples)
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNewInvoice}
            className="rounded-md bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            New Invoice
          </button>
        </div>
      </div>
    </header>
  );
};
