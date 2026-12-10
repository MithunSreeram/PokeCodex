import { describe, it, expect } from 'vitest';
import { calcStat, getNatureModifier, clampEV, MAX_TOTAL_EVS } from '../statCalc';
import type { EVSpread } from '../../store/teamStore';

describe('calcStat (Lv 50)', () => {
  it('computes HP with the HP formula', () => {
    // Garchomp base HP 108, 252 EV, 31 IV, Lv 50 → 215 (0 EV would be 183)
    expect(calcStat(108, 252, 31, 'Jolly', 'hp')).toBe(215);
    expect(calcStat(108, 0, 31, 'Jolly', 'hp')).toBe(183);
  });

  it('applies a +nature modifier (×1.1)', () => {
    // Garchomp base Spe 102, 252 EV, 31 IV, Jolly (+Spe) → 169
    expect(calcStat(102, 252, 31, 'Jolly', 'spe')).toBe(169);
  });

  it('applies a -nature modifier (×0.9)', () => {
    const neutral = calcStat(100, 0, 31, 'Hardy', 'atk');
    const lowered = calcStat(100, 0, 31, 'Bold', 'atk'); // Bold lowers Atk
    expect(lowered).toBeLessThan(neutral);
  });

  it('is neutral when nature neither boosts nor lowers', () => {
    expect(getNatureModifier('Hardy', 'spe')).toBe(1);
    expect(getNatureModifier('Jolly', 'spe')).toBe(1.1);
    expect(getNatureModifier('Jolly', 'spa')).toBe(0.9);
  });
});

describe('clampEV', () => {
  const zero: EVSpread = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };

  it('caps a single stat at 252', () => {
    expect(clampEV(zero, 'atk', 300).atk).toBe(252);
  });

  it('never exceeds the 510 total budget', () => {
    let evs: EVSpread = { ...zero, hp: 252, atk: 252 }; // 504 used
    evs = clampEV(evs, 'spe', 252); // only 6 left
    const total = Object.values(evs).reduce((a, b) => a + b, 0);
    expect(total).toBeLessThanOrEqual(MAX_TOTAL_EVS);
    expect(evs.spe).toBe(6);
  });

  it('floors negative input at 0', () => {
    expect(clampEV({ ...zero, atk: 100 }, 'atk', -20).atk).toBe(0);
  });
});
