import React from 'react';

interface PaginationBarProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export function PaginationBar({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: PaginationBarProps) {
  if (totalPages <= 1) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, currentPage * pageSize);

  return (
    <nav
      aria-label="Results pagination"
      className="flex flex-col gap-3 rounded-lg border border-[#D9DEE8] bg-[#F8FAFC] px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-xs font-medium text-[#475569]">
        Showing <strong className="text-[#14213D]">{startItem.toLocaleString()}</strong>–
        <strong className="text-[#14213D]">{endItem.toLocaleString()}</strong> of{' '}
        <strong className="text-[#14213D]">{totalItems.toLocaleString()}</strong> results (Page{' '}
        {currentPage} of {totalPages})
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-md border border-[#D9DEE8] bg-white px-4 py-2 text-xs font-semibold text-[#14213D] transition-colors hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] sm:flex-initial"
        >
          Previous
        </button>

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-md border border-[#D9DEE8] bg-white px-4 py-2 text-xs font-semibold text-[#14213D] transition-colors hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] sm:flex-initial"
        >
          Next
        </button>
      </div>
    </nav>
  );
}

