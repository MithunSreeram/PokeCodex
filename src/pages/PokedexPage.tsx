import { useState, useEffect, useCallback } from 'react';
import { PokemonCard } from '../components/pokedex/PokemonCard';
import { PokemonDetail } from '../components/pokedex/PokemonDetail';
import { Spinner } from '../components/ui/Spinner';
import { fetchGeneration, searchPokemon } from '../api/pokeapi';
import type { PokemonListItem, Pokemon } from '../api/pokeapi';
import { isChampionsEligible } from '../utils/championsRoster';

const GENERATIONS = [
  { label: 'Gen 1', value: 1 },
  { label: 'Gen 2', value: 2 },
  { label: 'Gen 3', value: 3 },
  { label: 'Gen 4', value: 4 },
  { label: 'Gen 5', value: 5 },
  { label: 'Gen 6', value: 6 },
  { label: 'Gen 7', value: 7 },
  { label: 'Gen 8', value: 8 },
  { label: 'Gen 9', value: 9 },
];

export function PokedexPage() {
  const [list, setList] = useState<PokemonListItem[]>([]);
  const [filtered, setFiltered] = useState<PokemonListItem[]>([]);
  const [query, setQuery] = useState('');
  const [gen, setGen] = useState(1);
  const [championsOnly, setChampionsOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<Pokemon | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadGen = useCallback(async (g: number) => {
    setLoading(true);
    setList([]);
    setFiltered([]);
    try {
      const data = await fetchGeneration(g);
      setList(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadGen(gen); }, [gen, loadGen]);

  useEffect(() => {
    let result = list;
    if (championsOnly) result = result.filter(p => isChampionsEligible(p.name));
    if (query.trim()) {
      const q = query.toLowerCase();
      result = result.filter(p => p.name.includes(q) || String(p.id).includes(q));
    }
    setFiltered(result);
  }, [query, list, championsOnly]);

  async function handleCardClick(item: PokemonListItem) {
    setDetailLoading(true);
    const full = await searchPokemon(item.name);
    setSelected(full);
    setDetailLoading(false);
  }

  return (
    <div className="min-h-screen" style={{ color: 'var(--color-ink)' }}>
      {/* Hero */}
      <div className="relative overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(600px 240px at 50% -40%, color-mix(in srgb, var(--color-accent) 18%, transparent), transparent 70%)' }}
        />
        <div className="relative max-w-7xl mx-auto px-5 pt-14 pb-10 text-center">
          <span className="eyebrow">Competitive dex · VGC 2025 &amp; Champions</span>
          <h1 className="mt-3 text-5xl font-bold tracking-tight" style={{ color: 'var(--color-ink)' }}>
            PokeCodex
          </h1>
          <p className="mt-2 text-[15px]" style={{ color: 'var(--color-ink-muted)' }}>
            A tournament-grade Pokédex — stats, abilities and matchups built for team building.
          </p>
        </div>
      </div>

      {/* Controls */}
      <div
        className="sticky top-14 z-40 px-4 py-3 border-b"
        style={{ borderColor: 'var(--color-line)', background: 'color-mix(in srgb, var(--color-bg) 78%, transparent)', backdropFilter: 'blur(12px)' }}
      >
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search by name or ID..."
            className="flex-1 bg-surface border border-line rounded-xl px-4 py-2 text-sm text-white placeholder-ink-faint focus:outline-none focus:border-accent transition-colors"
          />
          <div className="flex gap-1 flex-wrap items-center">
            {/* Champions filter toggle */}
            <button
              onClick={() => setChampionsOnly(v => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 border ${
                championsOnly
                  ? 'bg-blue-600 border-blue-500 text-white shadow-sm shadow-blue-900/40'
                  : 'bg-surface border-line text-ink-muted hover:text-white'
              }`}
            >
              Champions
            </button>

            <div className="w-px h-5 bg-surface-3 mx-0.5" />

            {GENERATIONS.map(g => (
              <button
                key={g.value}
                onClick={() => { setGen(g.value); setQuery(''); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  gen === g.value
                    ? 'bg-accent text-white'
                    : 'bg-surface text-ink-muted hover:text-white'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        {loading ? (
          <div className="flex flex-col items-center gap-4 py-20">
            <Spinner size={12} />
            <p className="text-ink-faint">Loading Pokémon...</p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 mb-4">
              <p className="text-ink-faint text-sm">{filtered.length} Pokémon</p>
              {championsOnly && (
                <span className="text-xs bg-blue-600/20 text-blue-400 border border-blue-700/40 px-2 py-0.5 rounded-full font-bold">
                  Champions roster
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {filtered.map(p => (
                <PokemonCard key={p.id} pokemon={p} onClick={() => handleCardClick(p)} />
              ))}
            </div>
            {filtered.length === 0 && !loading && (
              <div className="text-center py-20 text-ink-faint">
                {query
                  ? `No Pokémon found for "${query}"`
                  : championsOnly
                    ? 'No Champions-eligible Pokémon in this generation'
                    : 'No Pokémon found'}
              </div>
            )}
          </>
        )}
      </div>

      {/* Detail Modal */}
      {detailLoading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <Spinner size={12} />
        </div>
      )}
      {selected && !detailLoading && (
        <PokemonDetail pokemon={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}
