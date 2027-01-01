/** The narrative dice of Genesys and Star Wars: reading, faces, results and limits. */
import assert from 'node:assert/strict';
import test from 'node:test';

import { createEngine, DiceError, obsidiandiceroller } from 'diceglot';
import type { DiceMessage, FormulaNodeOf, Outcome, Resolved, SymbolId } from 'diceglot';
import { isNarrative, narrative } from '../src/index.ts';
import { engine, faces, parseNarrative, rolled, script } from './helpers.ts';

/** The code of a message and its values. The words belong to the engine, and the tests here do not read them. */
const said = ({ code, vars }: DiceMessage): unknown[] => [code, ...Object.values(vars as object)];

/** Is this the error of a formula, with this code and these values? */
const failsWith = (...expected: unknown[]) => (e: unknown): boolean => e instanceof DiceError && JSON.stringify(said(e.detail)) === JSON.stringify(expected);

type SymbolsNode = FormulaNodeOf<'symbols'>;

const symbols = (formula: string): SymbolsNode => {
  const { tree } = parseNarrative(formula);
  assert.equal(tree.type, 'symbols', formula);
  return tree as SymbolsNode;
};

/** The faces of each die that a formula writes. */
const facesOf = (formula: string): (readonly (readonly SymbolId[])[])[] =>
  symbols(formula).dice.map(({ name }) => {
    const faces = narrative.symbols?.dice[name];
    assert.ok(faces, name);
    return faces;
  });

/** The tally of an outcome as `symbol count` pairs, in the order given. */
function tally(outcome: Outcome): string[] {
  assert.equal(outcome.value.kind, 'tally');
  return outcome.value.kind === 'tally' ? outcome.value.items.map((item) => `${item.symbol} ${item.count}`) : [];
}

// The faces, written here as the rules print them: S success, F failure, V advantage, A threat,
// T triumph, D despair, L light, E dark, and a dash for a blank face.
const WORD: Record<string, SymbolId> = { S: 'success', F: 'failure', V: 'advantage', A: 'threat', T: 'triumph', D: 'despair', L: 'light', E: 'dark' };

/** The dice by the formula that writes one of them, with the faces from the first to the last. */
const DICE: { name: string; formula: string; faces: string[]; sums: Record<string, number> }[] = [
  { name: 'boost', formula: '1b', faces: ['-', '-', 'VV', 'V', 'SV', 'S'], sums: { S: 2, V: 4 } },
  { name: 'setback', formula: '1k', faces: ['-', '-', 'F', 'F', 'A', 'A'], sums: { F: 2, A: 2 } },
  { name: 'ability', formula: '1g', faces: ['-', 'S', 'S', 'SS', 'V', 'V', 'SV', 'VV'], sums: { S: 5, V: 5 } },
  { name: 'difficulty', formula: '1diff', faces: ['-', 'F', 'FF', 'A', 'A', 'A', 'AA', 'FA'], sums: { F: 4, A: 6 } },
  { name: 'proficiency', formula: '1y', faces: ['-', 'S', 'S', 'SS', 'SS', 'V', 'SV', 'SV', 'SV', 'VV', 'VV', 'T'], sums: { S: 9, V: 8, T: 1 } },
  { name: 'challenge', formula: '1r', faces: ['-', 'F', 'F', 'FF', 'FF', 'A', 'A', 'FA', 'FA', 'AA', 'AA', 'D'], sums: { F: 8, A: 8, D: 1 } },
  { name: 'force', formula: '1w', faces: ['E', 'E', 'E', 'E', 'E', 'E', 'EE', 'L', 'L', 'LL', 'LL', 'LL'], sums: { E: 8, L: 8 } },
];

const expandedFace = (face: string): SymbolId[] => (face === '-' ? [] : [...face].map((letter) => WORD[letter]));

test('each die has the faces of the table, from the first to the last', () => {
  for (const die of DICE) {
    assert.deepEqual(
      facesOf(die.formula)[0],
      die.faces.map(expandedFace),
      die.name,
    );
  }
});

test('the symbols of all the faces of a die add up to the known totals', () => {
  for (const die of DICE) {
    const sums: Record<string, number> = {};
    for (const face of facesOf(die.formula)[0]) {
      for (const symbol of face) {
        const letter = Object.keys(WORD).find((key) => WORD[key] === symbol) as string;
        sums[letter] = (sums[letter] ?? 0) + 1;
      }
    }
    assert.deepEqual(sums, die.sums, die.name);
  }
});

