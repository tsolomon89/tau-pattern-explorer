import { StatTile } from './StatTile';
import type { CycleAnalysis } from '../../hooks/useCycleAnalysis';
import {
  CANONICAL_BLOCK_COUNT,
  CANONICAL_SIX_COUNT,
  CANONICAL_SEVEN_COUNT,
  CANONICAL_VALUE_SUM_710,
} from '../../constants/cycles';

interface CycleStatsProps {
  analysis: CycleAnalysis;
}

export function CycleStats({ analysis }: CycleStatsProps) {
  const {
    blockCount,
    sixCount,
    sevenCount,
    otherCount,
    sumOfValues,
    sumOfLengths,
    avgLength,
    deviationFromTau,
    isCanonical710,
    matchesBlockCount,
    matchesSixSeven,
    matchesValueSum,
    ladder,
  } = analysis;

  // Length-distribution bar widths (relative to total)
  const total = sumOfLengths || 1;
  const sixWidth = (sixCount * 6 / total) * 100;
  const sevenWidth = (sevenCount * 7 / total) * 100;
  const otherWidth = 100 - sixWidth - sevenWidth;

  const deviationStr = (deviationFromTau >= 0 ? '+' : '') + deviationFromTau.toExponential(3);

  return (
    <div className="stat-grid">
      {/* ─── Hero tile: avg length & τ convergence ─── */}
      <StatTile
        label="Average block length"
        value={avgLength.toFixed(6)}
        variant="hero"
        wide
        footnote={
          <>
            <span className="mono">Δ from τ = {deviationStr}</span>
            <br />
            the transcendental reappears as the mean of its own discretization
          </>
        }
      />

      {/* ─── Block count ─── */}
      <StatTile
        label="Blocks"
        value={blockCount}
        hit={matchesBlockCount}
        hitLabel={`= ${CANONICAL_BLOCK_COUNT}`}
        footnote={
          <>
            target <strong className="mono" style={{ color: 'var(--ink)' }}>{CANONICAL_BLOCK_COUNT}</strong> at length 710
          </>
        }
      />

      {/* ─── Length distribution ─── */}
      <StatTile
        label="Length distribution · 6 vs 7"
        value={
          <span className="mono" style={{ fontSize: '0.6em' }}>
            {sixCount}&nbsp;/&nbsp;{sevenCount}
            {otherCount > 0 && <> / {otherCount}</>}
          </span>
        }
        mono
        hit={matchesSixSeven}
        hitLabel={`= ${CANONICAL_SIX_COUNT} / ${CANONICAL_SEVEN_COUNT}`}
        footnote={
          <>target <strong className="mono" style={{ color: 'var(--ink)' }}>{CANONICAL_SIX_COUNT} / {CANONICAL_SEVEN_COUNT}</strong></>
        }
      >
        <div
          className="length-bar"
          role="img"
          aria-label={`${sixCount} length-6 blocks and ${sevenCount} length-7 blocks`}
        >
          {sixWidth > 0 && <div className="length-bar__six" style={{ width: `${sixWidth}%` }} />}
          {sevenWidth > 0 && <div className="length-bar__seven" style={{ width: `${sevenWidth}%` }} />}
          {otherWidth > 0.1 && <div className="length-bar__other" style={{ width: `${otherWidth}%` }} />}
        </div>
        <div className="length-legend">
          <span><span className="length-legend__swatch length-legend__swatch--six" />len 6</span>
          <span><span className="length-legend__swatch length-legend__swatch--seven" />len 7</span>
        </div>
      </StatTile>

      {/* ─── Sum of values ─── */}
      <StatTile
        label="Σ block values"
        value={sumOfValues.toLocaleString()}
        mono
        hit={matchesValueSum}
        hitLabel={`= ${CANONICAL_VALUE_SUM_710}`}
        footnote={<>target <strong className="mono" style={{ color: 'var(--ink)' }}>{CANONICAL_VALUE_SUM_710}</strong> at length 710</>}
      />

      {/* ─── Nested cycle ladder ─── */}
      <StatTile
        label="Nested cycle ladder"
        value=""
        variant={isCanonical710 ? 'ink' : 'default'}
        wide
      >
        <div className="ladder" style={{ marginTop: '0.2rem' }}>
          {ladder.map((r) => (
            <div
              key={r.length}
              className={[
                'ladder__rung',
                r.reached ? 'ladder__rung--reached' : '',
                r.current ? 'ladder__rung--current' : '',
              ].filter(Boolean).join(' ')}
            >
              <span className="ladder__length">{r.length.toLocaleString()}</span>
              <span>
                {r.blocks.toLocaleString()} blocks
              </span>
              <span className="ladder__ratio">n/τ ≈ {r.nOverTau.toFixed(4)}</span>
            </div>
          ))}
        </div>
      </StatTile>
    </div>
  );
}
