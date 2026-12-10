import { describe, it, expect } from 'vitest';
import { calcDamage, makeSnapshot } from '../damageCalc';
import type { MoveData } from '../damageCalc';

const stats = (hp: number, atk: number, def: number, spa: number, spd: number, spe: number) => [
  { name: 'hp', base: hp }, { name: 'attack', base: atk }, { name: 'defense', base: def },
  { name: 'special-attack', base: spa }, { name: 'special-defense', base: spd }, { name: 'speed', base: spe },
];

const maxEV = { hp: 252, atk: 252, def: 0, spa: 252, spd: 0, spe: 252 };
const fullIV = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };

describe('calcDamage', () => {
  const attacker = makeSnapshot('garchomp', ['dragon', 'ground'], stats(108, 130, 95, 80, 85, 102), 'Adamant', maxEV, fullIV);
  const bulky = makeSnapshot('snorlax', ['normal'], stats(160, 110, 65, 65, 110, 30), 'Careful', maxEV, fullIV);

  it('status / zero-power moves deal no damage', () => {
    const protect: MoveData = { name: 'Protect', basePower: 0, type: 'normal', category: 'status' };
    const r = calcDamage(attacker, protect, bulky);
    expect(r.max).toBe(0);
    expect(r.maxPct).toBe(0);
  });

  it('min roll is 85% of max', () => {
    const eq: MoveData = { name: 'Earthquake', basePower: 100, type: 'ground', category: 'physical' };
    const r = calcDamage(attacker, eq, bulky);
    expect(r.min).toBe(Math.floor(r.max * 0.85));
    expect(r.max).toBeGreaterThan(0);
  });

  it('applies STAB (same-type move hits harder)', () => {
    const eqStab: MoveData = { name: 'Earthquake', basePower: 100, type: 'ground', category: 'physical' };
    const eqNoStab: MoveData = { name: 'FakeGroundMove', basePower: 100, type: 'water', category: 'physical' };
    const withStab = calcDamage(attacker, eqStab, bulky).max;
    const without = calcDamage(attacker, eqNoStab, bulky).max;
    expect(withStab).toBeGreaterThan(without);
  });

  it('flags super-effective hits in effectiveness', () => {
    const iceBeam: MoveData = { name: 'Ice Beam', basePower: 90, type: 'ice', category: 'special' };
    // ice vs dragon/ground = 4×
    const r = calcDamage(makeSnapshot('x', ['ice'], stats(80, 80, 80, 130, 80, 80), 'Modest', maxEV, fullIV), iceBeam, attacker);
    expect(r.effectiveness).toBe(4);
  });

  it('reports damage as a % of the defender HP', () => {
    const eq: MoveData = { name: 'Earthquake', basePower: 100, type: 'ground', category: 'physical' };
    const r = calcDamage(attacker, eq, bulky);
    expect(r.maxPct).toBeGreaterThan(0);
    expect(r.maxPct).toBeLessThanOrEqual(100);
  });
});