test('a scripted roll shows each face of each die, in the tally and in the breakdown', () => {
  const names: Record<string, string> = { S: 'Success', F: 'Failure', V: 'Advantage', A: 'Threat', T: 'Triumph', D: 'Despair', L: 'Light', E: 'Dark' };
  for (const die of DICE) {
    die.faces.forEach((face, index) => {
      const outcome = rolled(die.formula, { random: script(faces(die.faces.length, index + 1)) });
      // A single die: a triumph also counts as a success, and a despair as a failure.
      const counts: Record<string, number> = {};
      for (const letter of face === '-' ? '' : face) counts[letter] = (counts[letter] ?? 0) + 1;
      const expected: string[] = [];
      const net = (counts.S ?? 0) + (counts.T ?? 0) - (counts.F ?? 0) - (counts.D ?? 0);
      const adv = (counts.V ?? 0) - (counts.A ?? 0);
      if (net > 0) expected.push(`success ${net}`);
      if (net < 0) expected.push(`failure ${-net}`);
      if (adv > 0) expected.push(`advantage ${adv}`);
      if (adv < 0) expected.push(`threat ${-adv}`);
      for (const [letter, symbol] of [['T', 'triumph'], ['D', 'despair'], ['L', 'light'], ['E', 'dark']] as const) {
        if (counts[letter]) expected.push(`${symbol} ${counts[letter]}`);
      }
      assert.deepEqual(tally(outcome), expected, `${die.name} face ${index + 1}`);
      const shown =
        face === '-'
          ? '–'
          : Object.keys(names)
              .filter((letter) => counts[letter])
              .map((letter) => (counts[letter] === 1 ? names[letter] : `${counts[letter]} ${names[letter]}`))
              .join(' + ');
      assert.equal(outcome.breakdown, `[${shown}]`, `${die.name} face ${index + 1}`);
    });
  }
});

test('the first and the last face of a die are reached, and nothing past them', () => {
  for (const die of DICE) {
    const n = die.faces.length;
    for (const [value, index] of [[0, 0], [0.9999999, n - 1], [1 / n, 1]] as const) {
      const shownFace = rolled(die.formula, { random: () => value }).breakdown;
      const wanted = rolled(die.formula, { random: script(faces(n, index + 1)) }).breakdown;
      assert.equal(shownFace, wanted, `${die.name} ${value}`);
    }
  }
});

// Reading

test('the dice a formula writes', () => {
  const kinds = new Map(DICE.map((die) => [JSON.stringify(facesOf(die.formula)[0]), die.name]));
  const read = (formula: string): string => symbols(formula).dice.map((die) => `${die.count} ${kinds.get(JSON.stringify(narrative.symbols?.dice[die.name]))}`).join(', ');
  assert.equal(read('2g1y1p'), '2 ability, 1 proficiency, 1 difficulty');
  assert.equal(read('GgPp'), '1 ability, 1 ability, 1 difficulty, 1 difficulty');
  assert.equal(read('3pro boo'), '3 proficiency, 1 boost');
  assert.equal(read('2g 1d'), '2 ability, 1 difficulty');
  assert.equal(read('3p'), '3 difficulty');
  assert.equal(read('1a2p'), '1 ability, 2 proficiency');
  assert.equal(read('1diff1p'), '1 difficulty, 1 proficiency');
  assert.equal(read('1sb'), '1 setback');
  assert.equal(read('2g sb'), '2 ability, 1 setback');
  assert.equal(read('1w'), '1 force');
  assert.equal(read('2g1y'), '2 ability, 1 proficiency');
  assert.equal(read('1b1k1s1r1c1w1f1y1a1g'), '1 boost, 1 setback, 1 setback, 1 challenge, 1 challenge, 1 force, 1 force, 1 proficiency, 1 ability, 1 ability');
});

test('every letter writes the die of its table, in either case', () => {
  const kind = (formula: string) => JSON.stringify(facesOf(formula)[0]);
  const same = (a: string, b: string) => assert.equal(kind(`1${a}`), kind(`1${b}`), `${a} and ${b}`);
  for (const [letters, formula] of [['gGaA', 'g'], ['yY', 'y'], ['rRcC', 'r'], ['bB', 'b'], ['sSkK', 'k'], ['wWfF', 'w']] as const) {
    for (const letter of letters) same(letter, formula);
  }
});

