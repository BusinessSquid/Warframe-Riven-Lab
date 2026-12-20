import type { Riven, Weapon } from '../types/warframe';
import { RivenWorkflowPanel } from './RivenWorkflowPanel';

export function RivenAnalyzerView({
  weapon,
  weapons,
  currentRiven,
  onWeaponChange,
  onConfirmRiven,
  onSaveFavoriteRiven,
  onAddToComparison,
}: {
  weapon: Weapon | null;
  weapons: Weapon[];
  currentRiven: Riven | null;
  onWeaponChange: (weaponId: string) => void;
  onConfirmRiven: (riven: Riven, jumpToOptimizer?: boolean) => void;
  onSaveFavoriteRiven: (riven: Riven) => void;
  onAddToComparison: (riven: Riven) => void;
}) {
  return (
    <RivenWorkflowPanel
      step="input"
      weapon={weapon}
      weapons={weapons}
      currentRiven={currentRiven}
      onStepChange={() => {}}
      onWeaponChange={onWeaponChange}
      onConfirmRiven={onConfirmRiven}
      onOptimizeWithoutRiven={() => {}}
      onLoadExampleRiven={(r) => onConfirmRiven(r, true)}
      onSaveFavoriteRiven={onSaveFavoriteRiven}
      onAddToComparison={onAddToComparison}
    />
  );
}
