import { freqToNote } from '../../utils/tau-math';
import type { Voice, ScalingFlags } from '../../types';

interface ChildVoiceCardProps {
  voice: Voice;
  index: number;
  scaling: ScalingFlags;
}

/**
 * Summary card for a single child voice showing its derived parameters.
 */
export function ChildVoiceCard({ voice, scaling }: ChildVoiceCardProps) {
  const entries: Array<[string, string]> = [
    ['x', voice.x.toFixed(6)],
    ['y', String(voice.y)],
    ['base f', `${voice.baseFrequency.toFixed(2)} Hz (${freqToNote(voice.baseFrequency)})`],
  ];
  if (scaling.bpm) entries.push(['tempo', `${voice.tempo.toFixed(1)} bpm`]);
  if (scaling.length) entries.push(['length', String(voice.length)]);
  entries.push(['blocks', String(voice.sequence.length)]);
  if (voice.type === 'B' && voice.zFactors.length > 0) {
    entries.push(['z-factors', `[${voice.zFactors.join(', ')}]`]);
  }

  return (
    <div
      id={`child-card-${voice.id}`}
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
        gap: '0.9rem',
      }}
    >
      {entries.map(([label, value]) => (
        <div key={label} className="value-badge">
          <span className="value-badge__label">{label}</span>
          {value}
        </div>
      ))}
    </div>
  );
}
