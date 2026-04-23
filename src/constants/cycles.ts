// ─── Canonical constants from the domain analysis ───
// Source: agents_context/domain-tau-complete-analysis.md
//
// These numbers are the "landmarks" the Tau Pattern Explorer surfaces.
// When a user's sequence lines up with one, the UI highlights the match.

import { TAU } from './tau';

// Block counts and lengths of the canonical 710-cycle
export const CANONICAL_LENGTH = 710;         // numbers in the cycle
export const CANONICAL_BLOCK_COUNT = 113;    // blocks per cycle
export const CANONICAL_SIX_COUNT = 81;       // blocks of length 6
export const CANONICAL_SEVEN_COUNT = 32;     // blocks of length 7
// Σ block.value across the 710-cycle (113 blocks). The domain doc's "4068"
// is for the 6390-cycle (1017 blocks, each value 0–8 appearing exactly 113
// times = 113 × 36 = 4068). At 710 the values don't split evenly and sum to 442.
export const CANONICAL_VALUE_SUM_710 = 442;
export const CANONICAL_VALUE_SUM_6390 = 4068;

// The base length pattern that repeats through the 710-cycle.
export const BASE_PATTERN: readonly number[] = [7, 6, 6, 7, 6, 6, 6];
export const BASE_PATTERN_LENGTH = 44;       // 7+6+6+7+6+6+6

// Symmetric phase breaks within the 710-cycle (inclusive block-id ranges, 0-indexed).
// At each break, an extra {7, 6, 6, 6} group interrupts the base pattern.
export const PHASE_BREAKS: readonly { from: number; to: number; label: string }[] = [
  { from: 56, to: 59, label: 'First break' },
  { from: 109, to: 112, label: 'Second break' },
];

// Nested cycle hierarchy: every scale preserves the architecture.
export const NESTED_SCALES: readonly number[] = [710, 6390, 25560, 102240];

export const NESTED_SCALE_RATIOS: readonly { length: number; blocks: number; nOverTau: number }[] =
  NESTED_SCALES.map((n) => ({
    length: n,
    blocks: Math.round(n / TAU),
    nOverTau: n / TAU,
  }));

// Tolerance for "canonical hit" detection.
export const CANONICAL_TOLERANCE = 0.0001;
