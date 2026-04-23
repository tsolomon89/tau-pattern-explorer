import { useMemo } from 'react';
import type { Block } from '../../types';
import type { PhaseBreak } from '../../hooks/useCycleAnalysis';
import { BASE_PATTERN, PHASE_BREAKS } from '../../constants/cycles';

interface PhaseRibbonProps {
  sequence: Block[];
  phaseBreaks: PhaseBreak[];
  currentIndex?: number;
}

const RIBBON_HEIGHT = 56;
const MAX_BLOCKS_RENDERED = 1500;

export function PhaseRibbon({ sequence, phaseBreaks, currentIndex }: PhaseRibbonProps) {
  // Cap render for huge sequences — still shows structure without killing the DOM.
  const slice = sequence.slice(0, MAX_BLOCKS_RENDERED);
  const truncated = sequence.length > MAX_BLOCKS_RENDERED;

  const totalLen = useMemo(
    () => slice.reduce((s, b) => s + b.length, 0) || 1,
    [slice],
  );

  // Precompute segment x-positions (proportional to block.length)
  const segments = useMemo(() => {
    const out: { x: number; w: number; block: Block; idx: number }[] = [];
    let acc = 0;
    slice.forEach((b, idx) => {
      const w = (b.length / totalLen) * 100;
      out.push({ x: acc, w, block: b, idx });
      acc += w;
    });
    return out;
  }, [slice, totalLen]);

  const findSegmentStart = (blockId: number) =>
    segments.find((s) => s.idx === blockId)?.x ?? null;

  const findSegmentEnd = (blockId: number) => {
    const s = segments.find((x) => x.idx === blockId);
    return s ? s.x + s.w : null;
  };

  return (
    <div className="ribbon-wrap">
      <div className="ribbon-wrap__legend">
        <div className="length-legend">
          <span><span className="length-legend__swatch length-legend__swatch--six" />length 6</span>
          <span><span className="length-legend__swatch length-legend__swatch--seven" />length 7</span>
        </div>
        <div
          className="mono"
          style={{ fontSize: '0.72rem', color: 'var(--ash)', letterSpacing: '0.12em', textTransform: 'uppercase' }}
        >
          {sequence.length} blocks{truncated && ` · first ${MAX_BLOCKS_RENDERED} shown`}
        </div>
      </div>

      <svg
        viewBox={`0 0 100 ${RIBBON_HEIGHT}`}
        preserveAspectRatio="none"
        className="ribbon-svg"
        aria-label="Phase-pattern ribbon of block lengths"
      >
        {/* Block segments */}
        {segments.map(({ x, w, block, idx }) => {
          const fill =
            block.length === 6 ? 'var(--blue)' :
            block.length === 7 ? 'var(--red)'  :
            'var(--ash)';
          const isCurrent = currentIndex === idx;
          return (
            <rect
              key={idx}
              x={x}
              y={4}
              width={Math.max(w, 0.05)}
              height={RIBBON_HEIGHT - 8}
              fill={fill}
              stroke={isCurrent ? 'var(--yellow)' : 'none'}
              strokeWidth={isCurrent ? 1.5 : 0}
              vectorEffect="non-scaling-stroke"
            />
          );
        })}

        {/* Phase-break bands (yellow overlay + border) */}
        {phaseBreaks.filter((pb) => pb.visible).map((pb) => {
          const xFrom = findSegmentStart(pb.from);
          const xTo = findSegmentEnd(pb.to);
          if (xFrom == null || xTo == null) return null;
          return (
            <g key={pb.from} className="ribbon-marker">
              <rect
                x={xFrom}
                y={0}
                width={xTo - xFrom}
                height={RIBBON_HEIGHT}
                fill="var(--yellow)"
                fillOpacity={0.35}
              />
              <rect
                x={xFrom}
                y={0}
                width={xTo - xFrom}
                height={RIBBON_HEIGHT}
                fill="none"
                stroke="var(--ink)"
                strokeWidth={1.4}
                vectorEffect="non-scaling-stroke"
                strokeDasharray="3 2"
              />
            </g>
          );
        })}
      </svg>

      {/* Phase-break labels */}
      <div
        style={{
          position: 'relative',
          height: '1.4rem',
          marginTop: '0.3rem',
        }}
      >
        {phaseBreaks.filter((pb) => pb.visible).map((pb) => {
          const xFrom = findSegmentStart(pb.from);
          if (xFrom == null) return null;
          return (
            <span
              key={pb.from}
              className="mono"
              style={{
                position: 'absolute',
                left: `calc(${xFrom}% )`,
                fontSize: '0.66rem',
                color: 'var(--ink)',
                background: 'var(--yellow)',
                padding: '0.1rem 0.4rem',
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap',
                transform: 'translateX(-2px)',
              }}
            >
              ▼ {pb.label} · blocks {pb.from}–{pb.to}
            </span>
          );
        })}
      </div>

      {/* Canonical base-pattern annotation */}
      <div className="ribbon-pattern">
        base pattern <strong>{BASE_PATTERN.join(' ')}</strong>
        {' · '}
        repeats every {BASE_PATTERN.reduce((a, b) => a + b, 0)} numbers
        {' · '}
        interrupted twice per 710-cycle with extra {'{7 6 6 6}'} groups
        {(!phaseBreaks[0]?.visible || !phaseBreaks[1]?.visible) && (
          <> · extend length past block {PHASE_BREAKS[1].to} to see both breaks</>
        )}
      </div>
    </div>
  );
}
