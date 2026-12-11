import type { PokemonListItem } from '../../api/pokeapi';
import { TypeBadge } from '../ui/TypeBadge';
import { TYPE_COLORS } from '../../utils/typeColors';

interface Props {
  pokemon: PokemonListItem;
  onClick: () => void;
}

export function PokemonCard({ pokemon, onClick }: Props) {
  const primaryColor = TYPE_COLORS[pokemon.types[0]]?.bg ?? '#555';

  return (
    <button
      onClick={onClick}
      className="group relative flex flex-col items-center gap-2.5 w-full rounded-2xl p-4 cursor-pointer transition-all duration-200 hover:-translate-y-1"
      style={{
        background: 'var(--color-surface)',
        border: '1px solid var(--color-line)',
        boxShadow: '0 1px 0 0 #ffffff08 inset',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = `color-mix(in srgb, ${primaryColor} 55%, transparent)`;
        e.currentTarget.style.boxShadow = `0 1px 0 0 #ffffff12 inset, 0 10px 30px -14px ${primaryColor}, 0 0 0 1px color-mix(in srgb, ${primaryColor} 30%, transparent)`;
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = 'var(--color-line)';
        e.currentTarget.style.boxShadow = '0 1px 0 0 #ffffff08 inset';
      }}
    >
      <span className="absolute top-2.5 right-3 text-[11px] font-mono" style={{ color: 'var(--color-ink-faint)' }}>
        #{String(pokemon.id).padStart(4, '0')}
      </span>

      <div
        className="w-24 h-24 rounded-2xl flex items-center justify-center transition-transform duration-200 group-hover:scale-105"
        style={{ background: `radial-gradient(circle at 50% 35%, ${primaryColor}2e, ${primaryColor}10 70%, transparent)` }}
      >
        {pokemon.sprite ? (
          <img
            src={pokemon.sprite}
            alt={pokemon.name}
            className="w-20 h-20 object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.45)]"
            loading="lazy"
          />
        ) : (
          <div className="w-20 h-20 rounded-full grid place-items-center text-3xl" style={{ background: 'var(--color-surface-3)', color: 'var(--color-ink-faint)' }}>?</div>
        )}
      </div>

      <span className="font-semibold capitalize text-sm" style={{ color: 'var(--color-ink)' }}>
        {pokemon.name.replace(/-/g, ' ')}
      </span>

      <div className="flex gap-1 flex-wrap justify-center">
        {pokemon.types.map(t => <TypeBadge key={t} type={t} size="sm" />)}
      </div>
    </button>
  );
}
