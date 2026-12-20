import { Coffee, ExternalLink } from 'lucide-react';

export const KOFI_DONATE_URL = 'https://ko-fi.com/warframerivenlab';

export const KOFI_FULL_LABEL = 'SUPPORT WARFRAME RIVEN LAB — SUPPORT ON KO-FI';

export function DonateButton({
  variant = 'full',
  className = '',
}: {
  variant?: 'header' | 'full';
  className?: string;
}) {
  if (variant === 'header') {
    return (
      <a
        href={KOFI_DONATE_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={KOFI_FULL_LABEL}
        title="Optional Ko-fi support to help maintain Warframe Riven Lab — free forever"
        className={`inline-flex items-center justify-center gap-1.5 rounded-md bg-[#facc15] hover:bg-[#fde047] active:bg-[#eab308] text-[#111827] font-bold tracking-tight transition-colors border border-[#ca8a04] shadow-sm whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fef08a] ${
          className || 'h-8 px-2.5 sm:px-3 text-[11px] sm:text-xs'
        }`}
      >
        <Coffee className="w-3.5 h-3.5 text-[#111827] shrink-0" aria-hidden="true" />
        <span className="hidden 2xl:inline">SUPPORT WARFRAME RIVEN LAB — SUPPORT ON KO-FI</span>
        <span className="hidden sm:inline 2xl:hidden">Support on Ko-fi</span>
        <span className="sm:hidden">Ko-fi</span>
      </a>
    );
  }

  return (
    <a
      href={KOFI_DONATE_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={KOFI_FULL_LABEL}
      className={`inline-flex items-center justify-center gap-2 rounded-md bg-[#facc15] hover:bg-[#fde047] active:bg-[#eab308] text-[#111827] font-bold text-xs sm:text-sm px-4 py-2.5 tracking-wide transition-colors border border-[#ca8a04] shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fef08a] ${className}`}
    >
      <Coffee className="w-4 h-4 text-[#111827] shrink-0" aria-hidden="true" />
      <span>SUPPORT ON KO-FI</span>
      <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-80" aria-hidden="true" />
    </a>
  );
}
