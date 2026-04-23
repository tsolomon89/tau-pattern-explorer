import { InputField } from '../ui/InputField';
import { OSCILLATOR_OPTIONS } from '../../constants/tau';
import { CANONICAL_LENGTH } from '../../constants/cycles';
import type { VoiceParams } from '../../types';

interface VoiceControlsProps {
  params: VoiceParams;
  blockCount: number;
  totalPositions: number;
  onChange: (update: Partial<VoiceParams>) => void;
}

/**
 * Parameter input grid for the parent voice.
 */
export function VoiceControls({ params, blockCount, totalPositions, onChange }: VoiceControlsProps) {
  const containsCanonical = totalPositions >= CANONICAL_LENGTH;

  return (
    <div id="parent-voice-controls">
      <div className="controls-grid">
        <InputField
          label="Starting position (n)"
          type="number"
          value={params.n}
          onChange={(e) => onChange({ n: Number((e.target as HTMLInputElement).value) })}
        />
        <InputField
          label="Sequence length"
          type="number"
          min={1}
          value={params.length}
          onChange={(e) => onChange({ length: Number((e.target as HTMLInputElement).value) })}
        />
        <InputField
          label="Frequency parameter (x)"
          type="number"
          step="0.00001"
          value={params.x}
          onChange={(e) => onChange({ x: Number((e.target as HTMLInputElement).value) })}
        />
        <InputField
          label="Modulation (y)"
          type="number"
          min={1}
          value={params.y}
          onChange={(e) => onChange({ y: Number((e.target as HTMLInputElement).value) })}
        />
        <InputField
          label="Tempo (BPM)"
          type="number"
          min={20}
          max={300}
          value={params.tempo}
          onChange={(e) => onChange({ tempo: Number((e.target as HTMLInputElement).value) })}
        />
        <InputField
          label="Base frequency (Hz)"
          type="number"
          min={20}
          max={2000}
          step="0.01"
          value={params.baseFrequency}
          onChange={(e) => onChange({ baseFrequency: Number((e.target as HTMLInputElement).value) })}
        />
        <InputField
          label="Oscillator"
          type="select"
          value={params.oscillatorType}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) => onChange({ oscillatorType: e.target.value })}
          options={OSCILLATOR_OPTIONS}
        />
      </div>
      <div className="stats-inline">
        <span>Blocks: <strong>{blockCount}</strong></span>
        {containsCanonical && <span className="hit">contains 710-cycle</span>}
      </div>
    </div>
  );
}
