import { ValueBadge } from '../ui/ValueBadge';
import { calcVal, calcTypeB, valToFreq } from '../../utils/tau-math';
import { TAU } from '../../constants/tau';
import type { Voice } from '../../types';

interface RealTimeDisplayProps {
  voice: Voice;
}

/**
 * Live readout of current position, block, value, frequency, and decimal breakdowns.
 */
export function RealTimeDisplay({ voice }: RealTimeDisplayProps) {
  const { x, y, currentPosition, currentIndex, sequence, baseFrequency, type, zFactors } = voice;
  const block = sequence[currentIndex];

  const val =
    type === 'B' && zFactors?.length
      ? calcTypeB(currentPosition, x, y, zFactors).integer
      : block?.value;

  const freq = val != null ? valToFreq(val, y, baseFrequency) : null;
  const cv = calcVal(currentPosition, x, y);

  return (
    <div id={`realtime-${voice.id}`} className="realtime-display">
      <h3>Live readout</h3>
      <div className="realtime-display__grid">
        <ValueBadge label="Position" value={currentPosition} />
        <ValueBadge label="Block" value={currentIndex + 1} />
        <ValueBadge label="Value" value={val ?? 'N/A'} />
        {freq && <ValueBadge label="Frequency" value={`${freq.toFixed(1)} Hz`} />}
        <ValueBadge label="n · x / τ" value={(currentPosition * x / TAU).toFixed(6)} />
        <ValueBadge label="Decimal" value={cv.decimal.toFixed(6)} />
        {type === 'B' && zFactors && zFactors.map((z, i) => (
          <ValueBadge
            key={i}
            label={`Decimal × 10^${z}`}
            value={(cv.decimal * Math.pow(10, z)).toFixed(3)}
          />
        ))}
      </div>
    </div>
  );
}