test('p is a proficiency die when the formula has an a, a c or a d, and a difficulty die otherwise', () => {
  const difficulty = JSON.stringify(facesOf('1diff')[0]);
  const proficiency = JSON.stringify(facesOf('1y')[0]);
  const kinds = (formula: string): string[] => facesOf(formula).map((die) => (JSON.stringify(die) === proficiency ? 'proficiency' : JSON.stringify(die) === difficulty ? 'difficulty' : '?'));
  assert.deepEqual(kinds('3p'), ['difficulty']);
  assert.deepEqual(kinds('1g1p'), ['?', 'difficulty']);
  assert.deepEqual(kinds('1a1p'), ['?', 'proficiency']);
  assert.deepEqual(kinds('1A1P'), ['?', 'proficiency']);
  assert.deepEqual(kinds('1c1p'), ['?', 'proficiency']);
  assert.deepEqual(kinds('1C1P'), ['?', 'proficiency']);
  assert.deepEqual(kinds('1g1d1p'), ['?', 'difficulty', 'proficiency']);
  assert.deepEqual(kinds('1g1D1P'), ['?', 'difficulty', 'proficiency']);
  // A `d` inside `diff` counts too.
  assert.deepEqual(kinds('1diff1p'), ['difficulty', 'proficiency']);
  assert.deepEqual(kinds('1p1p'), ['difficulty', 'difficulty']);
});

test('the spaces are only between dice, and one at a time', () => {
  assert.equal(isNarrative('2g1y'), true);
  assert.equal(isNarrative('2g 1y'), true);
  assert.equal(isNarrative('2g  1y'), false);
  assert.equal(isNarrative(' 2g1y'), false);
  assert.equal(isNarrative('2g1y '), false);
  assert.equal(isNarrative('2 g1y'), false);
});

test('the words are read in lower case, and the longest one wins', () => {
  assert.equal(isNarrative('3pro boo'), true);
  assert.equal(isNarrative('Gg Boo'), false);
  assert.equal(isNarrative('3PRO 1b'), false);
  // `sb` is one die, not an `s` and a `b`; an upper case `S` and a `b` are two.
  assert.equal(symbols('1sb').dice.length, 1);
  assert.equal(symbols('2g sb').dice.length, 2);
  assert.equal(symbols('sbsb').dice.length, 2);
  assert.equal(symbols('Sb1g').dice.length, 3);
  assert.equal(symbols('1s1b').dice.length, 2);
  // Where `sb` cannot be the word, it is an `s` and the word that follows.
  assert.equal(symbols('sblk').dice.length, 2);
  assert.equal(symbols('sboo').dice.length, 2);
  assert.equal(isNarrative('sblk'), true);
  assert.equal(isNarrative('sboo'), true);
});

test('narrative: two dice or more, or one with its number', () => {
  for (const formula of ['2g1y1p', 'GgPpYy', '3pro boo', '2g 1d', '3p', '1a2p', '1diff1p', '1sb', '2g sb', '1w', 'gg', 'gd', 'diff1p', '10g', '0g', '0g1y', 'ad']) {
    assert.equal(isNarrative(formula), true, formula);
  }
});

test('not narrative: dice with faces, one die without a number, mixed with sums, or not only dice', () => {
  for (const formula of ['3d', 'w', '1dS', '4dF', 'd', '2d1g', '2g1y+1', 'Gg Boo', 'sb', 'g', '2', '', ' ', '1d6', '2d6+3', 'd6', '1 g', 'g1', '2g1y|roll20', '2g1y!', '1.5g', '-1g', 'pro', 'boo', 'diff', '3d 1g']) {
    assert.equal(isNarrative(formula), false, formula);
  }
});

