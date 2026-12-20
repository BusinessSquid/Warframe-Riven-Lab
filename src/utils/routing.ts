import type { AppRoute } from '../types/warframe';

export type TopSection = 'riven-lab' | 'compare' | 'database' | 'saved' | 'settings';

export type RivenLabSubRoute =
  | 'optimizer'
  | 'recommended-rivens'
  | 'riven-analyzer'
  | 'reroll-assistant'
  | 'enemy-simulator'
  | 'damage-calculator';

export const ROUTE_TO_HASH: Record<AppRoute, string> = {
  optimizer: '#riven-lab/optimizer',
  'recommended-rivens': '#riven-lab/recommendations',
  'riven-analyzer': '#riven-lab/scan',
  'reroll-assistant': '#riven-lab/reroll',
  'enemy-simulator': '#riven-lab/enemies',
  'damage-calculator': '#riven-lab/formulas',
  'riven-comparison': '#compare',
  'weapon-database': '#database',
  'build-database': '#saved',
  settings: '#settings',
};

const HASH_TO_ROUTE: Record<string, AppRoute> = {
  '': 'optimizer',
  '#': 'optimizer',
  '#riven-lab': 'optimizer',
  '#riven-lab/optimizer': 'optimizer',
  '#optimizer': 'optimizer',
  '#riven-lab/recommendations': 'recommended-rivens',
  '#recommendations': 'recommended-rivens',
  '#riven-lab/scan': 'riven-analyzer',
  '#scan': 'riven-analyzer',
  '#riven-lab/reroll': 'reroll-assistant',
  '#reroll': 'reroll-assistant',
  '#riven-lab/enemies': 'enemy-simulator',
  '#enemies': 'enemy-simulator',
  '#riven-lab/formulas': 'damage-calculator',
  '#formulas': 'damage-calculator',
  '#compare': 'riven-comparison',
  '#riven-comparison': 'riven-comparison',
  '#database': 'weapon-database',
  '#weapon-database': 'weapon-database',
  '#saved': 'build-database',
  '#build-database': 'build-database',
  '#settings': 'settings',
};

export function parseRouteFromHash(hash: string): AppRoute {
  const clean = (hash || '').split('?')[0].toLowerCase().trim();
  if (clean.startsWith('#build=')) {
    return 'optimizer';
  }
  return HASH_TO_ROUTE[clean] ?? 'optimizer';
}

export function getHashForRoute(route: AppRoute): string {
  return ROUTE_TO_HASH[route] ?? '#riven-lab/optimizer';
}

export function getTopSection(route: AppRoute): TopSection {
  if (route === 'riven-comparison') return 'compare';
  if (route === 'weapon-database') return 'database';
  if (route === 'build-database') return 'saved';
  if (route === 'settings') return 'settings';
  return 'riven-lab';
}

export function isRivenLabRoute(route: AppRoute): route is RivenLabSubRoute {
  return getTopSection(route) === 'riven-lab';
}
