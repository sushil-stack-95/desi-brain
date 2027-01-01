import type { DiceRollResult } from './types.js';

export type RandomSource = () => number;

export function rollStandardDie(rng: RandomSource = Math.random): DiceRollResult {
  const value = Math.floor(rng() * 6) + 1;
  return {
    kind: 'standard_die',
    value,
    grantsExtraTurn: value === 6,
    label: value === 6 ? 'Chhakka (6)!' : `${value}`,
  };
}

/**
 * Simulates tossing 4 cowrie shells (Kaudi).
 * 0 mouth-up => 8 (Ashta, bonus turn)
 * 4 mouth-up => 4 (Chamma, bonus turn)
 * 1, 2, 3 mouth-up => 1, 2, 3
 */
export function rollKaudi4(rng: RandomSource = Math.random): DiceRollResult {
  const shells = Array.from({ length: 4 }, () => rng() < 0.5);
  const upCount = shells.filter(Boolean).length;
  const value = upCount === 0 ? 8 : upCount;
  const grantsExtraTurn = value === 4 || value === 8;

  let label = `${value}`;
  if (value === 8) label = 'Ashta (8)!';
  else if (value === 4) label = 'Chamma (4)!';

  return {
    kind: 'kaudi_4',
    value,
    shells,
    grantsExtraTurn,
    label,
  };
}
