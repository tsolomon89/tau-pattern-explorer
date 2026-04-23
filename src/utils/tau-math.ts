import { TAU, NOTE_NAMES } from '../constants/tau';
import type { Block, CalcResult } from '../types';

/**
 * Calculate floor(pos * x / τ) mod y, returning integer part, decimal remainder, and raw quotient.
 */
export function calcVal(pos: number, x: number, y: number): CalcResult {
  const raw = (pos * x / TAU) % y;
  const integer = Math.floor(raw);
  return { integer, decimal: raw - integer, raw };
}

/**
 * Generate contiguous blocks where consecutive positions share the same mod-value.
 */
export function genBlocks(start: number, len: number, x: number, y: number): Block[] {
  const blocks: Block[] = [];
  let id = 1;
  let { integer: curr } = calcVal(start, x, y);
  let s = start;
  let l = 1;

  for (let pos = start + 1; pos < start + len; pos++) {
    const { integer: v } = calcVal(pos, x, y);
    if (v !== curr) {
      blocks.push({
        id,
        value: curr,
        length: l,
        start: s,
        end: pos - 1,
        sum: curr * l,
        startMod9: s % 9,
        endMod9: (pos - 1) % 9,
      });
      id++;
      curr = v;
      s = pos;
      l = 1;
    } else {
      l++;
    }
  }

  blocks.push({
    id,
    value: curr,
    length: l,
    start: s,
    end: start + len - 1,
    sum: curr * l,
    startMod9: s % 9,
    endMod9: (start + len - 1) % 9,
  });

  return blocks;
}

/**
 * Type B calculation: iteratively extract digits via z-factor exponents.
 */
export function calcTypeB(pos: number, x: number, y: number, z: number[]): CalcResult {
  const b = pos * x;
  const d = b / TAU;
  const e = d % y;
  const f = Math.floor(e);
  let rem = e - f;
  let res = f;

  if (z?.length) {
    for (const zVal of z) {
      const h = rem * Math.pow(10, zVal);
      const i = h % y;
      const k = Math.floor(i);
      rem = i - k;
      res = k;
    }
  }

  return { integer: res, decimal: rem, raw: e };
}

/**
 * Map a discrete value to a frequency.
 * When y === 1, returns base; otherwise scales linearly within the octave.
 */
export function valToFreq(v: number, y: number, base: number): number {
  return y === 1 ? base : base * ((v + 1) / y);
}

/**
 * Convert a frequency to the nearest note name (e.g. "A4", "C#5").
 */
export function freqToNote(f: number): string {
  const a4 = 440;
  const hs = Math.round(12 * Math.log2(f / a4));
  const oct = 4 + Math.floor((hs + 9) / 12);
  const idx = (hs + 9) % 12;
  return idx < 0 || idx >= NOTE_NAMES.length ? 'Unknown' : `${NOTE_NAMES[idx]}${oct}`;
}

/**
 * Strip the octave number from a note name: "C#5" → "C#".
 */
export function simpleNote(n: string): string {
  return n.replace(/\d+$/, '');
}