test('the narrative reader refuses what is not narrative, with the place', () => {
  const error = (formula: string): unknown => {
    try {
      parseNarrative(formula);
    } catch (e) {
      if (e instanceof DiceError) return said(e.detail);
      throw e;
    }
    return 'read';
  };
  assert.deepEqual(error(''), ['empty']);
  assert.deepEqual(error('w'), ['unexpected', 'w', 1]);
  assert.deepEqual(error('3d'), ['unexpected', 'd', 2]);
  assert.deepEqual(error('2g1y+1'), ['unexpected', '+', 5]);
  assert.deepEqual(error('2d6'), ['unexpected', 'd', 2]);
  assert.deepEqual(error('2g '), ['endsEarly']);
  assert.deepEqual(error('2g 1'), ['endsEarly']);
  assert.deepEqual(error('2'), ['endsEarly']);
  assert.deepEqual(error('2g  1y'), ['unexpected', ' ', 4]);
  assert.deepEqual(error('2000000000g'), ['tooLarge', '2000000000']);
  assert.deepEqual(engine.check('2g1y', { notation: 'narrative' }), { ok: true, end: 4, notation: 'narrative' });
  assert.deepEqual(engine.check('2g 1d', { notation: 'narrative' }), { ok: true, end: 5, notation: 'narrative' });
  const failed = engine.check('2g1y+1', { notation: 'narrative' });
  assert.ok('error' in failed);
  // No notation of the engine reads it, so none is suggested.
  assert.equal('otherNotation' in failed, false);
  const rolledWrong = engine.tryRoll('3d', { notation: 'narrative' });
  assert.ok(!rolledWrong.ok && rolledWrong.otherNotation === 'obsidiandiceroller');
});

test('the notation says how the symbols cancel, count and show', () => {
  assert.deepEqual([narrative.name, narrative.hasSum, narrative.rules, narrative.suggestsOthers], ['narrative', false, undefined, true]);
  const rules = narrative.symbols;
  assert.ok(rules);
  assert.deepEqual(rules.cancels, [['success', 'failure'], ['advantage', 'threat']]);
  assert.deepEqual(rules.countsAs, [['triumph', 'success'], ['despair', 'failure']]);
  assert.deepEqual(rules.highlight, { max: 'triumph', min: 'despair' });
  assert.deepEqual(rules.order, ['success', 'failure', 'advantage', 'threat', 'triumph', 'despair', 'light', 'dark']);
  assert.deepEqual(symbols('2g1y').dice.map((die) => [die.start, die.end, die.count, die.name]), [[0, 2, 2, 'ability'], [2, 4, 1, 'proficiency']]);
});

// Results

test('each die is one draw, from left to right', () => {
  // 2g1y: two ability dice (8 faces) and a proficiency die (12 faces).
  const outcome = rolled('2g1y', { random: script(faces(8, 4), faces(8, 7), faces(12, 12)) });
  assert.equal(outcome.breakdown, '[2 Success, Success + Advantage][Triumph]');
  assert.deepEqual(tally(outcome), ['success 4', 'advantage 1', 'triumph 1']);
  assert.equal(outcome.highlight, 'max');
  assert.deepEqual(outcome.notes, []);
  assert.equal(outcome.average, false);
  assert.throws(() => rolled('2g1y', { random: script(faces(8, 4), faces(8, 7)) }), /ran out/);
});

test('success and failure cancel out, and so do advantage and threat', () => {
  // Ability: a success and an advantage. Difficulty: a failure and two threats (face 7, AA).
  const outcome = rolled('1g1g1d', { random: script(faces(8, 7), faces(8, 3), faces(8, 7)) });
  assert.equal(outcome.breakdown, '[Success + Advantage][Success][2 Threat]');
  assert.deepEqual(tally(outcome), ['success 2', 'threat 1']);
  // What cancels out is not shown: failure beats success, and threat beats advantage.
  const failing = rolled('1g2diff', { random: script(faces(8, 2), faces(8, 3), faces(8, 8)) });
  assert.deepEqual(tally(failing), ['failure 2', 'threat 1']);
});

test('everything cancelled shows nothing', () => {
  const outcome = rolled('1g1d', { random: script(faces(8, 2), faces(8, 2)) });
  assert.deepEqual(tally(outcome), []);
  assert.equal(outcome.breakdown, '[Success][Failure]');
  assert.equal(outcome.value.kind, 'tally');
  assert.equal(outcome.highlight, null);
  // Only blank faces, and no dice at all.
  assert.deepEqual(tally(rolled('1g', { random: () => 0 })), []);
  assert.deepEqual(tally(rolled('0g')), []);
});

