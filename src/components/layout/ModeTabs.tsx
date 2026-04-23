export type AppMode = 'explore' | 'listen';

interface ModeTabsProps {
  mode: AppMode;
  onChange: (mode: AppMode) => void;
}

export function ModeTabs({ mode, onChange }: ModeTabsProps) {
  return (
    <nav className="mode-tabs" role="tablist" aria-label="App mode">
      <button
        role="tab"
        aria-selected={mode === 'explore'}
        className={`mode-tab ${mode === 'explore' ? 'mode-tab--active' : ''}`}
        onClick={() => onChange('explore')}
      >
        <span className="mode-tab__num">01 /</span>
        <span>Explore</span>
      </button>
      <button
        role="tab"
        aria-selected={mode === 'listen'}
        className={`mode-tab ${mode === 'listen' ? 'mode-tab--active' : ''}`}
        onClick={() => onChange('listen')}
      >
        <span className="mode-tab__num">02 /</span>
        <span>Listen</span>
      </button>
    </nav>
  );
}
