'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  parseBatch,
  resultsToClipboardText,
  resultsToCsv,
  type BatchParseResult,
  type ParsedLineResult,
} from '@/lib';
import {
  CheckCircleIcon,
  CopyIcon,
  DownloadIcon,
  DuplicateIcon,
  ErrorCircleIcon,
  InfoIcon,
  UndoIcon,
  UploadIcon,
  WarningTriangleIcon,
} from './Icons';
import { PaginationBar } from './PaginationBar';
import { ResultsCards } from './ResultsCards';
import { ResultsTable } from './ResultsTable';

type ResultFilter = 'all' | 'valid' | 'warning' | 'invalid' | 'duplicates';

interface UndoSnapshot {
  text: string;
  nonBlankCount: number;
}

const PAGE_SIZE = 50;
const MAX_FILE_BYTES = 20 * 1024 * 1024; // 20 MB safety guard for client-side read

const SAMPLE_MIXED_INPUT = [
  'L17110MH1973PLC019786',
  'AAB-1234',
  'L72900MH2020PTC123456',
  'X1711ZXX19O3XYZ01978A',
  'AAB1234',
  'AABCF1234D',
  '  1. "l17110mh1973plc019786",',
].join('\n');

const SAMPLE_CIN = 'L17110MH1973PLC019786';
const SAMPLE_LLPIN = 'AAB-1234';

function getInitialExpandedLines(batch: BatchParseResult): Set<number> {
  const firstCinOrIssue =
    batch.results.find((r) => r.segments !== null && r.status !== 'valid') ??
    batch.results.find((r) => r.segments !== null) ??
    batch.results[0];
  return firstCinOrIssue ? new Set([firstCinOrIssue.lineNumber]) : new Set();
}

function getStatusPriority(row: ParsedLineResult): number {
  if (row.status === 'invalid') return 0;
  if (row.status === 'warning') return 1;
  return 2;
}

function getTextareaRows(text: string): number {
  if (text.length === 0) return 5;
  let lines = 1;
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) === 10) {
      lines++;
      if (lines >= 10) return 10;
    }
  }
  return Math.max(5, lines);
}

