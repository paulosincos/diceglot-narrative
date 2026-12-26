import { createEngine, obsidiandiceroller, random, readContext, rpgdiceroller } from 'diceglot';
import type { Outcome, RandomSource, Reading, RollOptions } from 'diceglot';
import { narrative } from '../src/index.ts';

/** The engine with the narrative dice first, and the two notations of its own. */
export const engine = createEngine({ notation: [narrative, obsidiandiceroller, rpgdiceroller] });

/** Rolls a formula and throws what the engine throws. */
export const rolled = (formula: string, options: RollOptions = {}): Outcome => engine.roll(formula, options);

/** What the notation reads, with the usual limits. */
export const parseNarrative = (formula: string): Reading => narrative.read(formula, readContext());

/** The numbers that make dice of `sides` faces show `values`: join several with `script(...)`. */
export const faces = (sides: number, ...values: number[]): number[] => values.map((value) => (2 * value - 1) / (2 * sides));

/** A source that gives these numbers in order, and fails when they end. */
export const script = (...parts: number[][]): RandomSource => random.sequence(parts.flat());
