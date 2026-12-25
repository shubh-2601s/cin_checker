'use client';

import React, { useState } from 'react';
import type { ParsedLineResult } from '@/lib';
import { CinSegmentInspector } from './CinSegmentInspector';
import { ErrorCircleIcon, InfoIcon } from './Icons';
import { LlpinDetail } from './LlpinDetail';

interface ResultDetailPanelProps {
  row: ParsedLineResult;
}

const LONG_TEXT_THRESHOLD = 64;

export function ResultDetailPanel({ row }: ResultDetailPanelProps) {
  const [showFullRaw, setShowFullRaw] = useState(false);

  const isRawLong = row.raw.length > LONG_TEXT_THRESHOLD;
  const displayedRaw =
    isRawLong && !showFullRaw ? `${row.raw.slice(0, LONG_TEXT_THRESHOLD)}…` : row.raw;

  return (
    <div className="space-y-3 text-sm text-[#14213D]">
      {row.normalization.wasChanged && (
        <div className="rounded-md border border-[#D9DEE8] bg-white px-3 py-2 text-xs text-[#475569]">
          <span className="font-semibold text-[#14213D]">Cleaned input:</span>{' '}
          <span>{row.normalization.summary}.</span>{' '}
          <span className="mt-1 block font-mono break-all text-[#475569]">
            Original: {displayedRaw}
          </span>
          {isRawLong && (
            <button
              type="button"
              onClick={() => setShowFullRaw((prev) => !prev)}
              className="mt-1 inline-flex min-h-[36px] items-center font-medium text-[#1D4ED8] underline underline-offset-2 hover:text-[#1E40AF]"
            >
              {showFullRaw ? 'Collapse original text' : `Show full original text (${row.raw.length} chars)`}
            </button>
          )}
        </div>
      )}

      {row.segments ? (
        <CinSegmentInspector segments={row.segments} warnings={row.warnings} />
      ) : row.kind === 'LLPIN' && row.decoded ? (
        <LlpinDetail code={row.normalized} decoded={row.decoded} />
      ) : (
        <div className="space-y-2.5">
          {row.lookalike && (
            <div className="flex items-start gap-2 rounded-md border border-[#D9DEE8] bg-white px-3 py-2 text-xs text-[#14213D]">
              <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" />
              <div>
                <span className="font-semibold">Detected format: {row.lookalike.label}</span>
              </div>
            </div>
          )}

          {row.faults.length > 0 && (
            <ul className="space-y-1.5" aria-label="Validation faults">
              {row.faults.map((fault, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm text-[#B42318]"
                >
                  <ErrorCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{fault.message}</span>
                </li>
              ))}
            </ul>
          )}

          {row.suggestedFix && (
            <div className="rounded-md border border-[#D9DEE8] bg-white px-3 py-2 text-xs text-[#14213D]">
              Suggested LLPIN format:{' '}
              <span className="font-mono font-semibold text-[#1D4ED8]">
                {row.suggestedFix}
              </span>
            </div>
          )}
        </div>
      )}

      {/* When CIN has multiple faults, also list every fault explicitly below or above */}
      {row.segments && row.faults.length > 0 && (
        <div className="rounded-md border border-[#FECACA] bg-white px-3.5 py-2.5">
          <p className="text-xs font-semibold text-[#B42318]">
            All faults on line {row.lineNumber} ({row.faults.length}):
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-5 text-[#B42318]">
            {row.faults.map((f, idx) => (
              <li key={idx}>{f.message}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

