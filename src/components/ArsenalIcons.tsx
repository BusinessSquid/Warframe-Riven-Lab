import type { DamageElement, Polarity } from '../types/warframe';

export function PolarityIcon({ polarity, className = 'w-3.5 h-3.5' }: { polarity: Polarity; className?: string }) {
  switch (polarity) {
    case 'Madurai': // V shape
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className={className} aria-hidden="true">
          <path d="M5 5l7 14 7-14" strokeLinecap="square" strokeLinejoin="miter" />
          <path d="M9 5l3 6 3-6" strokeWidth="1.6" />
        </svg>
      );
    case 'Vazarin': // D shield
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
          <path d="M6 5h6c4.5 0 7 3 7 7s-2.5 7-7 7H6V5z" />
          <path d="M6 12h13" strokeWidth="1.6" />
        </svg>
      );
    case 'Naramon': // Dash
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" className={className} aria-hidden="true">
          <path d="M4 12h16" />
          <path d="M7 8h10" strokeWidth="1.4" />
        </svg>
      );
    case 'Zenurik': // =
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className={className} aria-hidden="true">
          <path d="M5 9h14M5 15h14" />
        </svg>
      );
    case 'Unairu': // R
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
          <path d="M6 19V5h7a4 4 0 010 8H6m6 0l6 6" />
        </svg>
      );
    case 'Umbra': // Omega / Crest
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
          <path d="M4 19h5v-2a6 6 0 116 0v2h5" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
          <polygon points="12,3 20,12 12,21 4,12" />
        </svg>
      );
  }
}

export function DispositionPips({ pips, value }: { pips: 1 | 2 | 3 | 4 | 5; value: number }) {
  return (
    <span className="inline-flex items-center gap-1.5" title={`Riven Disposition: ${value.toFixed(2)} (${pips}/5)`}>
      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((i) => (
          <span
            key={i}
            className={`w-1.5 h-1.5 rounded-full border ${
              i <= pips
                ? 'bg-[#b89b5e] border-[#cfb376]'
                : 'bg-transparent border-[#394554]'
            }`}
          />
        ))}
      </span>
      <span className="font-mono text-[11px] tabular-nums text-[#cfb376]">{value.toFixed(2)}</span>
    </span>
  );
}

export function getElementColor(el: DamageElement): string {
  switch (el) {
    case 'Heat': return '#f97316';
    case 'Cold': return '#38bdf8';
    case 'Electricity': return '#a78bfa';
    case 'Toxin': return '#4ade80';
    case 'Viral': return '#e879f9';
    case 'Corrosive': return '#a3e635';
    case 'Radiation': return '#facc15';
    case 'Gas': return '#2dd4bf';
    case 'Magnetic': return '#818cf8';
    case 'Blast': return '#fb923c';
    case 'Slash': return '#f87171';
    case 'Puncture': return '#cbd5e1';
    case 'Impact': return '#94a3b8';
    case 'Tau': return '#d4b46a';
    case 'Bind': return '#b09a72';
    case 'Marrow': return '#a3b5c4';
    case 'Rend': return '#d4877c';
    default: return '#e6eef7';
  }
}
