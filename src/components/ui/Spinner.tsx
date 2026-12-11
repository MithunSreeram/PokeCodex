interface Props {
  /** old callers passed Tailwind units (3,4,8); values <= 8 are treated as units and scaled ×4 */
  size?: number;
  className?: string;
}

/** Fixed-size spinner. Inline style avoids Tailwind JIT dropping dynamic `w-${n}` classes. */
export function Spinner({ size = 8, className = '' }: Props) {
  const px = size <= 8 ? size * 4 : size;
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block rounded-full border-[var(--color-line-strong)] border-t-[var(--color-accent)] animate-spin ${className}`}
      style={{ width: px, height: px, borderWidth: Math.max(2, Math.round(px / 8)) }}
    />
  );
}
