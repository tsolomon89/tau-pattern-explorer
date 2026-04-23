// ─── Fundamental Constants ───
export const TAU = 2 * Math.PI;

// ─── Default Parameters ───
export const DEFAULT_PARAMS = {
  n: 0,
  length: 25560,
  tempo: 113,
  baseFrequency: 100 * TAU,
  x: 710,
  y: 9,
  oscillatorType: 'sine' as const,
} as const;

export const DEFAULT_CHILD_CONFIG = {
  childType: 'A' as 'A' | 'B',
  childCount: 3,
  scaleFactor: 10,
  zFactor: 5,
  zLevels: 1,
} as const;

export const DEFAULT_SCALING = {
  frequency: true,
  bpm: true,
  length: true,
} as const;

export const DEFAULT_PAGINATION = {
  itemsPerPage: 20,
  currentPage: 1,
} as const;

// ─── Music Theory ───
export const CIRCLE_ORDER = [
  'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#', 'G#', 'D#', 'A#', 'F',
] as const;

export const NOTE_NAMES = [
  'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B',
] as const;

// ─── Voice Colors (timothysolomon.com aligned) ───
// Synced with CSS custom properties in src/styles/index.css
export const PARENT_COLOR = '#3b7d5e'; // emerald

export const CHILD_COLORS = [
  '#b48a4e', // ochre
  '#7a6b8a', // muted violet
  '#4a7a8a', // teal
  '#8a5c4a', // terracotta
  '#5a7a5c', // sage
] as const;

// ─── Oscillator Type Maps ───
// Indexed by childIdx % length
export const TYPE_A_OSCILLATORS = [
  'sine', 'triangle', 'sine4', 'sine8', 'triangle8',
] as const;

export const TYPE_B_OSCILLATORS = [
  'sawtooth', 'square', 'sawtooth3', 'pulse', 'square4',
] as const;

// ─── Oscillator UI Options ───
export const OSCILLATOR_OPTIONS = [
  { value: 'sine', label: 'Sine (Smooth)' },
  { value: 'triangle', label: 'Triangle (Warmer)' },
  { value: 'sawtooth', label: 'Sawtooth (Bright)' },
  { value: 'square', label: 'Square (Electronic)' },
] as const;