test('a triumph also counts as a success, and a despair as a failure', () => {
  // A triumph is a success, against three failures: the failures win by two.
  const outcome = rolled('1y2diff', { random: script(faces(12, 12), faces(8, 3), faces(8, 2)) });
  assert.equal(outcome.breakdown, '[Triumph][2 Failure, Failure]');
  assert.deepEqual(tally(outcome), ['failure 2', 'triumph 1']);
  assert.equal(outcome.highlight, 'max');
  // Two triumphs, no failures.
  assert.deepEqual(tally(rolled('2y', { random: script(faces(12, 12), faces(12, 12)) })), ['success 2', 'triumph 2']);
  // A despair counts as a failure and cancels a success.
  assert.deepEqual(tally(rolled('1y1r', { random: script(faces(12, 4), faces(12, 12)) })), ['success 1', 'despair 1']);
});

test('a triumph and a despair together give the mixed highlight, and each alone its own', () => {
  const triumph = rolled('1y1d', { random: script(faces(12, 12), faces(8, 1)) });
  assert.equal(triumph.highlight, 'max');
  const despair = rolled('1r1g', { random: script(faces(12, 12), faces(8, 1)) });
  assert.equal(despair.highlight, 'min');
  const both = rolled('1y1r', { random: script(faces(12, 12), faces(12, 12)) });
  assert.equal(both.highlight, 'mixed');
  assert.deepEqual(tally(both), ['triumph 1', 'despair 1']);
  // An ordinary success gives no highlight.
  assert.equal(rolled('1y', { random: script(faces(12, 2)) }).highlight, null);
  // The highlight is of what was rolled, and not of what is left.
  const cancelled = rolled('1y3diff', { random: script(faces(12, 12), faces(8, 3), faces(8, 3), faces(8, 3)) });
  assert.equal(cancelled.highlight, 'max');
});

test('only the force: light and dark do not cancel each other', () => {
  const outcome = rolled('2w', { random: script(faces(12, 8), faces(12, 7)) });
  assert.deepEqual(tally(outcome), ['light 1', 'dark 2']);
  assert.equal(outcome.breakdown, '[Light, 2 Dark]');
  assert.equal(outcome.highlight, null);
  assert.deepEqual(tally(rolled('3w', { random: script(faces(12, 10), faces(12, 11), faces(12, 12)) })), ['light 6']);
});

test('the breakdown puts the faces where the dice were written, and keeps the spaces', () => {
  assert.equal(rolled('3pro boo', { random: script(faces(12, 1), faces(12, 12), faces(12, 6), faces(6, 3)) }).breakdown, '[–, Triumph, Advantage] [2 Advantage]');
  assert.equal(rolled('0g').breakdown, '[]');
  assert.equal(rolled('0g1y', { random: script(faces(12, 2)) }).breakdown, '[][Success]');
  assert.equal(rolled('GgPp', { random: () => 0 }).breakdown, '[–][–][–][–]');
});

test('the symbols are named by the request, and the tally keeps its codes', () => {
  const symbolName = (symbol: string): string => `<${symbol}>`;
  const outcome = rolled('1g1y', { random: script(faces(8, 7), faces(12, 12)), symbolName });
  assert.equal(outcome.breakdown, '[<success> + <advantage>][<triumph>]');
  assert.deepEqual(tally(outcome), ['success 2', 'advantage 1', 'triumph 1']);
});

test('a single die with a number rolls, and the others of the same die are separate draws', () => {
  const outcome = rolled('3w', { random: script(faces(12, 1), faces(12, 7), faces(12, 12)) });
  assert.equal(outcome.breakdown, '[Dark, 2 Dark, 2 Light]');
  assert.deepEqual(tally(outcome), ['light 2', 'dark 3']);
});

// Limits, the average and names

test('the limit of 10,000 dice is checked before any die is drawn', () => {
  let draws = 0;
  const counting = () => {
    draws++;
    return 0;
  };
  assert.throws(() => rolled('10001g', { random: counting }), failsWith('tooManyDice', 10000));
  assert.throws(() => rolled('5000g5000y1b', { random: counting }), failsWith('tooManyDice', 10000));
  assert.equal(draws, 0);
  rolled('10000g', { random: counting });
  assert.equal(draws, 10000);
});

