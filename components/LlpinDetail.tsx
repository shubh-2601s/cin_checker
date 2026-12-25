import React from 'react';
import type { DecodedFields } from '@/lib';

interface LlpinDetailProps {
  code: string;
  decoded: DecodedFields;
}

export function LlpinDetail({ code, decoded }: LlpinDetailProps) {
  const [prefix = '', digits = ''] = code.split('-');

  return (
    <div className="space-y-3">
      <div>
        <p className="mb-2 text-xs font-medium text-[#475569]">
          LLPIN structure (3 letters, hyphen, 4 digits)
        </p>
        <div className="inline-flex items-center gap-1.5">
          <span className="rounded-md border border-[#D9DEE8] bg-white px-3 py-1.5 font-mono text-[15px] font-semibold text-[#14213D]">
            {prefix}
          </span>
          <span className="font-mono text-base font-semibold text-[#475569]">-</span>
          <span className="rounded-md border border-[#D9DEE8] bg-white px-3 py-1.5 font-mono text-[15px] font-semibold text-[#14213D]">
            {digits}
          </span>
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-2 border-t border-[#D9DEE8] pt-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded border border-[#D9DEE8] bg-white px-3 py-2 text-xs">
          <dt className="font-medium text-[#475569]">Entity type</dt>
          <dd className="mt-1 text-[#14213D]">{decoded.companyType}</dd>
        </div>
        <div className="rounded border border-[#D9DEE8] bg-white px-3 py-2 text-xs">
          <dt className="font-medium text-[#475569]">Sequential code</dt>
          <dd className="mt-1 font-mono text-[#14213D]">{decoded.registrationNumber}</dd>
        </div>
        <div className="rounded border border-[#D9DEE8] bg-[#F8FAFC] px-3 py-2 text-xs">
          <dt className="font-medium text-[#475569]">State or RoC</dt>
          <dd className="mt-1 text-[#475569]">{decoded.stateOrRoc}</dd>
        </div>
        <div className="rounded border border-[#D9DEE8] bg-[#F8FAFC] px-3 py-2 text-xs">
          <dt className="font-medium text-[#475569]">Year of incorporation</dt>
          <dd className="mt-1 text-[#475569]">{decoded.yearOfIncorporation}</dd>
        </div>
        <div className="rounded border border-[#D9DEE8] bg-[#F8FAFC] px-3 py-2 text-xs">
          <dt className="font-medium text-[#475569]">Listing status</dt>
          <dd className="mt-1 text-[#475569]">{decoded.listingStatus}</dd>
        </div>
        <div className="rounded border border-[#D9DEE8] bg-[#F8FAFC] px-3 py-2 text-xs">
          <dt className="font-medium text-[#475569]">Industry (NIC) code</dt>
          <dd className="mt-1 text-[#475569]">{decoded.nicCode}</dd>
        </div>
      </dl>
    </div>
  );
}

