'use client';

import React, { useState } from 'react';
import type { CinSegment, LineWarning } from '@/lib';
import { CheckCircleIcon, ErrorCircleIcon, InfoIcon, WarningTriangleIcon } from './Icons';

interface CinSegmentInspectorProps {
  segments: CinSegment[];
  warnings: LineWarning[];
}

function getDefaultSegmentIndex(segments: CinSegment[]): number {
  const firstFaultIndex = segments.findIndex((s) => !s.isValid);
  if (firstFaultIndex !== -1) return firstFaultIndex;
  const firstWarningIndex = segments.findIndex((s) => s.isWarning);
  if (firstWarningIndex !== -1) return firstWarningIndex;
  return 0;
}

export function CinSegmentInspector({ segments, warnings }: CinSegmentInspectorProps) {
  const [selectedIndex, setSelectedIndex] = useState<number>(() =>
    getDefaultSegmentIndex(segments)
  );

  const activeSegment = segments[selectedIndex] ?? segments[0];

  if (!activeSegment) return null;

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-xs font-medium text-[#475569]">
          6-segment CIN breakdown — tap or hover any segment to inspect its meaning
        </p>

        <div
          className="flex flex-wrap items-stretch gap-2"
          role="group"
          aria-label="CIN segments"
        >
          {segments.map((seg, idx) => {
            const isSelected = idx === selectedIndex;
            const isFault = !seg.isValid;
            const isWarn = seg.isValid && Boolean(seg.isWarning);

            let chipClasses =
              'border-[#D9DEE8] bg-white text-[#14213D] hover:border-[#1D4ED8]';
            if (isFault) {
              chipClasses =
                'border-[#B42318] bg-[#FEF2F2] text-[#B42318] hover:border-[#991B1B]';
            } else if (isWarn) {
              chipClasses =
                'border-[#D97706] bg-[#FFFBEB] text-[#92400E] hover:border-[#92400E]';
            }

            const selectedClasses = isSelected
              ? 'ring-2 ring-[#1D4ED8] ring-offset-1 border-[#1D4ED8]'
              : '';

            return (
              <button
                key={seg.key}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                onMouseEnter={() => setSelectedIndex(idx)}
                onFocus={() => setSelectedIndex(idx)}
                aria-pressed={isSelected}
                aria-label={`${seg.label}, ${seg.positionLabel}: ${seg.value}${
                  isFault ? ', invalid' : isWarn ? ', warning' : ''
                }`}
                className={`group flex min-h-[44px] min-w-[60px] flex-col items-center justify-center rounded-md border px-2.5 py-1.5 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-1 ${chipClasses} ${selectedClasses}`}
              >
                <span className="inline-flex items-center gap-1 font-mono text-[15px] font-semibold leading-5 tracking-wide">
                  <span>{seg.value}</span>
                  {isFault && <ErrorCircleIcon className="h-3.5 w-3.5 shrink-0" />}
                  {isWarn && <WarningTriangleIcon className="h-3.5 w-3.5 shrink-0" />}
                </span>
                <span className="mt-0.5 text-[11px] font-medium leading-4 text-[#475569]">
                  {seg.positionLabel.replace('Positions ', 'Pos ').replace('Position ', 'Pos ')}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive readout panel for the focused/selected segment */}
      <div
        aria-live="polite"
        className={`rounded-md border p-3.5 ${
          !activeSegment.isValid
            ? 'border-[#FECACA] bg-[#FEF2F2]'
            : activeSegment.isWarning
              ? 'border-[#FDE68A] bg-[#FFFBEB]'
              : 'border-[#D9DEE8] bg-[#F8FAFC]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {!activeSegment.isValid ? (
              <ErrorCircleIcon className="h-4 w-4 shrink-0 text-[#B42318]" />
            ) : activeSegment.isWarning ? (
              <WarningTriangleIcon className="h-4 w-4 shrink-0 text-[#92400E]" />
            ) : (
              <CheckCircleIcon className="h-4 w-4 shrink-0 text-[#166534]" />
            )}
            <span className="text-sm font-semibold text-[#14213D]">
              {activeSegment.label}
            </span>
            <span className="text-xs font-medium text-[#475569]">
              ({activeSegment.positionLabel})
            </span>
          </div>
          <span className="rounded border border-[#D9DEE8] bg-white px-2 py-0.5 font-mono text-xs font-semibold text-[#14213D]">
            {activeSegment.value}
          </span>
        </div>

        <p
          className={`mt-1.5 text-sm leading-5 ${
            !activeSegment.isValid
              ? 'font-medium text-[#B42318]'
              : activeSegment.isWarning
                ? 'font-medium text-[#92400E]'
                : 'text-[#14213D]'
          }`}
        >
          {activeSegment.faultMessage ?? activeSegment.decodedMeaning}
        </p>

        {activeSegment.note && (
          <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-4 text-[#475569]">
            <InfoIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#475569]" />
            <span>{activeSegment.note}</span>
          </p>
        )}
      </div>

      {/* Warning banner when L is paired with PTC or OPC */}
      {warnings.length > 0 && (
        <div className="rounded-md border border-[#FDE68A] bg-[#FFFBEB] p-3 text-sm text-[#92400E]">
          {warnings.map((w, i) => (
            <div key={i} className="flex items-start gap-2">
              <WarningTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{w.message}</span>
            </div>
          ))}
        </div>
      )}

      {/* Compact 6-segment reference grid so all segments can be scanned together */}
      <dl className="grid grid-cols-1 gap-2 border-t border-[#D9DEE8] pt-3 sm:grid-cols-2 lg:grid-cols-3">
        {segments.map((seg, idx) => {
          const isFault = !seg.isValid;
          return (
            <div
              key={seg.key}
              className={`rounded border px-3 py-2 text-xs ${
                idx === selectedIndex
                  ? 'border-[#1D4ED8] bg-white'
                  : 'border-[#D9DEE8] bg-white'
              }`}
            >
              <dt className="flex items-center justify-between gap-2 font-medium text-[#475569]">
                <span>{seg.label}</span>
                <span className="font-mono font-semibold text-[#14213D]">{seg.value}</span>
              </dt>
              <dd
                className={`mt-1 leading-4 ${
                  isFault ? 'font-medium text-[#B42318]' : 'text-[#14213D]'
                }`}
              >
                {seg.faultMessage ?? seg.decodedMeaning}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

