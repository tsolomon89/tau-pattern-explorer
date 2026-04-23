import type { ReactNode } from 'react';

interface StatTileProps {
  label: string;
  value: ReactNode;
  footnote?: ReactNode;
  hit?: boolean;        // true when the user's parameters hit a canonical landmark
  hitLabel?: string;
  variant?: 'default' | 'hero' | 'ink';
  wide?: boolean;
  mono?: boolean;       // render value in mono instead of display font
  children?: ReactNode; // slot for custom content (e.g. bars, ladders)
}

export function StatTile({
  label,
  value,
  footnote,
  hit = false,
  hitLabel = 'Canonical · landmark',
  variant = 'default',
  wide = false,
  mono = false,
  children,
}: StatTileProps) {
  const cls = [
    'stat-tile',
    wide ? 'stat-tile--wide' : '',
    variant === 'hero' ? 'stat-tile--hero' : '',
    variant === 'ink' ? 'stat-tile--ink' : '',
  ].filter(Boolean).join(' ');

  return (
    <div className={cls}>
      <div>
        <div className="stat-tile__label">{label}</div>
        <div className={`stat-tile__value ${mono ? 'stat-tile__value--mono' : ''}`}>{value}</div>
        {children}
      </div>
      <div>
        {footnote && <div className="stat-tile__footnote">{footnote}</div>}
        {hit && <span className="stat-tile__hit">◆ {hitLabel}</span>}
      </div>
    </div>
  );
}
