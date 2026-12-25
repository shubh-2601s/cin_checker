import React from 'react';
import type { LineStatus } from '@/lib';
import {
  CheckCircleIcon,
  DuplicateIcon,
  ErrorCircleIcon,
  WarningTriangleIcon,
} from './Icons';

interface StatusBadgeProps {
  status: LineStatus;
  duplicateOfLine?: number | null;
}

const STATUS_STYLES: Readonly<
  Record<
    LineStatus,
    {
      label: string;
      classes: string;
    }
  >
> = {
  valid: {
    label: 'Valid',
    classes: 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]',
  },
  warning: {
    label: 'Warning',
    classes: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
  },
  invalid: {
    label: 'Invalid',
    classes: 'bg-[#FEF2F2] text-[#B42318] border-[#FECACA]',
  },
};

export function StatusBadge({ status, duplicateOfLine }: StatusBadgeProps) {
  const config = STATUS_STYLES[status];

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span
        className={`inline-flex whitespace-nowrap items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium leading-4 ${config.classes}`}
      >
        {status === 'valid' && <CheckCircleIcon className="h-3.5 w-3.5 shrink-0" />}
        {status === 'warning' && <WarningTriangleIcon className="h-3.5 w-3.5 shrink-0" />}
        {status === 'invalid' && <ErrorCircleIcon className="h-3.5 w-3.5 shrink-0" />}
        <span>{config.label}</span>
      </span>

      {duplicateOfLine !== null && duplicateOfLine !== undefined && (
        <span className="inline-flex whitespace-nowrap items-center gap-1 rounded border border-[#D9DEE8] bg-[#F8FAFC] px-2 py-0.5 text-xs font-medium leading-4 text-[#475569]">
          <DuplicateIcon className="h-3 w-3 shrink-0" />
          <span>Duplicate of line {duplicateOfLine}</span>
        </span>
      )}
    </span>
  );
}

