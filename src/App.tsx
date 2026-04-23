import { useState, useMemo } from 'react';
import { useVoiceEngine } from './hooks/useVoiceEngine';
import { useNoteTracker } from './hooks/useNoteTracker';
import { useCycleAnalysis } from './hooks/useCycleAnalysis';
import { PlaybackStrip } from './components/layout/PlaybackStrip';
import { ModeTabs, type AppMode } from './components/layout/ModeTabs';
import { CycleStats } from './components/analysis/CycleStats';
import { PhaseRibbon } from './components/analysis/PhaseRibbon';
import { VoicePanel } from './components/voice/VoicePanel';
import { VoiceControls } from './components/voice/VoiceControls';
import { ChildSettings } from './components/voice/ChildSettings';
import { ChildVoiceCard } from './components/voice/ChildVoiceCard';
import { RealTimeDisplay } from './components/voice/RealTimeDisplay';
import { SequenceTable } from './components/data/SequenceTable';
import { CircleOfFifths } from './components/visualizer/CircleOfFifths';
import { TAU } from './constants/tau';

export default function App() {
  const engine = useVoiceEngine();
  const { actives, history } = useNoteTracker(engine.parentVoice, engine.childVoices);
  const [mode, setMode] = useState<AppMode>('explore');

  const analysis = useCycleAnalysis(engine.parentVoice.sequence, engine.params.length);

  const childPlayingCount = engine.childVoices.filter((c) => c.playing).length;
  const anyPlaying = engine.parentVoice.playing || childPlayingCount > 0;

  const nOverTau = useMemo(() => engine.params.length / TAU, [engine.params.length]);

  return (
    <div id="tau-app">
      <span className="tau-motif" aria-hidden>τ</span>

      <PlaybackStrip
        anyPlaying={anyPlaying}
        parentPlaying={engine.parentVoice.playing}
        childPlayingCount={childPlayingCount}
        tempo={engine.params.tempo}
        onPlayAll={engine.playAll}
        onStopAll={engine.stopAll}
        onReset={engine.resetAll}
      />

      <div className="shell">
        <ModeTabs mode={mode} onChange={setMode} />

        {mode === 'explore' ? (
          <ExploreView
            engine={engine}
            analysis={analysis}
            nOverTau={nOverTau}
          />
        ) : (
          <ListenView
            engine={engine}
            actives={actives}
            history={history}
          />
        )}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────
// Explore view
// ──────────────────────────────────────────────────────────────────────
function ExploreView({
  engine,
  analysis,
  nOverTau,
}: {
  engine: ReturnType<typeof useVoiceEngine>;
  analysis: ReturnType<typeof useCycleAnalysis>;
  nOverTau: number;
}) {
  const { params, parentVoice, pagination } = engine;
  const canonicalHit = analysis.isCanonical710;

  return (
    <>
      {/* Hero */}
      <header className="hero rise rise-1">
        <div>
          <div className="section__label">Domain τau · live view</div>
          <div className="hero__tau" aria-hidden>
            <span>τ</span><span className="accent">.</span>
          </div>
          <h1 className="section__title">
            {analysis.blockCount.toLocaleString()} blocks,{' '}
            <span className="mono" style={{ fontWeight: 400 }}>
              {analysis.sumOfLengths.toLocaleString()}
            </span>{' '}
            numbers
          </h1>
          <p className="section__subtitle">
            The pattern of <span className="mono">mod(floor(n · x / τ), y)</span>. Change the parameters, watch the cycle architecture
            emerge — the 113-block landmark, the 81/32 length split, and the average that converges back to τ itself.
          </p>
        </div>
        <div className="hero__meta">
          <div>n = <span style={{ color: 'var(--ink)' }}>{params.n}</span></div>
          <div>length = <span style={{ color: 'var(--ink)' }}>{params.length.toLocaleString()}</span></div>
          <div>x = <span style={{ color: 'var(--ink)' }}>{params.x}</span></div>
          <div>y = <span style={{ color: 'var(--ink)' }}>{params.y}</span></div>
          <div style={{ marginTop: '0.4rem' }}>length / τ = <span style={{ color: 'var(--ink)' }}>{nOverTau.toFixed(6)}</span></div>
        </div>
      </header>

      {/* Parameters card */}
      <section className="section rise rise-2">
        <div className="card">
          <div className="card__head">
            <h2 className="card__title">Parameters</h2>
            {canonicalHit && (
              <span className="card__badge card__badge--hit">◆ Canonical 710-cycle</span>
            )}
          </div>
          <VoiceControls
            params={params}
            blockCount={parentVoice.sequence.length}
            totalPositions={params.length}
            onChange={(update) => engine.setParams((p) => ({ ...p, ...update }))}
          />
        </div>
      </section>

      {/* Cycle architecture */}
      <section className="section rise rise-3">
        <div className="section__label">Cycle architecture</div>
        <h2 className="section__title" style={{ fontSize: 'clamp(1.6rem, 3vw, 2.3rem)', marginBottom: '1.2rem' }}>
          Where the discrete meets τ
        </h2>
        <CycleStats analysis={analysis} />
      </section>

      {/* Phase ribbon */}
      <section className="section rise rise-4">
        <div className="section__label">Phase pattern</div>
        <h2 className="section__title" style={{ fontSize: 'clamp(1.6rem, 3vw, 2.3rem)', marginBottom: '1.2rem' }}>
          {'{7, 6, 6, 7, 6, 6, 6}'} with two symmetric breaks
        </h2>
        <PhaseRibbon
          sequence={parentVoice.sequence}
          phaseBreaks={analysis.phaseBreaks}
          currentIndex={parentVoice.playing ? parentVoice.currentIndex : undefined}
        />
      </section>

      {/* Sequence table */}
      {parentVoice.sequence.length > 0 && (
        <section className="section rise rise-5">
          <div className="section__label">Block sequence</div>
          <SequenceTable
            sequence={parentVoice.sequence}
            currentIndex={parentVoice.playing ? parentVoice.currentIndex : undefined}
            params={params}
            pagination={pagination}
            onPageChange={engine.goToPage}
            onItemsPerPageChange={(v) => engine.setPagination((p) => ({ ...p, itemsPerPage: v }))}
          />
        </section>
      )}
    </>
  );
}

// ──────────────────────────────────────────────────────────────────────
// Listen view
// ──────────────────────────────────────────────────────────────────────
function ListenView({
  engine,
  actives,
  history,
}: {
  engine: ReturnType<typeof useVoiceEngine>;
  actives: ReturnType<typeof useNoteTracker>['actives'];
  history: ReturnType<typeof useNoteTracker>['history'];
}) {
  const { parentVoice, childVoices, params, pagination, childConfig, scaling } = engine;
  const totalPositions = parentVoice.sequence.reduce((s, b) => s + b.length, 0);

  return (
    <>
      {/* Hero */}
      <header className="hero rise rise-1">
        <div>
          <div className="section__label">Listen · parent + children</div>
          <div className="hero__tau" aria-hidden>
            <span>τ</span><span className="accent">.</span>
          </div>
          <h1 className="section__title">Hear the pattern</h1>
          <p className="section__subtitle">
            The parent voice maps each block value to a frequency; child voices derive from the parent via
            either frequency division (Type A) or remainder scaling (Type B). Harmonies light up the circle below.
          </p>
        </div>
        <div className="hero__meta">
          <div>tempo = <span style={{ color: 'var(--ink)' }}>{params.tempo} bpm</span></div>
          <div>base f = <span style={{ color: 'var(--ink)' }}>{params.baseFrequency.toFixed(2)} Hz</span></div>
          <div>children = <span style={{ color: 'var(--ink)' }}>{childVoices.length}</span></div>
        </div>
      </header>

      {/* Parent voice */}
      <section className="rise rise-2">
        <VoicePanel
          id="parent"
          title="Parent voice"
          playing={parentVoice.playing}
          onToggle={engine.toggleParent}
        >
          <VoiceControls
            params={params}
            blockCount={parentVoice.sequence.length}
            totalPositions={totalPositions}
            onChange={(update) => engine.setParams((p) => ({ ...p, ...update }))}
          />
          {parentVoice.playing && <RealTimeDisplay voice={parentVoice} />}
        </VoicePanel>
      </section>

      {/* Child settings */}
      <section className="rise rise-3">
        <ChildSettings
          config={childConfig}
          scaling={scaling}
          onConfigChange={(update) => engine.setChildConfig((p) => ({ ...p, ...update }))}
          onScalingChange={(update) => engine.setScaling((p) => ({ ...p, ...update }))}
        />
      </section>

      {/* Child voice cards */}
      {childVoices.length > 0 && (
        <section className="rise rise-4">
          {childVoices.map((child, i) => (
            <VoicePanel
              key={child.id}
              id={child.id}
              title={`Child voice ${i + 1}`}
              playing={child.playing}
              onToggle={() => engine.toggleChild(i)}
            >
              <ChildVoiceCard voice={child} index={i} scaling={scaling} />
              {child.playing && <RealTimeDisplay voice={child} />}
            </VoicePanel>
          ))}
        </section>
      )}

      {/* Circle of Fifths */}
      <section className="section rise rise-5">
        <div className="section__label">Harmony · Circle of Fifths</div>
        <h2 className="section__title" style={{ fontSize: 'clamp(1.6rem, 3vw, 2.3rem)', marginBottom: '1.2rem' }}>
          Voices, projected onto the wheel
        </h2>
        <div className="circle-frame">
          <CircleOfFifths actives={actives} history={history} childCount={childVoices.length} />
          <div className="circle-frame__hint">
            Notes appear as voices play · lines connect harmonies within 1 s
          </div>
        </div>
      </section>

      {/* Sequence table */}
      {parentVoice.sequence.length > 0 && (
        <section className="section rise rise-5">
          <div className="section__label">Block sequence</div>
          <SequenceTable
            sequence={parentVoice.sequence}
            currentIndex={parentVoice.playing ? parentVoice.currentIndex : undefined}
            params={params}
            pagination={pagination}
            onPageChange={engine.goToPage}
            onItemsPerPageChange={(v) => engine.setPagination((p) => ({ ...p, itemsPerPage: v }))}
          />
        </section>
      )}
    </>
  );
}
