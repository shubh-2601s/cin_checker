import { CheckerWorkspace } from '@/components/CheckerWorkspace';
import { ShieldIcon } from '@/components/Icons';

export default function HomePage() {
  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 py-6 sm:px-6 md:py-10 lg:px-8">
      <header className="mb-6 border-b border-[#D9DEE8] pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold tracking-wide text-[#475569]">
            filesure.in
          </span>
          <span className="inline-flex items-center gap-1.5 rounded border border-[#D9DEE8] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#14213D]">
            <ShieldIcon className="h-3.5 w-3.5 text-[#166534]" />
            <span>Runs in your browser</span>
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[#14213D] sm:text-[28px] sm:leading-9">
          CIN &amp; LLPIN Checker
        </h1>
        <p className="mt-1.5 text-[15px] leading-6 text-[#475569]">
          Paste company CINs or LLPINs, one per line, to validate format and decode every
          segment.
        </p>
      </header>

      <main id="main-content">
        <CheckerWorkspace />
      </main>
    </div>
  );
}
