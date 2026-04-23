import { useMemo } from 'react';
import { TAU } from '../constants/tau';
import {
  CANONICAL_BLOCK_COUNT,
  CANONICAL_LENGTH,
  CANONICAL_SIX_COUNT,
  CANONICAL_SEVEN_COUNT,
  CANONICAL_VALUE_SUM_710,
  NESTED_SCALES,
  PHASE_BREAKS,
} from '../constants/cycles';
import type { Block } from '../types';

export interface PhaseBreak {
  from: number;
  to: number;
  label: string;
  visible: boolean;   // true when the current sequence contains this range of block ids
}

export interface LadderRung {
  length: number;
  blocks: number;      // round(length / τ)
  nOverTau: number;    // length / τ
  reached: boolean;    // current sequence length ≥ this rung
  current: boolean;    // current sequence length equals this rung exactly
}

export interface CycleAnalysis {
  blockCount: number;
  sixCount: number;
  sevenCount: number;
  otherCount: number;               // blocks not of length 6 or 7 (off-canonical params)
  sumOfValues: number;              // Σ block.value
  sumOfLengths: number;             // Σ block.length
  sumOfBlockSums: number;           // Σ block.sum
  avgLength: number;                // Σlen / blockCount
  deviationFromTau: number;         // avgLength − τ (signed)

  // Canonical landmark detection
  isCanonical710: boolean;          // sequence matches the 113-block / 710-number landmark
  matchesBlockCount: boolean;
  matchesSixSeven: boolean;
  matchesValueSum: boolean;

  // Phase breaks present in the current sequence
  phaseBreaks: PhaseBreak[];

  // Nested cycle ladder
  ladder: LadderRung[];
}

/**
 * Derive cycle-level statistics from a block sequence. Pure; cheap; memoized on the array.
 *
 * The "canonical hit" flags fire when the user's parameters reproduce the domain-doc
 * landmark (n=0, length=710, x=1, y=9 → 113 blocks, 81×len-6, 32×len-7, Σvalues=4068).
 */
export function useCycleAnalysis(sequence: Block[], currentLength: number): CycleAnalysis {
  return useMemo(() => {
    const blockCount = sequence.length;
    let sixCount = 0;
    let sevenCount = 0;
    let otherCount = 0;
    let sumOfValues = 0;
    let sumOfLengths = 0;
    let sumOfBlockSums = 0;

    for (const b of sequence) {
      if (b.length === 6) sixCount++;
      else if (b.length === 7) sevenCount++;
      else otherCount++;
      sumOfValues += b.value;
      sumOfLengths += b.length;
      sumOfBlockSums += b.sum;
    }

    const avgLength = blockCount > 0 ? sumOfLengths / blockCount : 0;
    const deviationFromTau = avgLength - TAU;

    const matchesBlockCount = blockCount === CANONICAL_BLOCK_COUNT;
    const matchesSixSeven =
      sixCount === CANONICAL_SIX_COUNT && sevenCount === CANONICAL_SEVEN_COUNT;
    const matchesValueSum = sumOfValues === CANONICAL_VALUE_SUM_710;
    const isCanonical710 = matchesBlockCount && matchesSixSeven && sumOfLengths === CANONICAL_LENGTH;

    const phaseBreaks: PhaseBreak[] = PHASE_BREAKS.map((pb) => ({
      ...pb,
      visible: blockCount > pb.to,
    }));

    const ladder: LadderRung[] = NESTED_SCALES.map((length) => ({
      length,
      blocks: Math.round(length / TAU),
      nOverTau: length / TAU,
      reached: currentLength >= length,
      current: currentLength === length,
    }));

    return {
      blockCount,
      sixCount,
      sevenCount,
      otherCount,
      sumOfValues,
      sumOfLengths,
      sumOfBlockSums,
      avgLength,
      deviationFromTau,
      isCanonical710,
      matchesBlockCount,
      matchesSixSeven,
      matchesValueSum,
      phaseBreaks,
      ladder,
    };
  }, [sequence, currentLength]);
}
