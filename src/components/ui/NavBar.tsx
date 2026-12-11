import { Link, useLocation } from 'react-router-dom';

const links = [
  { to: '/', label: 'Pokédex' },
  { to: '/team-builder', label: 'Team Builder' },
  { to: '/battle-advisor', label: 'Battle Advisor' },
];

export function NavBar() {
  const { pathname } = useLocation();

  return (
    <nav
      className="sticky top-0 z-50 border-b"
      style={{
        borderColor: 'var(--color-line)',
        background: 'color-mix(in srgb, var(--color-bg) 72%, transparent)',
        backdropFilter: 'blur(14px) saturate(140%)',
      }}
    >
      <div className="max-w-7xl mx-auto px-5 flex items-center gap-7 h-15" style={{ height: '3.75rem' }}>
        {/* logo */}
        <Link to="/" className="flex items-center gap-2.5 group shrink-0">
          <span
            className="grid place-items-center w-7 h-7 rounded-lg text-[13px] font-black transition-transform group-hover:scale-105"
            style={{
              background: 'linear-gradient(135deg, var(--color-accent), #4f46e5)',
              color: '#fff',
              boxShadow: '0 1px 0 0 #ffffff40 inset, 0 4px 12px -4px color-mix(in srgb, var(--color-accent) 60%, transparent)',
            }}
          >
            P
          </span>
          <span className="text-[15px] font-bold tracking-tight" style={{ color: 'var(--color-ink)' }}>
            Poke<span style={{ color: 'var(--color-ink-muted)' }}>Codex</span>
          </span>
        </Link>

        {/* links */}
        <div className="flex items-center gap-0.5">
          {links.map(l => {
            const active = l.to === '/' ? pathname === '/' : pathname.startsWith(l.to);
            return (
              <Link
                key={l.to}
                to={l.to}
                className="relative px-3.5 py-1.5 rounded-lg text-[13px] font-medium transition-colors"
                style={{
                  color: active ? 'var(--color-ink)' : 'var(--color-ink-faint)',
                  background: active ? 'var(--color-surface-2)' : 'transparent',
                }}
                onMouseEnter={e => { if (!active) e.currentTarget.style.color = 'var(--color-ink-muted)'; }}
                onMouseLeave={e => { if (!active) e.currentTarget.style.color = 'var(--color-ink-faint)'; }}
              >
                {l.label}
              </Link>
            );
          })}
        </div>

        <div className="flex-1" />

        <span className="eyebrow hidden sm:block">VGC 2025 · Champions</span>
      </div>
    </nav>
  );
}
