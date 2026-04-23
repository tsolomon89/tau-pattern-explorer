interface ValueBadgeProps {
  label: string;
  value: string | number;
}

/**
 * Small display chip showing a label / value pair in the Bauhaus system.
 * `bg` prop retained as optional for backwards compatibility but ignored —
 * colors are driven by the surrounding `.realtime-display__grid` container.
 */
export function ValueBadge({ label, value }: ValueBadgeProps) {
  return (
    <div className="value-badge">
      <span className="value-badge__label">{label}</span>
      {value}
    </div>
  );
}
