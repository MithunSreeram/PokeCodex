import { describe, it, expect } from 'vitest';
import { getEffectiveness, getDefensiveProfile } from '../typeChart';

describe('getEffectiveness', () => {
  it('single weakness is 2×', () => {
    expect(getEffectiveness('water', ['fire'])).toBe(2);
  });

  it('stacks on dual types to 4×', () => {
    // Ice vs Dragon/Flying (e.g. Dragonite) = 2 × 2
    expect(getEffectiveness('ice', ['dragon', 'flying'])).toBe(4);
  });

  it('resisted is 0.5× and double-resist 0.25×', () => {
    expect(getEffectiveness('fire', ['fire'])).toBe(0.5);
    expect(getEffectiveness('grass', ['fire', 'flying'])).toBe(0.25);
  });

  it('immunity is 0×', () => {
    expect(getEffectiveness('ground', ['flying'])).toBe(0);
    expect(getEffectiveness('normal', ['ghost'])).toBe(0);
  });

  it('neutral when no chart entry', () => {
    expect(getEffectiveness('normal', ['water'])).toBe(1);
  });
});

describe('getDefensiveProfile', () => {
  it('reports only non-neutral matchups', () => {
    const profile = getDefensiveProfile(['steel', 'fairy']); // Mawile-like
    expect(profile.ground).toBe(2);   // steel/fairy weak to ground
    expect(profile.dragon).toBe(0);   // fairy immune to dragon
    expect('water' in profile).toBe(false); // neutral, omitted
  });
});
