import { InputField } from '../ui/InputField';
import { Checkbox } from '../ui/Checkbox';
import type { ChildConfig, ScalingFlags } from '../../types';

interface ChildSettingsProps {
  config: ChildConfig;
  scaling: ScalingFlags;
  onConfigChange: (update: Partial<ChildConfig>) => void;
  onScalingChange: (update: Partial<ScalingFlags> | ScalingFlags) => void;
}

/**
 * Child voice configuration panel: type, count, scale/z-factor, and scaling toggles.
 */
export function ChildSettings({ config, scaling, onConfigChange, onScalingChange }: ChildSettingsProps) {
  const allChecked = Object.values(scaling).every(Boolean);

  return (
    <div id="child-settings" className="card" style={{ marginBottom: '2rem' }}>
      <div className="card__head">
        <h2 className="card__title">Child voices</h2>
      </div>
      <div className="controls-grid">
        <InputField
          label="Child type"
          type="select"
          value={config.childType}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
            onConfigChange({ childType: e.target.value as 'A' | 'B' })
          }
          options={[
            { value: 'A', label: 'Type A · frequency division' },
            { value: 'B', label: 'Type B · remainder scaling' },
          ]}
        />
        <InputField
          label="Number of child voices"
          type="number"
          min={0}
          max={10}
          value={config.childCount}
          onChange={(e) => onConfigChange({ childCount: Number((e.target as HTMLInputElement).value) })}
        />

        {config.childType === 'A' ? (
          <InputField
            label="Scale factor"
            type="number"
            min={2}
            value={config.scaleFactor}
            onChange={(e) => onConfigChange({ scaleFactor: Number((e.target as HTMLInputElement).value) })}
          />
        ) : (
          <>
            <InputField
              label="Z factor"
              type="number"
              min={1}
              value={config.zFactor}
              onChange={(e) => onConfigChange({ zFactor: Number((e.target as HTMLInputElement).value) })}
            />
            <InputField
              label="Z levels"
              type="number"
              min={1}
              max={5}
              value={config.zLevels}
              onChange={(e) => onConfigChange({ zLevels: Number((e.target as HTMLInputElement).value) })}
            />
          </>
        )}
      </div>

      <div style={{ marginTop: '1.2rem' }}>
        <div className="input-label" style={{ marginBottom: '0.4rem' }}>Child scaling</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem' }}>
          <Checkbox
            id="scaling-all"
            label="All"
            checked={allChecked}
            onChange={() => {
              const next = !allChecked;
              onScalingChange({ frequency: next, bpm: next, length: next });
            }}
          />
          <Checkbox
            id="scaling-frequency"
            label="Frequency"
            checked={scaling.frequency}
            onChange={() => onScalingChange({ frequency: !scaling.frequency })}
          />
          <Checkbox
            id="scaling-tempo"
            label="Tempo"
            checked={scaling.bpm}
            onChange={() => onScalingChange({ bpm: !scaling.bpm })}
          />
          <Checkbox
            id="scaling-length"
            label="Length"
            checked={scaling.length}
            onChange={() => onScalingChange({ length: !scaling.length })}
          />
        </div>
      </div>
    </div>
  );
}
