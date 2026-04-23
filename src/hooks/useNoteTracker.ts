import { useState, useCallback, useRef, useEffect } from 'react';
import { valToFreq, freqToNote, calcTypeB } from '../utils/tau-math';
import type { Voice, NoteEvent } from '../types';

const MAX_HISTORY = 100;
const FADE_MS = 5000;

/**
 * Tracks active notes and recent history for the Circle of Fifths visualiser.
 */
export function useNoteTracker(parentVoice: Voice, childVoices: Voice[]) {
  const [actives, setActives] = useState<NoteEvent[]>([]);
  const [history, setHistory] = useState<NoteEvent[]>([]);
  const fadeTimeouts = useRef<Record<string, number>>({});

  /** Register a note event for a voice. Replaces the previous active for that voice. */
  const addNote = useCallback((note: string, voiceId: string, frequency: number) => {
    const time = Date.now();
    const id = `${voiceId}-${time}`;

    if (fadeTimeouts.current[voiceId]) clearTimeout(fadeTimeouts.current[voiceId]);

    setActives((prev) => [
      ...prev.filter((n) => n.voiceId !== voiceId),
      { note, voiceId, frequency, time, id },
    ]);

    setHistory((prev) => {
      const next = [...prev, { note, voiceId, frequency, time, id }];
      return next.length > MAX_HISTORY ? next.slice(-MAX_HISTORY) : next;
    });

    fadeTimeouts.current[voiceId] = window.setTimeout(
      () => setActives((prev) => prev.filter((n) => n.voiceId !== voiceId)),
      FADE_MS,
    );
  }, []);

  // ─── Track parent notes ───
  useEffect(() => {
    if (!parentVoice.playing) return;
    const block = parentVoice.sequence[parentVoice.currentIndex];
    if (block) {
      const freq = valToFreq(block.value, parentVoice.y, parentVoice.baseFrequency);
      addNote(freqToNote(freq), 'parent', freq);
    }
  }, [parentVoice.currentIndex, parentVoice.playing, parentVoice.sequence, parentVoice.y, parentVoice.baseFrequency, addNote]);

  // ─── Track child notes ───
  useEffect(() => {
    childVoices.forEach((child) => {
      if (!child.playing) return;
      let freq: number;
      if (child.type === 'A') {
        const block = child.sequence[child.currentIndex];
        if (!block) return;
        freq = valToFreq(block.value, child.y, child.baseFrequency);
      } else {
        const r = calcTypeB(child.currentPosition, child.x, child.y, child.zFactors);
        freq = valToFreq(r.integer, child.y, child.baseFrequency);
      }
      addNote(freqToNote(freq), child.id, freq);
    });
  }, [childVoices, addNote]);

  const clearAll = useCallback(() => {
    setActives([]);
    setHistory([]);
    Object.values(fadeTimeouts.current).forEach(clearTimeout);
    fadeTimeouts.current = {};
  }, []);

  return { actives, history, addNote, clearAll };
}
