import { formatRivenStat } from '../data/rivenPools';
import type { OptimizedBuild, Weapon } from '../types/warframe';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function exportBuildAsPng(weapon: Weapon, build: OptimizedBuild, enemyLabel: string): void {
  const width = 1440;
  const height = 840;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Deep Arsenal background
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#070b12');
  bg.addColorStop(0.55, '#0c1522');
  bg.addColorStop(1, '#09101a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle blueprint grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.05)';
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Frame border
  ctx.strokeStyle = '#1e334d';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  // Header
  ctx.fillStyle = '#38bdf8';
  ctx.font = '600 16px sans-serif';
  ctx.fillText('WARFRAME RIVEN LAB  ·  ARSENAL BUILD SHEET', 56, 70);

  ctx.fillStyle = '#eef4fb';
  ctx.font = '700 46px sans-serif';
  ctx.fillText(weapon.name.toUpperCase(), 56, 124);

  ctx.fillStyle = '#8ea4bc';
  ctx.font = '500 18px sans-serif';
  ctx.fillText(
    `${build.name}  ·  Objective: ${build.objective.replace('_', ' ').toUpperCase()}  ·  Target: ${enemyLabel}  ·  Disposition ${weapon.disposition.toFixed(2)}`,
    56,
    158
  );

  // Capacity & Forma pill right side
  ctx.textAlign = 'right';
  ctx.fillStyle = '#d4af37';
  ctx.font = '700 26px monospace';
  ctx.fillText(`${build.totalCapacityUsed} / ${build.capacityLimit} CAP`, width - 56, 112);
  ctx.fillStyle = '#94adc9';
  ctx.font = '600 17px monospace';
  ctx.fillText(`${build.formaRequired} FORMA REQUIRED`, width - 56, 142);
  ctx.textAlign = 'left';

  // Left stats column
  roundRect(ctx, 56, 195, 340, 560, 8);
  ctx.fillStyle = 'rgba(13, 21, 32, 0.94)';
  ctx.fill();
  ctx.strokeStyle = '#1f344d';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const bd = build.breakdown;
  const statRows: Array<[string, string, string?]> = [
    ['Total Effective DPS', Math.round(bd.totalEffectiveDps).toLocaleString(), '#38bdf8'],
    ['Burst DPS (Effective)', Math.round(bd.burstDpsEffective).toLocaleString()],
    ['Sustained DPS', Math.round(bd.sustainedDpsEffective).toLocaleString()],
    ['Status DoT DPS', Math.round(bd.statusDotDpsEffective).toLocaleString(), '#e2c567'],
    ['Single Shot Effective', Math.round(bd.singleShotEffective).toLocaleString()],
    ['Critical Chance', `${(bd.critChance * 100).toFixed(1)}%`],
    ['Critical Multiplier', `${bd.critMultiplier.toFixed(2)}×`],
    ['Status Chance / Pellet', `${(bd.statusChancePerPellet * 100).toFixed(1)}%`],
    ['Multishot', `${bd.multishot.toFixed(2)}`],
    ['Fire Rate / Speed', `${bd.fireRate.toFixed(2)}`],
    ['Est. Time to Kill', `${bd.estimatedTtkSeconds.toFixed(2)}s`, '#4ade80'],
  ];

  ctx.fillStyle = '#9cb3cc';
  ctx.font = '600 15px sans-serif';
  ctx.fillText('OPTIMIZED TELEMETRY', 82, 232);

  statRows.forEach(([label, val, color], i) => {
    const y = 276 + i * 42;
    ctx.fillStyle = '#8aa1b8';
    ctx.font = '500 15px sans-serif';
    ctx.fillText(label, 82, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = color ?? '#e6eef7';
    ctx.font = '700 17px monospace';
    ctx.fillText(val, 370, y);
    ctx.textAlign = 'left';
    if (i < statRows.length - 1) {
      ctx.strokeStyle = 'rgba(30, 49, 72, 0.7)';
      ctx.beginPath();
      ctx.moveTo(82, y + 14);
      ctx.lineTo(370, y + 14);
      ctx.stroke();
    }
  });

  // 8 Mod Grid (4 cols x 2 rows)
  const startX = 430;
  const startY = 195;
  const cardW = 220;
  const cardH = 266;
  const gap = 22;

  build.slots.slice(0, 8).forEach((slot, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const x = startX + col * (cardW + gap);
    const y = startY + row * (cardH + gap);

    roundRect(ctx, x, y, cardW, cardH, 6);
    if (slot.isRiven && slot.riven) {
      ctx.fillStyle = '#1b122b';
      ctx.fill();
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#c084fc';
      ctx.font = '700 13px sans-serif';
      ctx.fillText('RIVEN MOD (LOCKED)', x + 16, y + 28);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#e9d5ff';
      ctx.font = '700 14px monospace';
      ctx.fillText(`${slot.effectiveDrain}`, x + cardW - 16, y + 28);
      ctx.textAlign = 'left';

      ctx.fillStyle = '#f3e8ff';
      ctx.font = '700 18px sans-serif';
      ctx.fillText((slot.riven.rivenName ?? slot.riven.weaponName).slice(0, 20), x + 16, y + 66);

      slot.riven.positives.forEach((p, pi) => {
        ctx.fillStyle = '#d8b4fe';
        ctx.font = '600 13px monospace';
        ctx.fillText(formatRivenStat(p).slice(0, 25), x + 16, y + 108 + pi * 26);
      });
      if (slot.riven.negative) {
        ctx.fillStyle = '#fca5a5';
        ctx.font = '600 13px monospace';
        ctx.fillText(formatRivenStat(slot.riven.negative).slice(0, 25), x + 16, y + 196);
      }

      ctx.fillStyle = '#a855f7';
      ctx.font = '500 12px monospace';
      ctx.fillText(`RANK ${slot.riven.rank}/${slot.riven.maxRank} · ${slot.riven.polarity.toUpperCase()}`, x + 16, y + cardH - 18);
    } else if (slot.mod) {
      const m = slot.mod;
      const borderColor =
        m.rarity === 'Primed' || m.rarity === 'Rare'
          ? '#c8a852'
          : m.rarity === 'Galvanized'
          ? '#5fa6d6'
          : m.rarity === 'Corrupted'
          ? '#c0824f'
          : '#7d93a8';
      ctx.fillStyle = '#141b25';
      ctx.fill();
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = borderColor;
      ctx.font = '700 12px sans-serif';
      ctx.fillText(m.rarity.toUpperCase(), x + 16, y + 28);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#e6eef7';
      ctx.font = '700 14px monospace';
      ctx.fillText(`${slot.effectiveDrain}`, x + cardW - 16, y + 28);
      ctx.textAlign = 'left';

      ctx.fillStyle = '#edf3fa';
      ctx.font = '700 17px sans-serif';
      ctx.fillText(m.name.slice(0, 20), x + 16, y + 72);
      if (m.name.length > 20) {
        ctx.fillText(m.name.slice(20, 38), x + 16, y + 94);
      }

      ctx.fillStyle = '#9bb2c9';
      ctx.font = '500 13px sans-serif';
      const words = m.description.split(' ');
      let line = '';
      let ly = 132;
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (test.length > 26) {
          ctx.fillText(line, x + 16, y + ly);
          line = word;
          ly += 20;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, x + 16, y + ly);

      ctx.fillStyle = '#7e97b0';
      ctx.font = '500 12px monospace';
      ctx.fillText(`RANK ${slot.rank ?? m.maxRank}/${m.maxRank} · ${m.polarity.toUpperCase()}`, x + 16, y + cardH - 18);
    }
  });

  // Footer
  ctx.fillStyle = '#68829d';
  ctx.font = '500 14px sans-serif';
  ctx.fillText(
    'Calculated deterministically via Warframe Riven Lab  ·  Theoretical pre-attenuation figures  ·  wiki.warframe.com baseline',
    56,
    height - 46
  );

  const link = document.createElement('a');
  link.download = `${weapon.id}-riven-build.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function exportBuildAsJson(weapon: Weapon, build: OptimizedBuild): void {
  const payload = {
    app: 'Warframe Riven Lab',
    exportedAt: new Date().toISOString(),
    weapon: { id: weapon.id, name: weapon.name, disposition: weapon.disposition },
    build: {
      name: build.name,
      objective: build.objective,
      formaRequired: build.formaRequired,
      capacityUsed: build.totalCapacityUsed,
      slots: build.slots.map((s) =>
        s.isRiven && s.riven
          ? { slot: s.slotIndex + 1, type: 'Riven', riven: s.riven }
          : { slot: s.slotIndex + 1, type: 'Mod', modId: s.mod?.id, modName: s.mod?.name, rank: s.rank }
      ),
      summary: {
        totalEffectiveDps: Math.round(build.breakdown.totalEffectiveDps),
        burstDpsEffective: Math.round(build.breakdown.burstDpsEffective),
        singleShotEffective: Math.round(build.breakdown.singleShotEffective),
        critChance: build.breakdown.critChance,
        critMultiplier: build.breakdown.critMultiplier,
        statusChance: build.breakdown.statusChancePerPellet,
      },
    },
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = `${weapon.id}-build.json`;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
}

export function createShareableBuildUrl(weaponId: string, objective: string, modIds: string[]): string {
  const data = JSON.stringify({ w: weaponId, o: objective, m: modIds });
  const encoded = btoa(unescape(encodeURIComponent(data)));
  const url = `${window.location.origin}${window.location.pathname}#build=${encoded}`;
  return url;
}
