'use client';

import React, { useState } from 'react';
import type { ParsedLineResult } from '@/lib';
import { ChevronDownIcon } from './Icons';
import { ResultDetailPanel } from './ResultDetailPanel';
import { StatusBadge } from './StatusBadge';

interface ResultsCardsProps {
  rows: ParsedLineResult[];
  expandedLines: Set<number>;
  onToggleExpand: (lineNumber: number) => void;
}

const MOBILE_TRUNCATE_LIMIT = 36;

export function ResultsCards({
  rows,
  expandedLines,
  onToggleExpand,
}: ResultsCardsProps) {
  const [fullTextLines, setFullTextLines] = useState<Set<number>>(() => new Set());

  const toggleFullText = (lineNumber: number) => {
    setFullTextLines((prev) => {
      const next = new Set(prev);
      if (next.has(lineNumber)) next.delete(lineNumber);
      else next.add(lineNumber);
      return next;
    });
  };

  return (
    <div className="space-y-3 md:hidden">
      {rows.map((row) => {
        const isExpanded = expandedLines.has(row.lineNumber);
        const isLong = row.normalized.length > MOBILE_TRUNCATE_LIMIT;
        const showAll = fullTextLines.has(row.lineNumber);
        const shownId =
          isLong && !showAll
            ? `${row.normalized.slice(0, MOBILE_TRUNCATE_LIMIT)}…`
            : row.normalized;

        const quickSummary =
          row.status === 'valid' && row.decoded
            ? row.kind === 'LLPIN'
              ? 'Limited Liability Partnership (no state, year, or listing encoded)'
              : `${row.decoded.stateOrRoc} · ${row.decoded.yearOfIncorporation} · ${row.decoded.companyType}`
            : row.status === 'warning' && row.warnings[0]
              ? row.warnings[0].message
              : row.faults[0]?.message ?? 'Invalid identifier';

        return (
          <article
            key={row.lineNumber}
            className="min-w-0 rounded-lg border border-[#D9DEE8] bg-white p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#475569]">
                <span className="font-mono">Line {row.lineNumber}</span>
                <span aria-hidden="true">·</span>
                <span>{row.kind === 'UNKNOWN' ? 'Unknown' : row.kind}</span>
              </div>
              <StatusBadge
                status={row.status}
                duplicateOfLine={row.duplicateOfLine}
              />
            </div>

            <div className="mt-2 min-w-0">
              <p className="font-mono text-[15px] font-semibold leading-6 break-all text-[#14213D]">
                {shownId || '—'}
              </p>
              {isLong && (
                <button
                  type="button"
                  onClick={() => toggleFullText(row.lineNumber)}
                  className="mt-1 inline-flex min-h-[44px] items-center text-xs font-medium text-[#1D4ED8] underline underline-offset-2"
                >
                  {showAll
                    ? 'Show less'
                    : `Show full input (${row.normalized.length} chars)`}
                </button>
              )}
            </div>

            {!isExpanded && (
              <p className="mt-1.5 line-clamp-2 text-sm leading-5 text-[#475569]">
                {quickSummary}
              </p>
            )}

            <button
              type="button"
              onClick={() => onToggleExpand(row.lineNumber)}
              aria-expanded={isExpanded}
              className="mt-3 flex min-h-[44px] w-full items-center justify-between rounded-md border border-[#D9DEE8] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#14213D] hover:bg-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <span>
                {isExpanded
                  ? 'Hide breakdown'
                  : row.segments
                    ? 'Inspect 6 segments & details'
                    : 'View details'}
              </span>
              <ChevronDownIcon
                className={`h-4 w-4 text-[#475569] transition-transform ${
                  isExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isExpanded && (
              <div className="mt-3 border-t border-[#D9DEE8] pt-3">
                <ResultDetailPanel row={row} />
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

