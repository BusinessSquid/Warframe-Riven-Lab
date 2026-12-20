import { useEffect, useState } from 'react';
import {
  Crosshair,
  Flame,
  Gauge,
  Layers,
  Shield,
  Sparkles,
  Swords,
  Target,
  Zap,
} from 'lucide-react';
import type { Mod } from '../types/warframe';
import { PolarityIcon } from './ArsenalIcons';

type AssetStage = 'primary' | 'wiki' | 'fallback';

// Session-scoped cache so cards, swap modals, DB rows, and tooltips reuse resolved image status.
const modImageStageCache = new Map<string, AssetStage>();

// Sibling mods whose upstream WFCD CDN banner is shared; prefer their distinct verified Wiki card art.
const PREFER_WIKI_CARD_IDS = new Set([
  'galvanized-diffusion',
  'galvanized-shot',
  'primed-rubedo-lined-barrel',
]);

function getInitialStage(mod: Mod): AssetStage {
  const cached = modImageStageCache.get(mod.id);
  if (cached) return cached;
  if (PREFER_WIKI_CARD_IDS.has(mod.id) && mod.wikiCardUrl) return 'wiki';
  if (mod.imageUrl) return 'primary';
  if (mod.wikiCardUrl) return 'wiki';
  return 'fallback';
}

interface CrestStyle {
  bg: string;
  accent: string;
  border: string;
  tag: string;
}

function getFallbackCrest(mod: Mod): CrestStyle {
  const name = mod.name.toLowerCase();
  const cat = mod.category;

  if (cat === 'Tau' || name.includes('sensate') || name.includes('tau')) {
    return {
      bg: 'from-[#0d2229] via-[#0a151c] to-[#1a1811]',
      accent: '#6fd4d0',
      border: 'border-[#2f6d73]/60',
      tag: 'TAU DAMAGE',
    };
  }
  if (name.includes('caustic') || name.includes('corrosive')) {
    return {
      bg: 'from-[#1a2410] via-[#0e150b] to-[#0a0f0c]',
      accent: '#a9cc5b',
      border: 'border-[#4f692a]/60',
      tag: 'CORROSIVE',
    };
  }
  if (name.includes('kinbound') || name.includes('sentient') || cat === 'Faction') {
    return {
      bg: 'from-[#221a0f] via-[#131110] to-[#0c1118]',
      accent: '#d9b56c',
      border: 'border-[#6d5529]/60',
      tag: name.includes('kinbound') ? 'SENTIENT' : 'FACTION',
    };
  }
  if (cat === 'Fire Rate' || name.includes('gunslinger') || name.includes('speed')) {
    return {
      bg: 'from-[#121f29] via-[#0c131c] to-[#0a0d12]',
      accent: '#7ab9d4',
      border: 'border-[#335a6e]/60',
      tag: 'FIRE RATE',
    };
  }
  if (name.includes('crack shot') || name.includes('mercy') || name.includes('weak')) {
    return {
      bg: 'from-[#24161a] via-[#130e14] to-[#0b0e14]',
      accent: '#e08d97',
      border: 'border-[#6b3944]/60',
      tag: 'WEAK POINT',
    };
  }
  if (cat === 'Critical' || name.includes('crit') || name.includes('vital') || name.includes('mercy')) {
    return {
      bg: 'from-[#241e11] via-[#14110c] to-[#0a0d12]',
      accent: '#d4b36a',
      border: 'border-[#66532c]/60',
      tag: 'CRITICAL',
    };
  }
  if (cat === 'Multishot') {
    return {
      bg: 'from-[#122026] via-[#0b1318] to-[#090d12]',
      accent: '#84c2d4',
      border: 'border-[#345c69]/60',
      tag: 'MULTISHOT',
    };
  }
  if (cat === 'Elemental' || cat === 'Status') {
    return {
      bg: 'from-[#1e1712] via-[#121011] to-[#0a0e14]',
      accent: '#d99a62',
      border: 'border-[#66462b]/60',
      tag: cat.toUpperCase(),
    };
  }
  if (mod.rarity === 'Umbral' || mod.polarity === 'Umbra') {
    return {
      bg: 'from-[#211b10] via-[#121112] to-[#090b0f]',
      accent: '#d9bd78',
      border: 'border-[#735c2c]/60',
      tag: 'UMBRAL',
    };
  }
  if (cat === 'Melee' || mod.compatibility.includes('Melee')) {
    return {
      bg: 'from-[#151b24] via-[#0e1219] to-[#090c11]',
      accent: '#a9b8cc',
      border: 'border-[#3b4a5e]/60',
      tag: 'MELEE',
    };
  }
  if (mod.rarity === 'Galvanized') {
    return {
      bg: 'from-[#0f2029] via-[#0b141b] to-[#090d12]',
      accent: '#84b8cc',
      border: 'border-[#376170]/60',
      tag: 'GALVANIZED',
    };
  }
  if (mod.rarity === 'Primed') {
    return {
      bg: 'from-[#221c10] via-[#13110d] to-[#0a0c10]',
      accent: '#cfb376',
      border: 'border-[#69562e]/60',
      tag: 'PRIMED',
    };
  }
  return {
    bg: 'from-[#141a24] via-[#0e1218] to-[#090c11]',
    accent: '#8ab8c9',
    border: 'border-[#2c3a4c]/60',
    tag: cat.toUpperCase(),
  };
}

