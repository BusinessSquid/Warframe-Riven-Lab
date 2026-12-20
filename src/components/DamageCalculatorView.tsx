import { useState } from 'react';
import { CheckCircle2, XCircle, Play, ExternalLink } from 'lucide-react';
import { runCalculationValidationSuite } from '../engine/validation';
import type { OptimizedBuild, ValidationTestResult, Weapon } from '../types/warframe';
import { getElementColor } from './ArsenalIcons';
import { formatCompactNumber } from './WeaponOptimizerView';

type SupportStatus = 'Confirmed' | 'Partial' | 'Unsupported';

const MECHANIC_AUDIT: Array<{
  mechanic: string;
  status: SupportStatus;
  detail: string;
  sourceLabel: string;
  sourceUrl: string;
}> = [
  {
    mechanic: 'Critical tier expectation',
    status: 'Confirmed',
    detail: 'Continuous tiered crit formula: 1 + floor(CC) × (CD − 1) + frac(CC) × (CD − 1) verified in unit tests.',
    sourceLabel: 'Critical Hit',
    sourceUrl: 'https://wiki.warframe.com/w/Critical_Hit',
  },
  {
    mechanic: 'Armor DR & 2,700 cap',
    status: 'Confirmed',
    detail: 'Armor mitigation A / (A + 300) with post-Jade Shadows 2,700 enemy armor cap (90% max DR).',
    sourceLabel: 'Armor',
    sourceUrl: 'https://wiki.warframe.com/w/Armor',
  },
  {
    mechanic: 'Viral health multiplier',
    status: 'Confirmed',
    detail: '1 stack = 2.0× (+100%), +25% per additional stack up to 10 stacks = 4.25×.',
    sourceLabel: 'Status Effect#Viral',
    sourceUrl: 'https://wiki.warframe.com/w/Status_Effect',
  },
  {
    mechanic: 'Slash / Heat / Toxin DoT ticks',
    status: 'Confirmed',
    detail: 'Per-pellet base damage (never double-multiplied by multishot); steady-state equilibrium uses 6 × statusDuration ticks.',
    sourceLabel: 'Status Effect',
    sourceUrl: 'https://wiki.warframe.com/w/Status_Effect',
  },
  {
    mechanic: 'Electricity DoT ticks',
    status: 'Confirmed',
    detail: 'Immediate tick on proc plus 6 periodic ticks (1 + 6 × statusDuration total ticks per proc).',
    sourceLabel: 'Status Effect#Electricity',
    sourceUrl: 'https://wiki.warframe.com/w/Status_Effect',
  },
  {
    mechanic: 'Toxin shield bypass',
    status: 'Confirmed',
    detail: 'Toxin bypasses shields directly with no invented 1.25× shield-bypass bonus multiplier.',
    sourceLabel: 'Damage/Toxin_Damage',
    sourceUrl: 'https://wiki.warframe.com/w/Damage/Toxin_Damage',
  },
  {
    mechanic: 'GunCO / Galvanized Aptitude',
    status: 'Confirmed',
    detail: 'Typed weapon registry distinguishes additive, multiplicative, and direct-only split (excluding radial explosions). Configurable active status count. Verified 2026-12-20 for 12 curated weapons; uncatalogued weapons use labeled conservative fallbacks.',
    sourceLabel: 'Galvanized Aptitude',
    sourceUrl: 'https://wiki.warframe.com/w/Galvanized_Aptitude',
  },
  {
    mechanic: 'Heat 50% armor strip & timed ramp',
    status: 'Confirmed',
    detail: 'Interactive toggle, presets, and time slider (0s→0%, 0.5s→15%, 1.0s→30%, 1.5s→40%, 2.0s+→50% max). Stacks multiplicatively with external strip and models ramp-averaged sustained DPS. Verified 2026-12-20. Caveat: milestone spacing uses base 1.0× Status Duration intervals.',
    sourceLabel: 'Status Effect#Heat',
    sourceUrl: 'https://wiki.warframe.com/w/Status_Effect',
  },
  {
    mechanic: 'Headshot, weak-point & critical headshot',
    status: 'Confirmed',
    detail: 'Dedicated hit-location modes (Expected Mix, Body, Headshot, Weak Point, Crit Headshot, Crit Weak Point). Applies intrinsic 2× crit-headshot bonus strictly on crits to heads; separates non-head weak points (no 2× bonus or Deadhead passive) and excludes radial/explosive weapons. Verified 2026-12-20. Caveat: hybrid chain/AoE weapons apply bonuses to direct hits only.',
    sourceLabel: 'Critical Hit#Headshots',
    sourceUrl: 'https://wiki.warframe.com/w/Critical_Hit',
  },
  {
    mechanic: 'Gas & Blast AoE status clouds',
    status: 'Partial',
    detail: 'Optional deterministic estimate separating primary vs nearby targets (Gas 3–6m 0.5× ticks; Blast 1.5s 0.3× fuse and 10-stack 5m 3.0× AoE). Assumes stationary enemies & ideal linear grouping — not a spatial simulation. Verified 2026-12-20.',
    sourceLabel: 'Status Effect',
    sourceUrl: 'https://wiki.warframe.com/w/Status_Effect',
  },
  {
    mechanic: 'Damage attenuation & unique boss DR',
    status: 'Partial',
    detail: 'Optional Update 40-style MDPI/MDPS Health-proportional estimate for registered bosses (Archon Boreal, Acolyte) with user overrides. Exact DE per-boss constants are unpublished; disabled by default. Verified 2026-12-20.',
    sourceLabel: 'Damage Attenuation',
    sourceUrl: 'https://wiki.warframe.com/w/Damage_Reduction',
  },
  {
    mechanic: 'Radial falloff & punch-through',
    status: 'Partial',
    detail: 'Optional linear radial falloff (verified wiki profiles for Kuva Bramma/Zarr/Tonkor; labeled estimates elsewhere) plus deterministic line punch-through target count. Excludes 3D collision geometry and travel time. Verified 2026-12-20.',
    sourceLabel: 'Damage',
    sourceUrl: 'https://wiki.warframe.com/w/Damage',
  },
];

