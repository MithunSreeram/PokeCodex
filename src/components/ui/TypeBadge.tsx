import { TYPE_COLORS } from '../../utils/typeColors';

interface Props {
  type: string;
  size?: 'sm' | 'md';
}

export function TypeBadge({ type, size = 'md' }: Props) {
  const colors = TYPE_COLORS[type] ?? { bg: '#888', text: '#fff' };
  const sizeClass = size === 'sm' ? 'text-[10px] px-2 py-0.5' : 'text-xs px-2.5 py-1';
  return (
    <span
      className={`inline-block rounded-full font-bold uppercase tracking-wider ${sizeClass}`}
      style={{
        background: `color-mix(in srgb, ${colors.bg} 88%, transparent)`,
        color: colors.text,
        boxShadow: `0 1px 0 0 #ffffff33 inset, 0 1px 3px -1px ${colors.bg}aa`,
      }}
    >
      {type}
    </span>
  );
}
