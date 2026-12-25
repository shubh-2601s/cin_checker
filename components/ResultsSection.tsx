'use client';

import React from 'react';
import type { BatchParseResult, ParsedLineResult } from '@/lib';
import {
  CheckCircleIcon,
  CopyIcon,
  DownloadIcon,
  DuplicateIcon,
  ErrorCircleIcon,
  InfoIcon,
  WarningTriangleIcon,
} from './Icons';
import { PaginationBar } from './PaginationBar';
import { ResultsCards } from './ResultsCards';
import { ResultsTable } from './ResultsTable';

export type ResultFilter = 'all' | 'valid' | 'warning' | 'invalid' | 'duplicates';

interface ResultsSectionProps {
  batchResult: BatchParseResult;
  filteredResults: ParsedLineResult[];
  pagedResults: ParsedLineResult[];
  activeFilter: ResultFilter;
  problemsFirst: boolean;
  expandedLines: Set<number>;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  copyStatus: 'idle' | 'copied' | 'error';
  onFilterChange: (filter: ResultFilter) => void;
  onProblemsFirstChange: (checked: boolean) => void;
  onToggleExpand: (lineNumber: number) => void;
  onPageChange: (page: number) => void;
  onCopyResults: () => void;
  onDownloadCsv: () => void;
}

