'use client';

import React, { useMemo, useState } from 'react';
import { parseBatch, type BatchParseResult } from '@/lib';
import { InfoIcon, WarningTriangleIcon } from './Icons';
import { ResultsCards } from './ResultsCards';
import { ResultsTable } from './ResultsTable';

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
  // Auto-expand the first problem/CIN row so first-time users immediately see the 6-segment inspector
  const firstCinOrIssue =
    batch.results.find((r) => r.segments !== null && r.status !== 'valid') ??
    batch.results.find((r) => r.segments !== null) ??
    batch.results[0];
  return firstCinOrIssue ? new Set([firstCinOrIssue.lineNumber]) : new Set();
}

export function CheckerWorkspace() {
  const [inputText, setInputText] = useState('');
  const [submittedText, setSubmittedText] = useState('');
  const [expandedLines, setExpandedLines] = useState<Set<number>>(() => new Set());

  const batchResult = useMemo(() => {
    if (submittedText.trim().length === 0) return null;
    return parseBatch(submittedText);
  }, [submittedText]);

  const runCheck = (text: string) => {
    setSubmittedText(text);
    if (text.trim().length === 0) {
      setExpandedLines(new Set());
      return;
    }
    const parsed = parseBatch(text);
    setExpandedLines(getInitialExpandedLines(parsed));
  };

  const handleLoadText = (text: string) => {
    setInputText(text);
    runCheck(text);
  };

  const handleClear = () => {
    setInputText('');
    setSubmittedText('');
    setExpandedLines(new Set());
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const pasted = e.clipboardData.getData('text');
    if (!pasted) return;
    const target = e.currentTarget;
    const start = target.selectionStart ?? inputText.length;
    const end = target.selectionEnd ?? inputText.length;
    const nextValue = inputText.slice(0, start) + pasted + inputText.slice(end);
    // Let React update textarea natively or compute nextValue immediately for zero-latency check
    e.preventDefault();
    setInputText(nextValue);
    runCheck(nextValue);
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

  const lineCount = inputText.length === 0 ? 0 : inputText.split(/\r\n|\r|\n/).length;
  const textareaRows = Math.min(10, Math.max(5, lineCount));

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
          onChange={(e) => setInputText(e.target.value)}
          onPaste={handlePaste}
          placeholder="Paste CINs or LLPINs, one per line (e.g. L17110MH1973PLC019786 or AAB-1234)"
          spellCheck={false}
          autoCapitalize="characters"
          autoCorrect="off"
          className="w-full rounded-lg border border-[#D9DEE8] bg-white p-3.5 font-mono text-base leading-6 text-[#14213D] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
        />

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <button
            type="button"
            onClick={() => runCheck(inputText)}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-md bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:ring-offset-2 sm:w-auto"
          >
            Check identifiers
          </button>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <button
              type="button"
              onClick={() => handleLoadText(SAMPLE_MIXED_INPUT)}
              className={`inline-flex min-h-[44px] items-center justify-center rounded-md border border-[#D9DEE8] bg-white px-4 py-2 text-sm font-medium text-[#14213D] transition-colors hover:bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] ${
                inputText.length === 0 ? 'col-span-2 sm:col-span-1' : ''
              }`}
            >
              Try an example
            </button>

            {inputText.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-[#D9DEE8] bg-white px-4 py-2 text-sm font-medium text-[#475569] transition-colors hover:bg-[#F8FAFC] hover:text-[#14213D] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <p className="mt-2.5 text-xs leading-5 text-[#475569]">
          Checks automatically when you paste. Pasted data never leaves your device.
        </p>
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
                  className="inline-flex min-h-[44px] items-center rounded-md border border-[#D9DEE8] bg-white px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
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
                  className="inline-flex min-h-[44px] items-center rounded-md border border-[#D9DEE8] bg-white px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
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

          {/* Summary Bar */}
          <div className="flex flex-col gap-3 rounded-lg border border-[#D9DEE8] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
              <span className="rounded border border-[#D9DEE8] bg-white px-2.5 py-1.5 text-[#14213D]">
                Total: <strong>{batchResult.summary.processedLines.toLocaleString()}</strong>
              </span>
              <span className="rounded border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-1.5 text-[#166534]">
                Valid: <strong>{batchResult.summary.validCount.toLocaleString()}</strong>
              </span>
              <span className="rounded border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1.5 text-[#92400E]">
                Warnings: <strong>{batchResult.summary.warningCount.toLocaleString()}</strong>
              </span>
              <span className="rounded border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1.5 text-[#B42318]">
                Invalid: <strong>{batchResult.summary.invalidCount.toLocaleString()}</strong>
              </span>
              <span className="rounded border border-[#D9DEE8] bg-white px-2.5 py-1.5 text-[#475569]">
                Duplicates: <strong>{batchResult.summary.duplicateCount.toLocaleString()}</strong>
              </span>
            </div>

            <p className="text-xs text-[#475569]">
              Checked in {batchResult.summary.processingTimeMs} ms
            </p>
          </div>

          {allInvalid && (
            <div className="flex items-start gap-2.5 rounded-lg border border-[#D9DEE8] bg-[#F8FAFC] p-4 text-sm text-[#14213D]">
              <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#475569]" />
              <p>
                None of the {batchResult.summary.processedLines}{' '}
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

          <ResultsTable
            rows={batchResult.results}
            expandedLines={expandedLines}
            onToggleExpand={toggleExpand}
          />

          <ResultsCards
            rows={batchResult.results}
            expandedLines={expandedLines}
            onToggleExpand={toggleExpand}
          />
        </section>
      )}
    </div>
  );
}

