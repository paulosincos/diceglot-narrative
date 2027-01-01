/** What the tables of the notation page say is what the dice do. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import type { PartDie, RandomSource } from 'diceglot';
import { engine, faces, rolled, script } from './helpers.ts';

const page = readFileSync(new URL('../docs/notation.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
/** The cells of each line of the table that starts with this header. */
const table = (header: string): string[][] => page.split(header)[1].trimStart().split('\n\n')[0].split('\n').filter((line) => !/^\|(?: ---| *$)/.test(line) && !header.startsWith(line)).map((line) => line.split('|').slice(1, -1).map((cell) => cell.trim()));
const inCode = (text: string): string[] => [...text.matchAll(/`([^`]+)`/g)].map(([, found]) => found);

const written = table('| Die | Faces | Letters (upper or lower case) | Words |');
const faced = table('| Die | Faces |\n');
const SYMBOLS: Record<string, string> = { S: 'success', F: 'failure', V: 'advantage', A: 'threat', T: 'triumph', D: 'despair', L: 'light', E: 'dark' };
/** A formula with one die of this kind. The `p` is a proficiency or a difficulty die by what is beside it, so the other letter is used. */
const ONE: Record<string, string> = { Ability: '1g', Proficiency: '1y', Difficulty: '1diff', Challenge: '1r', Boost: '1b', Setback: '1s', Force: '1w' };

/** The dice of a formula, as `edit` gives them: each one has its kind and its symbols. */
const diceOf = (formula: string, random: RandomSource | (() => number)): readonly PartDie[] => engine.edit(rolled(formula, { random }))[0].dice ?? [];

test('each die has the faces that the page says', () => {
  assert.deepEqual(faced.map(([die]) => die).sort(), Object.keys(ONE).sort());
  for (const [die, list] of faced) {
    const shown = list.split(', ');
    assert.equal(String(shown.length), written.find(([name]) => name === die)?.[1], `the number of faces of ${die}`);
    shown.forEach((face, i) => {
      const [shownDie] = diceOf(ONE[die], script(faces(shown.length, i + 1)));
      assert.deepEqual(shownDie.symbols, face === '–' ? [] : [...face].map((letter) => SYMBOLS[letter]), `${die}, face ${i + 1}`);
    });
  }
});

test('each letter and each word writes the die that the page says', () => {
  const types = (formula: string): string[] => diceOf(formula, () => 0).map((one) => one.die);
  for (const [die, , letters, words] of written) {
    for (const name of [...inCode(letters), ...inCode(words)]) {
      // See "p below" in the page, and a `d` is a die only after another one.
      if (name === 'p' || name === 'd') continue;
      assert.deepEqual(types(`1${name}`), [die.toLowerCase()], name);
    }
  }
  assert.deepEqual(types('2g1y1p'), ['ability', 'ability', 'proficiency', 'difficulty']);
  assert.deepEqual(types('1a2p'), ['ability', 'proficiency', 'proficiency']);
  assert.deepEqual(types('1diff1p'), ['difficulty', 'proficiency']);
  assert.deepEqual(types('1g1d'), ['ability', 'difficulty']);
  for (const formula of ['2g1y1p', '1a2p', '1diff1p']) assert.ok(page.includes(`\`${formula}\``), formula);
});
