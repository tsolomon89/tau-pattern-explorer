// ─── Block: a contiguous run of the same mod-value ───
export interface Block {
  id: number;
  value: number;
  length: number;
  start: number;
  end: number;
  sum: number;
  startMod9: number;
  endMod9: number;
}

// ─── Core Parameters (parent voice knobs) ───
export interface VoiceParams {
  n: number;
  length: number;
  tempo: number;
  baseFrequency: number;
  x: number;
  y: number;
  oscillatorType: string;
}

// ─── Child Voice Configuration ───
export interface ChildConfig {
  childType: 'A' | 'B';
  childCount: number;
  scaleFactor: number;
  zFactor: number;
  zLevels: number;
}

// ─── Scaling Flags ───
export interface ScalingFlags {
  frequency: boolean;
  bpm: boolean;
  length: boolean;
}

// ─── Polymorphic Voice (parent, child-A, child-B) ───
export interface Voice {
  id: string;
  type: 'parent' | 'A' | 'B';
  x: number;
  y: number;
  baseFrequency: number;
  tempo: number;
  length: number;
  sequence: Block[];
  playing: boolean;
  currentIndex: number;
  currentPosition: number;
  zFactors: number[];
  scaleIndex?: number;
}

// ─── Note Event (for visualiser tracking) ───
export interface NoteEvent {
  id: string;
  note: string;
  voiceId: string;
  frequency: number;
  time: number;
}

// ─── Pagination State ───
export interface PaginationState {
  itemsPerPage: number;
  currentPage: number;
}

// ─── CalcVal Result ───
export interface CalcResult {
  integer: number;
  decimal: number;
  raw: number;
}