export function CheckerWorkspace() {
  const [inputText, setInputText] = useState('');
  const [submittedText, setSubmittedText] = useState('');
  const [expandedLines, setExpandedLines] = useState<Set<number>>(() => new Set());
  const [activeFilter, setActiveFilter] = useState<ResultFilter>('all');
  const [problemsFirst, setProblemsFirst] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [undoSnapshot, setUndoSnapshot] = useState<UndoSnapshot | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const batchResult = useMemo(() => {
    if (submittedText.trim().length === 0) return null;
    return parseBatch(submittedText);
  }, [submittedText]);

  const filteredResults = useMemo(() => {
    if (!batchResult) return [];
    const base = batchResult.results.filter((row) => {
      if (activeFilter === 'all') return true;
      if (activeFilter === 'duplicates') return row.duplicateOfLine !== null;
      return row.status === activeFilter;
    });

    if (!problemsFirst) return base;
    return [...base].sort((a, b) => {
      const diff = getStatusPriority(a) - getStatusPriority(b);
      return diff !== 0 ? diff : a.lineNumber - b.lineNumber;
    });
  }, [batchResult, activeFilter, problemsFirst]);

  const totalPages = Math.max(1, Math.ceil(filteredResults.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedResults = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredResults.slice(start, start + PAGE_SIZE);
  }, [filteredResults, safePage]);

  const runCheck = (text: string) => {
    setSubmittedText(text);
    setActiveFilter('all');
    setCurrentPage(1);
    setUndoSnapshot(null);

    if (text.trim().length === 0) {
      setExpandedLines(new Set());
      return;
    }
    const parsed = parseBatch(text);
    setExpandedLines(getInitialExpandedLines(parsed));
  };

  const handleLoadText = (text: string) => {
    setUploadNotice(null);
    setInputText(text);
    runCheck(text);
  };

  const handleClear = () => {
    const nonBlankCount = inputText
      .split(/\r\n|\r|\n/)
      .filter((l) => l.trim().length > 0).length;
    setUndoSnapshot({ text: inputText, nonBlankCount });
    setInputText('');
    setSubmittedText('');
    setExpandedLines(new Set());
    setActiveFilter('all');
    setCurrentPage(1);
    setUploadNotice(null);
  };

  const handleUndoClear = () => {
    if (!undoSnapshot) return;
    const restored = undoSnapshot.text;
    setInputText(restored);
    runCheck(restored);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const pasted = e.clipboardData.getData('text');
    if (!pasted) return;
    const target = e.currentTarget;
    const start = target.selectionStart ?? inputText.length;
    const end = target.selectionEnd ?? inputText.length;
    const nextValue = inputText.slice(0, start) + pasted + inputText.slice(end);
    e.preventDefault();
    setUploadNotice(null);
    setInputText(nextValue);
    runCheck(nextValue);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > MAX_FILE_BYTES) {
      setUploadNotice('File exceeds 20 MB. Please split it into smaller batches.');
      return;
    }

    try {
      const content = await file.text();
      if (content.trim().length === 0) {
        setUploadNotice(`"${file.name}" is empty.`);
        return;
      }
      setInputText(content);
      runCheck(content);
      const nonBlank = content.split(/\r\n|\r|\n/).filter((l) => l.trim().length > 0).length;
      setUploadNotice(`Loaded ${file.name} (${nonBlank.toLocaleString()} non-blank lines).`);
    } catch {
      setUploadNotice(`Could not read "${file.name}". Please upload a plain .txt or .csv file.`);
    }
  };

  const handleCopyResults = async () => {
    if (filteredResults.length === 0) return;
    try {
      const text = resultsToClipboardText(filteredResults);
      await navigator.clipboard.writeText(text);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('error');
    }

    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopyStatus('idle'), 2500);
  };

  const handleDownloadCsv = () => {
    if (filteredResults.length === 0) return;
    const csv = resultsToCsv(filteredResults);
    // Prefix UTF-8 BOM so Excel opens Unicode hyphens/dashes cleanly
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cin-llpin-results.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleFilterChange = (filter: ResultFilter) => {
    setActiveFilter(filter);
    setCurrentPage(1);
  };

  const handleProblemsFirstChange = (checked: boolean) => {
    setProblemsFirst(checked);
    setCurrentPage(1);
  };

  const toggleExpand = (lineNumber: number) => {
    setExpandedLines((prev) => {
      const next = new Set(prev);
      if (next.has(lineNumber)) next.delete(lineNumber);
      else next.add(lineNumber);
      return next;
    });
  };

  const hasResults = batchResult !== null && batchResult.summary.processedLines > 0;
  const allInvalid =
    hasResults &&
    batchResult.summary.validCount === 0 &&
    batchResult.summary.warningCount === 0;

  const textareaRows = getTextareaRows(inputText);

  return (
    <div className="space-y-8">
      {/* Input Section */}
      <section aria-label="Identifier input">
        <label
          htmlFor="identifiers-input"
          className="mb-2 block text-sm font-semibold text-[#14213D]"
        >
          Identifiers (one per line)
        </label>

        <textarea
          id="identifiers-input"
          rows={textareaRows}
          value={inputText}
          onChange={(e) => {
            setInputText(e.target.value);
            if (undoSnapshot) setUndoSnapshot(null);
          }}
          onPaste={handlePaste}
          placeholder="Paste CINs or LLPINs, one per line (e.g. L17110MH1973PLC019786 or AAB-1234)"
          spellCheck={false}
          autoCapitalize="characters"
          autoCorrect="off"
          className="w-full rounded-lg border border-[#D9DEE8] bg-white p-3.5 font-mono text-base leading-6 text-[#14213D] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
        />

        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.csv,text/plain,text/csv"
          onChange={handleFileChange}
          className="sr-only"
          aria-label="Upload .txt or .csv file"
        />

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <button
            type="button"
            onClick={() => runCheck(inputText)}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-md bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 sm:w-auto"
          >
            Check identifiers
          </button>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <button
              type="button"
              onClick={() => handleLoadText(SAMPLE_MIXED_INPUT)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-[#D9DEE8] bg-white px-4 py-2 text-sm font-medium text-[#14213D] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              Try an example
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-[#D9DEE8] bg-white px-4 py-2 text-sm font-medium text-[#14213D] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <UploadIcon className="h-4 w-4 shrink-0 text-[#475569]" />
              <span>Upload .txt / .csv</span>
            </button>

            {inputText.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="col-span-2 inline-flex min-h-[44px] items-center justify-center rounded-md border border-[#D9DEE8] bg-white px-4 py-2 text-sm font-medium text-[#475569] transition-colors hover:bg-[#F8FAFC] hover:text-[#14213D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] sm:col-span-1"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <p className="mt-2.5 text-xs leading-5 text-[#475569]">
          Checks automatically when you paste. Pasted data never leaves your device.
        </p>

        {uploadNotice && (
          <p
            role="status"
            className="mt-2 text-xs font-medium text-[#14213D]"
          >
            {uploadNotice}
          </p>
        )}

        {undoSnapshot && (
          <div
            role="status"
            className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#D9DEE8] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#14213D]"
          >
            <span>
              Cleared{' '}
              {undoSnapshot.nonBlankCount > 0
                ? `${undoSnapshot.nonBlankCount.toLocaleString()} ${
                    undoSnapshot.nonBlankCount === 1 ? 'line' : 'lines'
                  }`
                : 'input'}
              .
            </span>
            <button
              type="button"
              onClick={handleUndoClear}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#D9DEE8] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <UndoIcon className="h-3.5 w-3.5" />
              <span>Undo</span>
            </button>
          </div>
        )}
      </section>

      {/* Empty State */}
      {!hasResults && (
        <section
          aria-label="What you can paste"
          className="rounded-lg border border-[#D9DEE8] bg-[#F8FAFC] p-5"
        >
          <h2 className="text-sm font-semibold text-[#14213D]">What you can paste</h2>
          <p className="mt-1 text-xs leading-5 text-[#475569]">
            Paste a single identifier or a column copied from Excel, PDFs, or email. Quotes,
            trailing commas, list numbers, and invisible characters are cleaned automatically.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-md border border-[#D9DEE8] bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                  CIN · 21 characters
                </span>
                <button
                  type="button"
                  onClick={() => handleLoadText(SAMPLE_CIN)}
                  className="inline-flex min-h-[44px] items-center rounded-md border border-[#D9DEE8] bg-white px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  Load CIN example
                </button>
              </div>
              <p className="mt-2 font-mono text-sm font-semibold text-[#14213D]">
                {SAMPLE_CIN}
              </p>
              <p className="mt-1 text-xs leading-5 text-[#475569]">
                Decodes listing status, 5-digit NIC industry code, state or RoC, year of
                incorporation, company type, and registration number.
              </p>
            </div>

            <div className="rounded-md border border-[#D9DEE8] bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                  LLPIN · 8 characters
                </span>
                <button
                  type="button"
                  onClick={() => handleLoadText(SAMPLE_LLPIN)}
                  className="inline-flex min-h-[44px] items-center rounded-md border border-[#D9DEE8] bg-white px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  Load LLPIN example
                </button>
              </div>
              <p className="mt-2 font-mono text-sm font-semibold text-[#14213D]">
                {SAMPLE_LLPIN}
              </p>
              <p className="mt-1 text-xs leading-5 text-[#475569]">
                Three letters, hyphen, four digits. State, incorporation year, and listing
                status are not encoded in an LLPIN.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Results Section */}
      {hasResults && batchResult && (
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
                {batchResult.summary.skippedOverLimit.toLocaleString()} lines were not
                checked.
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
                  onClick={() => handleFilterChange('all')}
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
                  onClick={() => handleFilterChange('valid')}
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
                  onClick={() => handleFilterChange('warning')}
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
                  onClick={() => handleFilterChange('invalid')}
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
                  onClick={() => handleFilterChange('duplicates')}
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
                  onChange={(e) => handleProblemsFirstChange(e.target.checked)}
                  className="h-4 w-4 rounded border-[#94A3B8] text-[#1D4ED8] focus:ring-[#1D4ED8]"
                />
                <span>Show problems first</span>
              </label>

              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                <button
                  type="button"
                  onClick={handleCopyResults}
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
                  onClick={handleDownloadCsv}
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
                {batchResult.summary.processedLines === 1 ? 'line' : 'lines'} matched a valid
                CIN (21 characters) or LLPIN (AAA-1234). Review the specific hints below.
              </p>
            </div>
          )}

          {/* Format-only disclaimer right near results */}
          <p className="flex items-start gap-2 text-xs leading-5 text-[#475569]">
            <InfoIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#475569]" />
            <span>
              Valid means the format matches MCA rules. It does not verify that the company or
              LLP exists in the MCA registry.
            </span>
          </p>

          {filteredResults.length === 0 ? (
            <div className="rounded-lg border border-[#D9DEE8] bg-white p-6 text-center">
              <p className="text-sm font-medium text-[#14213D]">
                No lines match the selected filter.
              </p>
              <button
                type="button"
                onClick={() => handleFilterChange('all')}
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
                onToggleExpand={toggleExpand}
              />

              <ResultsCards
                rows={pagedResults}
                expandedLines={expandedLines}
                onToggleExpand={toggleExpand}
              />

              <PaginationBar
                currentPage={safePage}
                totalPages={totalPages}
                totalItems={filteredResults.length}
                pageSize={PAGE_SIZE}
                onPageChange={setCurrentPage}
              />
            </>
          )}
        </section>
      )}
    </div>
  );
}
