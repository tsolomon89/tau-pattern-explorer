interface VoicePanelProps {
  id: string;
  title: string;
  playing: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

/**
 * Generic voice panel wrapper with play/stop button chrome.
 * Used for both parent and child voices.
 */
export function VoicePanel({ id, title, playing, onToggle, children }: VoicePanelProps) {
  return (
    <div id={`voice-panel-${id}`} className="voice-panel" data-voice={id}>
      <div className="voice-panel__header">
        <h2 className="voice-panel__title">{title}</h2>
        <button
          type="button"
          id={`voice-toggle-${id}`}
          onClick={onToggle}
          className={`voice-panel__toggle ${playing ? 'voice-panel__toggle--playing' : 'voice-panel__toggle--stopped'}`}
        >
          {playing ? '■ Stop' : '▶ Play'}
        </button>
      </div>
      {children}
    </div>
  );
}
