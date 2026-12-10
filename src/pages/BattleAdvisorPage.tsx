import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useTeamStore } from '../store/teamStore';
import type { TeamMember } from '../store/teamStore';
import { searchPokemon, fetchAllPokemonNames } from '../api/pokeapi';
import type { Pokemon } from '../api/pokeapi';
import { Spinner } from '../components/ui/Spinner';
import { TypeBadge } from '../components/ui/TypeBadge';
import { inferOpponent } from '../utils/opponentInference';
import type { InferredOpponent } from '../utils/opponentInference';
import { suggestPick } from '../utils/teamSelector';
import { calcDamage, makeSnapshot, getHP } from '../utils/damageCalc';
import { calcStat } from '../utils/statCalc';

const artwork = (p: Pokemon) =>
  p.sprites.other?.['official-artwork']?.front_default ??
  p.sprites.front_default ??
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${p.id}.png`;

const pretty = (s: string) => s.replace(/-/g, ' ');
const spe = (m: TeamMember) =>
  calcStat(m.pokemon.stats.find(s => s.name === 'speed')?.base ?? 0, m.evs.spe, m.ivs.spe, m.nature, 'spe');

// Best-case damage % our member can deal to an opponent, using plausible competitive moves.
function bestHitPct(member: TeamMember, opp: InferredOpponent): number {
  const atkSnap = makeSnapshot(member.pokemon.name, member.pokemon.types, member.pokemon.stats, member.nature, member.evs, member.ivs);
  const candidate = inferOpponent(member.pokemon).moves;
  let best = 0;
  for (const mv of candidate) {
    if (mv.category === 'status') continue;
    const pct = calcDamage(atkSnap, mv, opp.snapshot).maxPct;
    if (pct > best) best = pct;
  }
  return best;
}

// ── Opponent search box ─────────────────────────────────────────────────
function OpponentSearch({ onAdd, disabled }: { onAdd: (name: string) => Promise<void>; disabled?: boolean }) {
  const [query, setQuery] = useState('');
  const [allNames, setAllNames] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  const loadNames = useCallback(async () => {
    if (allNames.length || loading) return;
    setLoading(true);
    setAllNames(await fetchAllPokemonNames());
    setLoading(false);
  }, [allNames.length, loading]);

  useEffect(() => {
    if (query.length < 2) { setSuggestions([]); return; }
    const q = query.toLowerCase().replace(/\s+/g, '-');
    setSuggestions(allNames.filter(n => n.startsWith(q) || n.includes(q)).slice(0, 8));
  }, [query, allNames]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  async function submit(raw: string) {
    const slug = raw.trim().toLowerCase().replace(/\s+/g, '-');
    if (!slug) return;
    setAdding(true); setError(''); setOpen(false);
    const poke = await searchPokemon(slug);
    setAdding(false);
    if (!poke) { setError(`"${raw}" not found`); return; }
    await onAdd(poke.name);
    setQuery('');
  }

  return (
    <div className="space-y-1">
      <form onSubmit={e => { e.preventDefault(); submit(query); }} className="flex gap-2">
        <div ref={ref} className="relative flex-1">
          <input
            value={query}
            onChange={e => { setQuery(e.target.value); setError(''); setOpen(true); }}
            onFocus={() => { loadNames(); if (query.length >= 2) setOpen(true); }}
            placeholder="Add an opponent Pokémon (e.g. incineroar)"
            disabled={disabled || adding}
            className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition-colors disabled:opacity-50"
          />
          {open && query.length >= 2 && (
            <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-gray-800 border border-gray-600/80 rounded-xl shadow-2xl overflow-hidden animate-fade-in">
              {loading ? (
                <div className="flex items-center gap-2 px-4 py-3 text-gray-500 text-sm"><Spinner size={3} /> Loading…</div>
              ) : suggestions.length ? (
                suggestions.map(n => (
                  <button key={n} type="button" onMouseDown={() => { setQuery(pretty(n)); submit(n); }}
                    className="w-full text-left px-4 py-2.5 text-sm text-gray-200 hover:bg-gray-700 hover:text-white transition-colors capitalize">
                    {pretty(n)}
                  </button>
                ))
              ) : (
                <div className="px-4 py-3 text-xs text-gray-500">No Pokémon matching "{query}"</div>
              )}
            </div>
          )}
        </div>
        <button type="submit" disabled={adding || disabled}
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 rounded-xl text-sm font-bold transition-colors flex items-center gap-2 shrink-0">
          {adding ? <Spinner size={4} /> : 'Add'}
        </button>
      </form>
      {error && <p className="text-red-400 text-sm pl-1">{error}</p>}
    </div>
  );
}

// ── Opponent card ─────────────────────────────────────────────────────────
function OpponentCard({ opp, onRemove, index }: { opp: InferredOpponent; onRemove: () => void; index: number }) {
  return (
    <div className="animate-fade-in stagger bg-gray-800/70 border border-gray-700 rounded-2xl p-3 relative" style={{ ['--i' as string]: index }}>
      <button onClick={onRemove} title="Remove"
        className="absolute top-2 right-2 text-gray-600 hover:text-red-400 transition-colors text-lg leading-none">×</button>
      <div className="flex items-center gap-3">
        <img src={artwork(opp.pokemon)} alt={opp.pokemon.name} className="w-16 h-16 object-contain shrink-0" loading="lazy" />
        <div className="min-w-0">
          <p className="font-bold capitalize truncate">{pretty(opp.pokemon.name)}</p>
          <div className="flex gap-1 mt-1">{opp.pokemon.types.map(t => <TypeBadge key={t} type={t} size="sm" />)}</div>
        </div>
      </div>
      <div className="mt-3 text-xs text-gray-400 space-y-1">
        <p><span className="text-gray-500">Likely set:</span> {opp.nature} · <span className="text-indigo-300">{opp.role}</span></p>
        <p className="text-gray-500">Spe {calcStat(opp.pokemon.stats.find(s => s.name==='speed')?.base ?? 0, opp.evs.spe, opp.ivs.spe, opp.nature,'spe')} · HP {getHP(opp.snapshot)}</p>
        <div className="flex flex-wrap gap-1 pt-1">
          {opp.moves.map(m => (
            <span key={m.name} className="px-1.5 py-0.5 rounded bg-gray-900/70 border border-gray-700 text-[11px] text-gray-300">{m.name}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────
export function BattleAdvisorPage() {
  const { teams, activeTeamId } = useTeamStore();
  const [teamId, setTeamId] = useState<string | null>(activeTeamId ?? teams[0]?.id ?? null);
  const [opponents, setOpponents] = useState<InferredOpponent[]>([]);
  const [bringCount, setBringCount] = useState<3 | 4>(4);

  const team = teams.find(t => t.id === teamId) ?? null;
  const members = useMemo(() => team?.members ?? [], [team]);

  async function addOpponent(name: string) {
    if (opponents.length >= 6 || opponents.some(o => o.pokemon.name === name)) return;
    const poke = await searchPokemon(name);
    if (!poke) return;
    setOpponents(prev => [...prev, inferOpponent(poke)]);
  }
  const removeOpponent = (name: string) => setOpponents(prev => prev.filter(o => o.pokemon.name !== name));

  const picks = useMemo(
    () => (members.length && opponents.length ? suggestPick(members, opponents, bringCount) : []),
    [members, opponents, bringCount],
  );
  const maxScore = Math.max(1, ...picks.map(p => Math.abs(p.score)));

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <header className="mb-6">
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-2">
            <span className="text-indigo-400">⚔</span> Battle Advisor
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Add the Pokémon you expect to face. We infer their likely sets, then recommend which of your team to bring.
          </p>
        </header>

        {/* Team selector */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <label className="text-sm text-gray-400">Your team:</label>
          {teams.length ? (
            <select value={teamId ?? ''} onChange={e => setTeamId(e.target.value)}
              className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-indigo-500 transition-colors">
              {teams.map(t => <option key={t.id} value={t.id}>{t.name} ({t.members.length}/6)</option>)}
            </select>
          ) : (
            <span className="text-sm text-gray-500">No teams yet — build one in the Team Builder first.</span>
          )}
          <div className="flex items-center gap-1 ml-auto">
            <span className="text-xs text-gray-500">Bring:</span>
            {([3, 4] as const).map(n => (
              <button key={n} onClick={() => setBringCount(n)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${bringCount === n ? 'bg-indigo-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'}`}>
                {n}
              </button>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Opponents column */}
          <section>
            <h2 className="text-sm font-bold text-gray-300 mb-3">Opponent ({opponents.length}/6)</h2>
            {opponents.length < 6 && <OpponentSearch onAdd={addOpponent} />}
            {opponents.length === 0 ? (
              <div className="mt-4 h-40 flex items-center justify-center rounded-2xl border-2 border-dashed border-gray-800 text-gray-600 text-sm">
                Add opponents to see recommendations
              </div>
            ) : (
              <div className="mt-4 grid sm:grid-cols-2 gap-3">
                {opponents.map((o, i) => (
                  <OpponentCard key={o.pokemon.name} opp={o} index={i} onRemove={() => removeOpponent(o.pokemon.name)} />
                ))}
              </div>
            )}
          </section>

          {/* Recommendation column */}
          <section>
            <h2 className="text-sm font-bold text-gray-300 mb-3">Recommended lead ({bringCount})</h2>
            {!team || !members.length ? (
              <div className="h-40 flex items-center justify-center rounded-2xl border-2 border-dashed border-gray-800 text-gray-600 text-sm text-center px-4">
                {teams.length ? 'This team has no Pokémon. Add some in the Team Builder.' : 'Create a team first.'}
              </div>
            ) : !opponents.length ? (
              <div className="h-40 flex items-center justify-center rounded-2xl border-2 border-dashed border-gray-800 text-gray-600 text-sm">
                Waiting for opponents…
              </div>
            ) : (
              <div className="space-y-3">
                {picks.map((p, i) => (
                  <div key={p.member.id} className="animate-fade-in stagger bg-gray-800/70 border border-gray-700 rounded-2xl p-3" style={{ ['--i' as string]: i }}>
                    <div className="flex items-center gap-3">
                      <div className="shrink-0 w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center text-sm font-black">{i + 1}</div>
                      <img src={artwork(p.member.pokemon)} alt={p.member.pokemon.name} className="w-14 h-14 object-contain shrink-0" loading="lazy" />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold capitalize truncate">{p.member.nickname || pretty(p.member.pokemon.name)}</p>
                        <p className="text-xs text-gray-500">{p.member.role} · Spe {spe(p.member)}</p>
                      </div>
                    </div>

                    {/* score bar */}
                    <div className="mt-2 h-1.5 rounded-full bg-gray-900 overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-[width] duration-500"
                        style={{ width: `${Math.max(6, (Math.max(0, p.score) / maxScore) * 100)}%` }} />
                    </div>

                    {p.reasons.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {p.reasons.map(r => (
                          <span key={r} className="text-[11px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 capitalize">{r}</span>
                        ))}
                      </div>
                    )}

                    {/* best hit vs each opponent */}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {opponents.map(o => {
                        const pct = bestHitPct(p.member, o);
                        const faster = spe(p.member) > calcStat(o.pokemon.stats.find(s => s.name==='speed')?.base ?? 0, o.evs.spe, o.ivs.spe, o.nature, 'spe');
                        const tone = pct >= 100 ? 'bg-red-500/15 text-red-300 border-red-500/30'
                          : pct >= 50 ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                          : 'bg-gray-700/40 text-gray-400 border-gray-600/40';
                        return (
                          <span key={o.pokemon.name} className={`text-[11px] px-1.5 py-0.5 rounded border ${tone}`} title={`Best-case vs ${pretty(o.pokemon.name)}`}>
                            {faster ? '⚡' : ''}{pretty(o.pokemon.name).split(' ')[0]} {pct}%
                          </span>
                        );
                      })}
                    </div>
                  </div>
                ))}
                <p className="text-[11px] text-gray-600 pt-1">
                  ⚡ = you outspeed · % = best-case damage from a plausible set (max roll, Lv 50). Estimates, not a replacement for a full calc.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
