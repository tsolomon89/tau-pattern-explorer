interface PlaybackStripProps {
  anyPlaying: boolean;
  parentPlaying: boolean;
  childPlayingCount: number;
  tempo: number;
  onPlayAll: () => void;
  onStopAll: () => void;
  onReset: () => void;
}

export function PlaybackStrip({
  anyPlaying,
  parentPlaying,
  childPlayingCount,
  tempo,
  onPlayAll,
  onStopAll,
  onReset,
}: PlaybackStripProps) {
  const statusLabel = anyPlaying
    ? `Live · ${parentPlaying ? 'P' : '·'}${childPlayingCount > 0 ? `+${childPlayingCount}` : ''}`
    : 'Idle';

  return (
    <div className="playback-strip">
      <div className="playback-strip__inner">
        <div className="playback-strip__brand">
          <span className="playback-strip__glyph">τ</span>
          <div>
            <div className="playback-strip__title">Pattern Explorer</div>
            <div className="playback-strip__sub">
              discrete × transcendental · 113 blocks per 710
            </div>
          </div>
        </div>

        <div
          className={`playback-status ${anyPlaying ? 'playback-status--live' : ''}`}
          aria-live="polite"
        >
          <span className="playback-status__dot" />
          <span>{statusLabel}</span>
          <span style={{ marginLeft: '0.6rem', opacity: 0.7 }}>{tempo} bpm</span>
        </div>

        <button
          type="button"
          className="playback-btn playback-btn--primary"
          onClick={onPlayAll}
        >
          ▶ Play all
        </button>
        <button
          type="button"
          className="playback-btn playback-btn--danger"
          onClick={onStopAll}
          disabled={!anyPlaying}
        >
          ■ Stop
        </button>
        <button
          type="button"
          className="playback-btn"
          onClick={onReset}
        >
          ↻ Reset
        </button>
      </div>
    </div>
  );
}
