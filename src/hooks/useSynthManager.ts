import { useRef, useCallback } from 'react';
import * as Tone from 'tone';
import { TYPE_A_OSCILLATORS, TYPE_B_OSCILLATORS } from '../constants/tau';
import { valToFreq, calcTypeB } from '../utils/tau-math';
import type { Voice } from '../types';

type OscillatorType = Tone.ToneOscillatorType;

/**
 * Manages Tone.js synth instances and sequencer playback.
 * One synth + one sequence per voice ID.
 */
export function useSynthManager() {
  const synthRefs = useRef<Record<string, Tone.Synth>>({});
  const seqRefs = useRef<Record<string, Tone.Sequence>>({});
  const timeouts = useRef<Record<string, number>>({});

  /** Balance volumes based on how many voices are active. */
  const updateVolumes = useCallback(() => {
    const cnt = Object.keys(synthRefs.current).length;
    Object.entries(synthRefs.current).forEach(([id, s]) => {
      if (!s) return;
      const baseVol = id === 'parent' ? -12 : -18 - (parseInt(id.split('-')[1]) * 2);
      s.volume.value = baseVol - Math.min(6, cnt * 0.8);
    });
  }, []);

  /** Create (or recreate) a synth for a given voice ID. */
  const initSynth = useCallback((id: string, type: Voice['type'], childIdx = 0): Tone.Synth => {
    if (synthRefs.current[id]) {
      try { synthRefs.current[id].dispose(); } catch { /* already disposed */ }
    }

    let osc: OscillatorType;
    if (type === 'parent') {
      osc = 'sine';
    } else if (type === 'A') {
      osc = TYPE_A_OSCILLATORS[childIdx % TYPE_A_OSCILLATORS.length] as OscillatorType;
    } else {
      osc = TYPE_B_OSCILLATORS[childIdx % TYPE_B_OSCILLATORS.length] as OscillatorType;
    }

    const synth = new Tone.Synth({
      oscillator: { type: osc as any },
      envelope: {
        attack: type === 'parent' ? 0.02 : 0.03 + childIdx * 0.01,
        decay: 0.1,
        sustain: 0.3,
        release: type === 'parent' ? 1.0 : 0.8 - childIdx * 0.05,
      },
    }).toDestination();

    synth.volume.value = type === 'parent' ? -12 : -18 - childIdx * 2;
    synthRefs.current[id] = synth;
    return synth;
  }, []);

  /** Start sequenced playback for a voice. */
  const startPlayback = useCallback((
    voice: Voice,
    onNote: (blockIndex: number, position: number) => void,
  ) => {
    const { id, type, sequence, x, y, zFactors, baseFrequency, tempo } = voice;
    if (!sequence?.length) return;

    if (Tone.getContext().state !== 'running') Tone.start();

    const childIdx = id === 'parent' ? 0 : parseInt(id.split('-')[1]);
    const synth = synthRefs.current[id] || initSynth(id, type, childIdx);
    updateVolumes();

    // Dispose existing sequence
    if (seqRefs.current[id]) {
      seqRefs.current[id].stop();
      seqRefs.current[id].dispose();
      delete seqRefs.current[id];
    }

    // Expand blocks into individual note events
    const expanded: Array<{ value: number; position: number; blockIndex: number }> = [];

    if (type === 'B' && zFactors?.length) {
      const total = sequence.reduce((sum, b) => sum + b.length, 0);
      const s = sequence[0].start;
      for (let pos = s; pos < s + Math.min(total, 10000); pos++) {
        const block = sequence.find((b) => pos >= b.start && pos <= b.end);
        if (block) {
          const res = calcTypeB(pos, x, y, zFactors);
          expanded.push({ value: res.integer, position: pos, blockIndex: sequence.indexOf(block) });
        }
      }
    } else {
      sequence.forEach((b, bi) => {
        for (let i = 0; i < Math.min(b.length, 1000); i++) {
          expanded.push({ value: b.value, position: b.start + i, blockIndex: bi });
        }
      });
    }

    const noteDur = 60 / (tempo * 4);

    const seq = new Tone.Sequence(
      (time, idx) => {
        if (idx >= expanded.length) return;
        const note = expanded[idx];
        const freq = valToFreq(note.value, y, baseFrequency);
        synth.triggerAttackRelease(freq, noteDur * 0.8, time);
        setTimeout(() => onNote(note.blockIndex, note.position), 0);
      },
      Array.from({ length: Math.min(expanded.length, 2000) }, (_, i) => i),
      '16n',
    );

    seqRefs.current[id] = seq;
    seq.start(0);

    if (Tone.getTransport().state !== 'started') {
      Tone.getTransport().start();
    }
  }, [initSynth, updateVolumes]);

  /** Stop playback for a voice and dispose after release. */
  const stopPlayback = useCallback((id: string) => {
    if (seqRefs.current[id]) {
      seqRefs.current[id].stop();
      seqRefs.current[id].dispose();
      delete seqRefs.current[id];
    }
    if (synthRefs.current[id]) {
      synthRefs.current[id].triggerRelease();
      timeouts.current[id] = window.setTimeout(() => {
        synthRefs.current[id]?.dispose();
        delete synthRefs.current[id];
      }, 1000);
    }
  }, []);

  /** Stop all voices and halt transport. */
  const stopAll = useCallback(() => {
    Object.keys(seqRefs.current).forEach(stopPlayback);
    Tone.getTransport().stop();
  }, [stopPlayback]);

  return { startPlayback, stopPlayback, stopAll };
}
