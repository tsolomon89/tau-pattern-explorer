import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import * as Tone from 'tone';
import { DEFAULT_PARAMS, DEFAULT_CHILD_CONFIG, DEFAULT_SCALING, DEFAULT_PAGINATION } from '../constants/tau';
import { genBlocks } from '../utils/tau-math';
import { useSynthManager } from './useSynthManager';
import type { Voice, VoiceParams, ChildConfig, ScalingFlags, PaginationState } from '../types';

/**
 * Orchestrates the complete voice engine: parent + child voices, parameter management,
 * play/stop/reset lifecycle, and pagination.
 */
export function useVoiceEngine() {
  // ─── State ───
  const [params, setParams] = useState<VoiceParams>({ ...DEFAULT_PARAMS });
  const [childConfig, setChildConfig] = useState<ChildConfig>({ ...DEFAULT_CHILD_CONFIG });
  const [scaling, setScaling] = useState<ScalingFlags>({ ...DEFAULT_SCALING });
  const [pagination, setPagination] = useState<PaginationState>({ ...DEFAULT_PAGINATION });

  const [parentVoice, setParentVoice] = useState<Voice>({
    id: 'parent',
    type: 'parent',
    ...params,
    sequence: [],
    playing: false,
    currentIndex: 0,
    currentPosition: 0,
    zFactors: [],
  });

  const [childVoices, setChildVoices] = useState<Voice[]>([]);
  const { startPlayback, stopPlayback, stopAll: stopAllSynths } = useSynthManager();

  // Keep a ref to latest voices so callbacks always see current state
  const parentRef = useRef(parentVoice);
  parentRef.current = parentVoice;
  const childRef = useRef(childVoices);
  childRef.current = childVoices;

  // ─── Init Audio Context ───
  useEffect(() => {
    Tone.start().then(() => {
      Tone.getTransport().bpm.value = params.tempo;
    });
    return () => { Tone.getTransport().stop(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Regenerate parent blocks when params change ───
  useEffect(() => {
    try {
      const blocks = genBlocks(params.n, params.length, params.x, params.y);
      setParentVoice((p) => ({ ...p, sequence: blocks, ...params }));
      setPagination((p) => ({ ...p, currentPage: 1 }));
    } catch (e) {
      console.error('Block generation failed:', e);
    }
  }, [params]);

  // ─── Regenerate child voices ───
  useEffect(() => {
    if (childConfig.childCount <= 0) {
      setChildVoices([]);
      return;
    }

    const children: Voice[] = [];

    for (let i = 0; i < childConfig.childCount; i++) {
      let cx = params.x;
      const cy = params.y;
      let cb = params.baseFrequency;
      let ct = params.tempo;
      let cl = params.length;
      const cz: number[] = [];
      const scaleIdx = i + 1;

      if (childConfig.childType === 'A') {
        const divisor = Math.pow(childConfig.scaleFactor, scaleIdx);
        cx = params.x / divisor;
        if (scaling.frequency) cb = params.baseFrequency * (params.x / cx);
        if (scaling.bpm) ct = Math.max(1, Math.min(300, params.tempo * (cx / params.x)));
        if (scaling.length) cl = Math.min(100000, Math.floor(params.length * (params.x / cx)));
      } else {
        for (let j = 0; j < childConfig.zLevels; j++) {
          cz.push((i + 1) * childConfig.zFactor + j * 2);
        }
        if (cz.length) {
          if (scaling.frequency) cb = params.baseFrequency / Math.pow(10, cz[0] / 10);
          if (scaling.bpm) ct = Math.max(1, Math.min(300, params.tempo / Math.pow(10, cz[0] / 20)));
          if (scaling.length) cl = Math.min(100000, Math.floor(params.length * Math.pow(10, cz[0] / 30)));
        }
      }

      const blocks = genBlocks(params.n, cl, cx, cy);

      children.push({
        id: `child-${i}`,
        type: childConfig.childType,
        x: cx,
        y: cy,
        baseFrequency: cb,
        tempo: ct,
        length: cl,
        zFactors: cz,
        playing: false,
        sequence: blocks,
        currentIndex: 0,
        currentPosition: 0,
        scaleIndex: scaleIdx,
      });
    }

    setChildVoices(children);
  }, [childConfig, params, scaling]);

  // ─── Auto-pagination during playback ───
  useEffect(() => {
    if (parentVoice.playing) {
      const targetPage = Math.floor(parentVoice.currentIndex / pagination.itemsPerPage) + 1;
      if (targetPage !== pagination.currentPage) {
        setPagination((p) => ({ ...p, currentPage: targetPage }));
      }
    }
  }, [parentVoice.currentIndex, parentVoice.playing, pagination.itemsPerPage, pagination.currentPage]);

  // ─── Derived ───
  const totalPages = useMemo(
    () => Math.ceil(parentVoice.sequence.length / pagination.itemsPerPage),
    [parentVoice.sequence, pagination.itemsPerPage],
  );

  // ─── Actions ───
  const goToPage = useCallback((p: number) => {
    setPagination((prev) => ({ ...prev, currentPage: Math.max(1, Math.min(p, totalPages)) }));
  }, [totalPages]);

  const toggleParent = useCallback(() => {
    if (parentRef.current.playing) {
      stopPlayback('parent');
      setParentVoice((p) => ({ ...p, playing: false, currentIndex: 0 }));
    } else {
      const voice = { ...parentRef.current, playing: true };
      setParentVoice((p) => ({ ...p, playing: true }));
      startPlayback(voice, (blockIndex, position) => {
        setParentVoice((p) => ({ ...p, currentIndex: blockIndex, currentPosition: position }));
      });
    }
  }, [startPlayback, stopPlayback]);

  const toggleChild = useCallback((index: number) => {
    setChildVoices((prev) => {
      const updated = [...prev];
      const child = updated[index];
      if (!child) return prev;

      if (child.playing) {
        stopPlayback(child.id);
        updated[index] = { ...child, playing: false };
      } else {
        updated[index] = { ...child, playing: true };
        startPlayback({ ...child, playing: true }, (blockIndex, position) => {
          setChildVoices((p) => {
            const u = [...p];
            if (u[index]) {
              u[index] = { ...u[index], currentIndex: blockIndex, currentPosition: position };
            }
            return u;
          });
        });
      }
      return updated;
    });
  }, [startPlayback, stopPlayback]);

  const playAll = useCallback(() => {
    if (!parentRef.current.playing) {
      const voice = { ...parentRef.current, playing: true };
      setParentVoice((p) => ({ ...p, playing: true }));
      startPlayback(voice, (blockIndex, position) => {
        setParentVoice((p) => ({ ...p, currentIndex: blockIndex, currentPosition: position }));
      });
    }

    childRef.current.forEach((child, i) => {
      if (!child.playing) {
        setTimeout(() => {
          setChildVoices((prev) => {
            const u = [...prev];
            if (u[i]) u[i] = { ...u[i], playing: true };
            return u;
          });
          startPlayback({ ...child, playing: true }, (blockIndex, position) => {
            setChildVoices((p) => {
              const u = [...p];
              if (u[i]) u[i] = { ...u[i], currentIndex: blockIndex, currentPosition: position };
              return u;
            });
          });
        }, i * 100);
      }
    });
  }, [startPlayback]);

  const stopAllVoices = useCallback(() => {
    if (parentRef.current.playing) {
      stopPlayback('parent');
      setParentVoice((p) => ({ ...p, playing: false, currentIndex: 0 }));
    }
    childRef.current.forEach((child) => {
      if (child.playing) stopPlayback(child.id);
    });
    setChildVoices((prev) => prev.map((c) => ({ ...c, playing: false })));
    stopAllSynths();
  }, [stopPlayback, stopAllSynths]);

  const resetAll = useCallback(() => {
    stopAllVoices();
    setParams({ ...DEFAULT_PARAMS });
    setChildConfig((prev) => ({
      ...DEFAULT_CHILD_CONFIG,
      childType: prev.childType, // preserve the type toggle
    }));
    setScaling({ ...DEFAULT_SCALING });
    setPagination({ ...DEFAULT_PAGINATION });
  }, [stopAllVoices]);

  return {
    // State
    params,
    childConfig,
    scaling,
    pagination,
    parentVoice,
    childVoices,
    totalPages,

    // Setters
    setParams,
    setChildConfig,
    setScaling,
    setPagination,

    // Actions
    goToPage,
    toggleParent,
    toggleChild,
    playAll,
    stopAll: stopAllVoices,
    resetAll,
  };
}