test('the average is not available for narrative dice', () => {
  for (const formula of ['2g1y', '0g', '1w']) {
    assert.throws(() => rolled(formula, { average: true }), failsWith('averageSymbols'), formula);
  }
  const result = engine.tryRoll('2g1y', { notation: 'narrative', average: true });
  assert.ok('error' in result && result.error.code === 'averageSymbols');
});

test('a narrative saved formula is a result on its own, and an error in a sum', () => {
  const resolve = (name: string): Resolved | undefined => (name === 'skill' ? { formula: '2g1y', notation: 'narrative' } : undefined);
  const options = { notation: 'obsidiandiceroller', resolve };
  const single = rolled('skill', { ...options, random: script(faces(8, 4), faces(8, 4), faces(12, 12)) });
  assert.deepEqual(tally(single), ['success 5', 'triumph 1']);
  assert.equal(single.breakdown, '[2 Success, 2 Success][Triumph]');
  const notNumber = failsWith('notNumber');
  assert.throws(() => rolled('skill+1', { ...options, random: () => 0 }), notNumber);
  assert.throws(() => rolled('2*skill', { ...options, random: () => 0 }), notNumber);
});

test('a narrative saved formula with an error shows the saved formula', () => {
  const resolve = (name: string): Resolved | undefined => (name === 'broken' ? { formula: '2g1y+1', notation: 'narrative' } : undefined);
  assert.throws(() => rolled('broken', { notation: 'obsidiandiceroller', resolve }), (e: unknown) => e instanceof DiceError && e.detail.code === 'savedFormula' && e.detail.vars.name === 'broken' && said(e.detail.vars.message).join() === 'unexpected,+,5');
});

test('a formula of 1 000 000 characters is refused at once, before it is read (Safeguard S5, S21)', () => {
  const started = performance.now();
  const result = engine.tryRoll('g'.repeat(1_000_000));
  assert.ok(!result.ok && result.error.code === 'tooLong');
  assert.throws(() => parseNarrative('g'.repeat(1001)), (e: unknown) => e instanceof DiceError && e.detail.code === 'tooLong');
  assert.ok(performance.now() - started < 500);
});

test("'auto' picks the narrative dice by their look", () => {
  // Another notation is the first one, so only the look can give the formula to this one.
  const auto = createEngine({ notation: ['auto', obsidiandiceroller, narrative] });
  for (const formula of ['2g1y', '3pro boo', '1w']) assert.equal(auto.check(formula).notation, 'narrative', formula);
  for (const formula of ['2d6', '4d6kh3', 'boo', 'd']) assert.equal(auto.check(formula).notation, 'obsidiandiceroller', formula);
});

test('a roll can be edited, and a letter that is another die in the new formula does not keep its face (Safeguard S66)', () => {
  const none = (): number => assert.fail('a die was rolled');
  const outcome = rolled('aap', { random: script(faces(8, 4, 5), faces(12, 12)) });
  assert.deepEqual(engine.roll(engine.edit(outcome), { random: none }).value, outcome.value);
  // Alone, `p` is a difficulty die; beside an `a`, it is a proficiency one.
  const parts = engine.edit(rolled('pp', { random: script(faces(8, 1, 2)) }));
  const [, second] = engine.preview([{ text: 'a' }, ...parts]);
  assert.deepEqual(second.dice.map((die) => [die.state, die.die]), [['new', 'proficiency'], ['new', 'proficiency'], ['discarded', 'difficulty'], ['discarded', 'difficulty']]);
});

test('the error of ordinary dice says which notation reads them', () => {
  const result = createEngine({ notation: [narrative, obsidiandiceroller] }).tryRoll('4d6kh3');
  assert.deepEqual([result.ok, !result.ok && result.notation, !result.ok && result.otherNotation], [false, 'narrative', 'obsidiandiceroller']);
});

test('a formula of exactly the limit of characters is read', () => {
  assert.deepEqual([4, 3].map((length) => engine.tryRoll('2g1y', { notation: 'narrative', limits: { length } }).ok), [true, false]);
});

test('the dice start at the start of the formula in the trace', () => {
  const { trace } = rolled('2g1y');
  assert.ok(trace?.kind === 'symbols');
  assert.deepEqual([trace.start, trace.end], [0, 4]);
});
