/**
 * The rolls of `fixtures/recorded.json`, each one the same as when it was recorded: the formula, the seed, how many numbers
 * it took, the symbols, the breakdown, the highlight and the notes, or the code of the error.
 * Safeguard S41 (docs/safeguards.md): the file does not change to make a test pass.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { random } from 'diceglot';
import { engine } from './helpers.ts';

const bytes = readFileSync(new URL('./fixtures/recorded.json', import.meta.url));
const { rolls } = JSON.parse(bytes.toString('utf8')) as { rolls: [string, number, ...unknown[]][] };

test('the file of the recorded rolls has the same bytes', () => {
  assert.equal(createHash('sha256').update(bytes).digest('hex'), 'd60c3c6fc5ac665b4d40429d1e32529c554dd8a4daf4e5fd4f762f734518ae12');
});

test('every recorded roll is the same', () => {
  const wrong: string[] = [];
  for (const row of rolls) {
    const [formula, seed] = row;
    const got = engine.tryRoll(formula, { random: random.seeded(seed, 'mulberry32') });
    const now = got.ok
      ? [formula, seed, got.draws.length, got.value.kind === 'tally' && got.value.items.map((item) => [item.symbol, item.count]), got.breakdown, got.highlight, ...(got.notes.length > 0 ? [got.notes.map((note) => note.text)] : [])]
      : [formula, seed, got.error.code];
    if (JSON.stringify(now) !== JSON.stringify(row)) wrong.push(`${JSON.stringify(row)} is now ${JSON.stringify(now)}`);
  }
  assert.ok(rolls.length === 700);
  assert.deepEqual(wrong.slice(0, 5), []);
});