function renderCategoryIcon(mod: Mod, color: string, compact: boolean) {
  const cls = compact ? 'w-4 h-4' : 'w-6 h-6';
  const style = { color };
  const name = mod.name.toLowerCase();

  if (mod.category === 'Tau' || name.includes('sensate')) return <Sparkles className={cls} style={style} aria-hidden="true" />;
  if (name.includes('caustic') || mod.category === 'Elemental' || mod.category === 'Status') return <Flame className={cls} style={style} aria-hidden="true" />;
  if (mod.category === 'Fire Rate' || name.includes('gunslinger')) return <Gauge className={cls} style={style} aria-hidden="true" />;
  if (name.includes('crack shot') || name.includes('mercy')) return <Crosshair className={cls} style={style} aria-hidden="true" />;
  if (mod.category === 'Critical') return <Target className={cls} style={style} aria-hidden="true" />;
  if (mod.category === 'Multishot') return <Layers className={cls} style={style} aria-hidden="true" />;
  if (mod.category === 'Faction' || name.includes('kinbound')) return <Shield className={cls} style={style} aria-hidden="true" />;
  if (mod.category === 'Melee' || mod.compatibility.includes('Melee')) return <Swords className={cls} style={style} aria-hidden="true" />;
  return <Zap className={cls} style={style} aria-hidden="true" />;
}

export function ModArtwork({
  mod,
  variant = 'banner',
  className = '',
}: {
  mod: Mod;
  variant?: 'banner' | 'thumb' | 'showcase';
  className?: string;
}) {
  const [stage, setStage] = useState<AssetStage>(() => getInitialStage(mod));

  useEffect(() => {
    setStage(getInitialStage(mod));
  }, [mod.id, mod.imageUrl, mod.wikiCardUrl]);

  const handleError = () => {
    setStage((prev) => {
      const next: AssetStage =
        prev === 'primary' && mod.wikiCardUrl ? 'wiki' : 'fallback';
      modImageStageCache.set(mod.id, next);
      return next;
    });
  };

  const handleLoad = () => {
    modImageStageCache.set(mod.id, stage);
  };

  const containerSize =
    variant === 'thumb'
      ? 'w-11 h-11 aspect-square'
      : variant === 'showcase'
      ? 'w-full aspect-[16/10]'
      : 'w-full aspect-[16/9]';

  const src =
    stage === 'primary'
      ? mod.imageUrl
      : stage === 'wiki'
      ? mod.wikiCardUrl
      : undefined;

  if (!src || stage === 'fallback') {
    const crest = getFallbackCrest(mod);
    const isThumb = variant === 'thumb';
    return (
      <div
        className={`relative overflow-hidden ${containerSize} bg-gradient-to-br ${crest.bg} border ${crest.border} rounded-[2px] flex flex-col items-center justify-center gap-1 px-2 text-center select-none ${className}`}
        role="img"
        aria-label={`${mod.name} (${crest.tag} mod emblem)`}
      >
        {/* Subtle diagonal brushed etching */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(-35deg, #ffffff 0px, #ffffff 1px, transparent 1px, transparent 10px)',
          }}
          aria-hidden="true"
        />
        {/* Corner polarity watermark */}
        {!isThumb && (
          <PolarityIcon
            polarity={mod.polarity}
            className="pointer-events-none absolute right-2 top-2 w-8 h-8 opacity-[0.14]"
          />
        )}
        <div className="relative z-10 flex flex-col items-center gap-1">
          {renderCategoryIcon(mod, crest.accent, isThumb)}
          {!isThumb && (
            <span
              className="font-mono text-[9px] font-semibold tracking-[0.18em] uppercase opacity-90"
              style={{ color: crest.accent }}
            >
              {crest.tag}
            </span>
          )}
          {!isThumb && mod.introducedUpdate && (
            <span className="font-mono text-[8px] tracking-[0.12em] uppercase text-[#8c9aab]">
              Update {mod.introducedUpdate}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-[#070d15] border border-white/10 rounded-[2px] ${containerSize} ${className}`}
    >
      <img
        src={src}
        alt={`${mod.name} Warframe mod artwork`}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={handleLoad}
        onError={handleError}
        className={`w-full h-full ${
          stage === 'wiki'
            ? 'object-contain bg-[#060b12]'
            : 'object-cover object-center'
        }`}
      />
      {/* Subtle bottom edge vignette so text below card stays high contrast */}
      {variant === 'banner' && stage === 'primary' && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-[#08101a]/85 to-transparent"
          aria-hidden="true"
        />
      )}
    </div>
  );
}
