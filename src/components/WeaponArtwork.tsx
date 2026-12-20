import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import type { Weapon } from '../types/warframe';

// Session cache for loaded/failed weapon renders so pickers and grids never flicker.
const weaponImgStatusCache = new Map<string, 'ok' | 'failed'>();

export function WeaponArtwork({
  weapon,
  size = 'md',
  className = '',
}: {
  weapon: Weapon;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const [failed, setFailed] = useState(() =>
    weapon.imageUrl ? weaponImgStatusCache.get(weapon.imageUrl) === 'failed' : true
  );

  useEffect(() => {
    if (!weapon.imageUrl) {
      setFailed(true);
    } else {
      setFailed(weaponImgStatusCache.get(weapon.imageUrl) === 'failed');
    }
  }, [weapon.imageUrl]);

  const hClass =
    size === 'xs'
      ? 'h-10 w-14'
      : size === 'sm'
      ? 'h-14'
      : size === 'lg'
      ? 'h-28'
      : 'h-20';

  const showImg = Boolean(weapon.imageUrl && !failed);

  return (
    <div
      className={`relative ${hClass} rounded-[2px] bg-[#070b11] border border-[#1d2c3d] overflow-hidden flex items-center justify-center ${className}`}
    >
      {/* Restrained Arsenal blueprint grid backdrop */}
      <div
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 50%, rgba(56,189,248,0.16), transparent 72%), linear-gradient(rgba(148,163,184,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.08) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 20px 20px, 20px 20px',
        }}
        aria-hidden="true"
      />
      {showImg ? (
        <img
          src={weapon.imageUrl}
          alt={`${weapon.name} weapon render`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => {
            if (weapon.imageUrl) weaponImgStatusCache.set(weapon.imageUrl, 'ok');
          }}
          onError={() => {
            if (weapon.imageUrl) weaponImgStatusCache.set(weapon.imageUrl, 'failed');
            setFailed(true);
          }}
          className="relative z-10 max-h-full max-w-full object-contain p-1.5 drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)]"
        />
      ) : (
        <div
          className="relative z-10 flex flex-col items-center justify-center gap-0.5 text-[#667d96] px-1 text-center"
          role="img"
          aria-label={`${weapon.name} artwork unavailable`}
        >
          <ImageOff className={size === 'xs' ? 'w-3.5 h-3.5' : 'w-4 h-4'} aria-hidden="true" />
          {size !== 'xs' && size !== 'sm' && (
            <span className="text-[10px]">Artwork unavailable</span>
          )}
        </div>
      )}
    </div>
  );
}
