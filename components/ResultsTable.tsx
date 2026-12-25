'use client';

import React, { useState } from 'react';
import type { ParsedLineResult } from '@/lib';
import { ChevronDownIcon } from './Icons';
import { ResultDetailPanel } from './ResultDetailPanel';
import { StatusBadge } from './StatusBadge';

interface ResultsTableProps {
  rows: ParsedLineResult[];
  expandedLines: Set<number>;
  onToggleExpand: (lineNumber: number) => void;
}

const DISPLAY_TRUNCATE_LIMIT = 36;

function getRowSummaryText(row: ParsedLineResult): string {
  if (row.status === 'valid' && row.decoded) {
    if (row.kind === 'LLPIN') {
      return 'Limited Liability Partnership (no state, year, or listing encoded)';
    }
    return `${row.decoded.stateOrRoc} · ${row.decoded.yearOfIncorporation} · ${row.decoded.companyType}`;
  }
  if (row.status === 'warning' && row.warnings[0]) {
    return row.warnings[0].message;
  }
  if (row.faults.length === 1 && row.faults[0]) {
    return row.faults[0].message;
  }
  if (row.faults.length > 1) {
    return `${row.faults.length} faults found — expand to inspect every segment`;
  }
  return 'Invalid identifier';
}

function IdentifierCell({ normalized }: { normalized: string }) {
  const [expandedText, setExpandedText] = useState(false);
  const isLong = normalized.length > DISPLAY_TRUNCATE_LIMIT;
  const isStandardLength = normalized.length <= 24;
  const shown =
    isLong && !expandedText
      ? `${normalized.slice(0, DISPLAY_TRUNCATE_LIMIT)}…`
      : normalized;

  return (
    <div className="min-w-0 max-w-[280px]">
      <span
        className={`font-mono text-sm font-medium text-[#14213D] ${
          isStandardLength ? 'whitespace-nowrap' : 'break-all'
        }`}
      >
        {shown || '—'}
      </span>
      {isLong && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setExpandedText((prev) => !prev);
          }}
          className="ml-2 inline-block text-xs font-medium text-[#1D4ED8] underline underline-offset-2 hover:text-[#1E40AF]"
        >
          {expandedText ? 'Less' : `All (${normalized.length})`}
        </button>
      )}
    </div>
  );
}

export function ResultsTable({
  rows,
  expandedLines,
  onToggleExpand,
}: ResultsTableProps) {
  return (
    <div className="hidden overflow-hidden rounded-lg border border-[#D9DEE8] bg-white md:block">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">Checked CIN and LLPIN results</caption>
        <thead>
          <tr className="border-b border-[#D9DEE8] bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
            <th scope="col" className="w-14 px-4 py-3">
              Line
            </th>
            <th scope="col" className="min-w-[215px] px-4 py-3 lg:min-w-[235px]">
              Identifier
            </th>
            <th scope="col" className="w-20 px-3 py-3">
              Type
            </th>
            <th scope="col" className="min-w-[140px] px-3 py-3 lg:min-w-[165px]">
              Status
            </th>
            <th scope="col" className="px-4 py-3">
              Meaning / issue
            </th>
            <th scope="col" className="w-14 px-3 py-3 text-right">
              <span className="sr-only">Inspect</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#D9DEE8]">
          {rows.map((row) => {
            const isExpanded = expandedLines.has(row.lineNumber);
            const summaryText = getRowSummaryText(row);

            return (
              <React.Fragment key={row.lineNumber}>
                <tr
                  className={`cursor-pointer transition-colors hover:bg-[#F8FAFC] ${
                    isExpanded ? 'bg-[#F8FAFC]' : 'bg-white'
                  }`}
                  onClick={() => onToggleExpand(row.lineNumber)}
                >
                  <td className="px-4 py-3 align-top font-mono text-xs font-medium text-[#475569]">
                    {row.lineNumber}
                  </td>
                  <td className="px-4 py-3 align-top">
                    <IdentifierCell normalized={row.normalized} />
                  </td>
                  <td className="px-3 py-3 align-top text-xs font-medium text-[#475569]">
                    {row.kind === 'UNKNOWN' ? 'Unknown' : row.kind}
                  </td>
                  <td className="px-3 py-3 align-top">
                    <StatusBadge
                      status={row.status}
                      duplicateOfLine={row.duplicateOfLine}
                    />
                  </td>
                  <td className="px-4 py-3 align-top text-sm leading-5 text-[#14213D]">
                    <span className="line-clamp-2">{summaryText}</span>
                  </td>
                  <td className="px-3 py-2 align-top text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleExpand(row.lineNumber);
                      }}
                      aria-expanded={isExpanded}
                      aria-label={`${isExpanded ? 'Collapse' : 'Inspect'} line ${row.lineNumber}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-[#475569] hover:bg-[#F1F5F9] hover:text-[#14213D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                    >
                      <ChevronDownIcon
                        className={`h-4 w-4 transition-transform ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </td>
                </tr>

                {isExpanded && (
                  <tr className="bg-[#F8FAFC]">
                    <td colSpan={6} className="px-4 pb-4 pt-2">
                      <div className="rounded-md border border-[#D9DEE8] bg-white p-4">
                        <ResultDetailPanel row={row} />
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