export function ResultsSection({
  batchResult,
  filteredResults,
  pagedResults,
  activeFilter,
  problemsFirst,
  expandedLines,
  currentPage,
  totalPages,
  pageSize,
  copyStatus,
  onFilterChange,
  onProblemsFirstChange,
  onToggleExpand,
  onPageChange,
  onCopyResults,
  onDownloadCsv,
}: ResultsSectionProps) {
  const allInvalid =
    batchResult.summary.validCount === 0 && batchResult.summary.warningCount === 0;

  return (
    <section aria-label="Validation results" className="space-y-4">
      {batchResult.summary.limitApplied && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-4 text-sm text-[#92400E]"
        >
          <WarningTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong>Line limit reached:</strong> Checked the first 10,000 of{' '}
            {batchResult.summary.nonBlankLines.toLocaleString()} non-blank lines.{' '}
            {batchResult.summary.skippedOverLimit.toLocaleString()} lines were not checked.
          </p>
        </div>
      )}

      {/* Summary Filter Pills & Controls */}
      <div className="space-y-3 rounded-lg border border-[#D9DEE8] bg-[#F8FAFC] p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            className="flex flex-wrap items-center gap-2 text-xs font-medium"
            role="group"
            aria-label="Filter results by status"
          >
            <button
              type="button"
              onClick={() => onFilterChange('all')}
              aria-pressed={activeFilter === 'all'}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-3 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                activeFilter === 'all'
                  ? 'border-[#1D4ED8] bg-white text-[#14213D] ring-2 ring-[#1D4ED8]/25'
                  : 'border-[#D9DEE8] bg-white text-[#14213D] hover:bg-[#F1F5F9]'
              }`}
            >
              <span>All</span>
              <strong>{batchResult.summary.processedLines.toLocaleString()}</strong>
            </button>

            <button
              type="button"
              onClick={() => onFilterChange('valid')}
              aria-pressed={activeFilter === 'valid'}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-3 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                activeFilter === 'valid'
                  ? 'border-[#166534] bg-[#F0FDF4] text-[#166534] ring-2 ring-[#166534]/25'
                  : 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534] hover:bg-[#DCFCE7]'
              }`}
            >
              <CheckCircleIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Valid</span>
              <strong>{batchResult.summary.validCount.toLocaleString()}</strong>
            </button>

            <button
              type="button"
              onClick={() => onFilterChange('warning')}
              aria-pressed={activeFilter === 'warning'}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-3 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                activeFilter === 'warning'
                  ? 'border-[#92400E] bg-[#FFFBEB] text-[#92400E] ring-2 ring-[#92400E]/25'
                  : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E] hover:bg-[#FEF3C7]'
              }`}
            >
              <WarningTriangleIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Warnings</span>
              <strong>{batchResult.summary.warningCount.toLocaleString()}</strong>
            </button>

            <button
              type="button"
              onClick={() => onFilterChange('invalid')}
              aria-pressed={activeFilter === 'invalid'}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-3 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                activeFilter === 'invalid'
                  ? 'border-[#B42318] bg-[#FEF2F2] text-[#B42318] ring-2 ring-[#B42318]/25'
                  : 'border-[#FECACA] bg-[#FEF2F2] text-[#B42318] hover:bg-[#FEE2E2]'
              }`}
            >
              <ErrorCircleIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Invalid</span>
              <strong>{batchResult.summary.invalidCount.toLocaleString()}</strong>
            </button>

            <button
              type="button"
              onClick={() => onFilterChange('duplicates')}
              aria-pressed={activeFilter === 'duplicates'}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-md border px-3 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                activeFilter === 'duplicates'
                  ? 'border-[#1D4ED8] bg-white text-[#14213D] ring-2 ring-[#1D4ED8]/25'
                  : 'border-[#D9DEE8] bg-white text-[#475569] hover:bg-[#F1F5F9]'
              }`}
            >
              <DuplicateIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Duplicates</span>
              <strong>{batchResult.summary.duplicateCount.toLocaleString()}</strong>
            </button>
          </div>

          <p className="text-xs text-[#475569]" aria-live="polite">
            Checked {batchResult.summary.processedLines.toLocaleString()} lines in{' '}
            {batchResult.summary.processingTimeMs} ms
          </p>
        </div>

        {/* Secondary Toolbar: Show problems first + Copy + Download CSV */}
        <div className="flex flex-col gap-3 border-t border-[#D9DEE8] pt-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm font-medium text-[#14213D]">
            <input
              type="checkbox"
              checked={problemsFirst}
              onChange={(e) => onProblemsFirstChange(e.target.checked)}
              className="h-4 w-4 rounded border-[#94A3B8] text-[#1D4ED8] focus:ring-[#1D4ED8]"
            />
            <span>Show problems first</span>
          </label>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <button
              type="button"
              onClick={onCopyResults}
              disabled={filteredResults.length === 0}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-[#D9DEE8] bg-white px-3.5 py-2 text-xs font-semibold text-[#14213D] transition-colors hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <CopyIcon className="h-4 w-4 shrink-0 text-[#475569]" />
              <span>
                {copyStatus === 'copied'
                  ? 'Copied'
                  : copyStatus === 'error'
                    ? 'Copy failed'
                    : 'Copy results'}
              </span>
            </button>

            <button
              type="button"
              onClick={onDownloadCsv}
              disabled={filteredResults.length === 0}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-[#D9DEE8] bg-white px-3.5 py-2 text-xs font-semibold text-[#14213D] transition-colors hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <DownloadIcon className="h-4 w-4 shrink-0 text-[#475569]" />
              <span>Download CSV</span>
            </button>
          </div>
        </div>
      </div>

      {allInvalid && (
        <div className="flex items-start gap-2.5 rounded-lg border border-[#D9DEE8] bg-[#F8FAFC] p-4 text-sm text-[#14213D]">
          <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#475569]" />
          <p>
            None of the {batchResult.summary.processedLines.toLocaleString()}{' '}
            {batchResult.summary.processedLines === 1 ? 'line' : 'lines'} matched a valid CIN
            (21 characters) or LLPIN (AAA-1234). Review the specific hints below.
          </p>
        </div>
      )}

      {/* Format-only disclaimer right near results */}
      <p className="flex items-start gap-2 text-xs leading-5 text-[#475569]">
        <InfoIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#475569]" />
        <span>
          Valid means the format matches MCA rules. It does not verify that the company or LLP
          exists in the MCA registry.
        </span>
      </p>

      {filteredResults.length === 0 ? (
        <div className="rounded-lg border border-[#D9DEE8] bg-white p-6 text-center">
          <p className="text-sm font-medium text-[#14213D]">
            No lines match the selected filter.
          </p>
          <button
            type="button"
            onClick={() => onFilterChange('all')}
            className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-md border border-[#D9DEE8] bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#1D4ED8] hover:bg-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            Show all {batchResult.summary.processedLines.toLocaleString()} results
          </button>
        </div>
      ) : (
        <>
          <ResultsTable
            rows={pagedResults}
            expandedLines={expandedLines}
            onToggleExpand={onToggleExpand}
          />

          <ResultsCards
            rows={pagedResults}
            expandedLines={expandedLines}
            onToggleExpand={onToggleExpand}
          />

          <PaginationBar
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredResults.length}
            pageSize={pageSize}
            onPageChange={onPageChange}
          />
        </>
      )}
    </section>
  );
}