export function DamageCalculatorView({
  weapon,
  activeBuild,
}: {
  weapon?: Weapon | null;
  activeBuild?: OptimizedBuild;
}) {
  const [tests, setTests] = useState<ValidationTestResult[]>(() => runCalculationValidationSuite());
  const bd = activeBuild?.breakdown;

  const runSuite = () => {
    setTests(runCalculationValidationSuite());
  };

  const passCount = tests.filter((t) => t.passed).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1b2c40] pb-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wide text-[#f1f6fb]">
            Damage Formulas & Mechanics Audit
          </h1>
          <p className="text-sm text-[#8ea4bc] mt-1">
            {weapon
              ? `Inspect the deterministic equations powering ${weapon.name}’s active build, source references, and unsupported mechanics.`
              : 'Review verified Warframe formulas, known limitations, and run the built-in calculation checks. Supply a Riven to see a live equation trace.'}
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-[#8ea4bc]">
          Validation Checks: <span className={passCount === tests.length ? 'text-[#4ade80]' : 'text-[#f87171]'}>{passCount}/{tests.length} passed</span>
        </div>
      </div>

      {bd && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 arsenal-panel rounded-sm p-5 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#f1f6fb]">
              Deterministic Equation Trace
            </h2>
            <div className="space-y-2.5">
              {bd.formulas.map((step, i) => (
                <div key={i} className="p-3 bg-[#09111b] border border-[#1d3047] rounded-sm flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-[#e6eef7]">{step.label}</div>
                    <div className="text-[11px] font-mono text-[#8ea4bc] mt-0.5">{step.formula}</div>
                    {step.note && <div className="text-[11px] text-[#7dd3fc] mt-0.5 break-all">{step.note}</div>}
                  </div>
                  <div className="font-mono text-sm font-semibold tabular-nums text-[#8ab8c9] whitespace-nowrap">
                    {step.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#1b2c40] grid grid-cols-3 gap-3 font-mono tabular-nums text-xs">
              <div>
                <div className="font-sans text-[#8ea4bc]">Raw Single Shot</div>
                <div className="text-base text-[#e6eef7] mt-0.5">{formatCompactNumber(bd.damagePerShot)}</div>
              </div>
              <div>
                <div className="font-sans text-[#8ea4bc]">Effective Single Shot</div>
                <div className="text-base text-[#8ab8c9] mt-0.5">{formatCompactNumber(bd.singleShotEffective)}</div>
              </div>
              <div>
                <div className="font-sans text-[#8ea4bc]">Status DoT Est. (Eq.)</div>
                <div className="text-base text-[#e2c567] mt-0.5">{formatCompactNumber(bd.statusDotDpsEffective)}</div>
              </div>
            </div>
          </section>

          <section className="lg:col-span-5 arsenal-panel rounded-sm p-5 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#f1f6fb]">
              Damage Classification & Procs
            </h2>
            <p className="text-xs text-[#8ea4bc]">
              Steady-state equilibrium model assuming configured target armor, shields, viral stacks, and conditional uptime.
            </p>
            <div className="space-y-2.5">
              {bd.elementalDistribution.map((e) => (
                <div key={e.element} className="space-y-1 text-xs">
                  <div className="flex justify-between font-mono tabular-nums">
                    <span className="font-sans font-medium" style={{ color: getElementColor(e.element) }}>
                      {e.element}
                    </span>
                    <span className="text-[#dce6f2]">
                      {formatCompactNumber(e.damage)} ({(e.share * 100).toFixed(1)}%)
                    </span>
                  </div>
                  <div className="flex justify-between text-[11px] font-mono tabular-nums text-[#7e98b3]">
                    <span>{e.procsPerShot.toFixed(2)} procs/shot</span>
                    {e.dotDamagePerTick > 0 && (
                      <span>DoT tick: {formatCompactNumber(e.dotDamagePerTick)}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Honest Mechanic-by-Mechanic Validation Status */}
      <section className="arsenal-panel rounded-sm p-5 space-y-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#f1f6fb]">
            Mechanic-by-Mechanic Support Status
          </h2>
          <p className="text-xs text-[#8ea4bc] mt-0.5">
            Not every Warframe edge case is modeled. This table tracks what is verified, approximated, or excluded against official community wiki references.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[#8ea4bc] border-b border-[#1b2c40]">
                <th className="py-2 pr-3 font-medium">Mechanic</th>
                <th className="py-2 pr-3 font-medium">Status</th>
                <th className="py-2 pr-3 font-medium">Model Scope / Notes</th>
                <th className="py-2 font-medium text-right">Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#152333]">
              {MECHANIC_AUDIT.map((row) => (
                <tr key={row.mechanic}>
                  <td className="py-2.5 pr-3 font-medium text-[#e6eef7] whitespace-nowrap">{row.mechanic}</td>
                  <td className="py-2.5 pr-3 whitespace-nowrap">
                    <span
                      className={`font-mono text-[11px] ${
                        row.status === 'Confirmed'
                          ? 'text-[#74bf8c]'
                          : row.status === 'Partial'
                          ? 'text-[#cfb376]'
                          : 'text-[#d99aa1]'
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-[#9eacbc]">{row.detail}</td>
                  <td className="py-2.5 text-right whitespace-nowrap">
                    <a
                      href={row.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#8ab8c9] hover:text-[#f1f6fb]"
                    >
                      <span>{row.sourceLabel}</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Built-in Automated Validation Suite */}
      <section className="arsenal-panel rounded-sm p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#f1f6fb]">
              Automated Mechanics Validation Suite
            </h2>
            <p className="text-xs text-[#8ea4bc] mt-0.5">
              Verifies core Warframe equations directly inside the browser engine using independent hand-calculated expectations.
            </p>
          </div>
          <button
            type="button"
            onClick={runSuite}
            className="wf-btn wf-btn-secondary h-8 px-3"
          >
            <Play className="w-3.5 h-3.5 text-[#8ab8c9]" aria-hidden="true" />
            Re-Run Checks
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[#8ea4bc] border-b border-[#1b2c40]">
                <th className="py-2 font-medium">Check</th>
                <th className="py-2 font-medium">Category</th>
                <th className="py-2 font-medium">Expected</th>
                <th className="py-2 font-medium">Measured</th>
                <th className="py-2 font-medium text-right">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#152333]">
              {tests.map((t) => (
                <tr key={t.id}>
                  <td className="py-2.5 pr-3">
                    <div className="font-medium text-[#e6eef7]">{t.name}</div>
                    <div className="text-[11px] text-[#7e98b3]">{t.detail}</div>
                  </td>
                  <td className="py-2.5 text-[#9cb3cc] whitespace-nowrap">{t.category}</td>
                  <td className="py-2.5 font-mono text-[11px] text-[#8ea4bc]">{t.expected}</td>
                  <td className="py-2.5 font-mono text-[11px] text-[#dce6f2]">{t.actual}</td>
                  <td className="py-2.5 text-right whitespace-nowrap">
                    {t.passed ? (
                      <span className="inline-flex items-center gap-1 text-[#4ade80]">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Validated
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#f87171]">
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        Failed
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
