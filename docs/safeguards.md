# Safeguards

A safeguard is a decision that limits something for security, stability, performance, memory, parity or compatibility. Never loosen or remove one on the way to something else, not even to make a test pass. Changing one is a decision of its own, in [decisions.md](decisions.md), that cites its id.

The ids are the ones of [diceglot](https://github.com/paulosincos/diceglot/blob/main/docs/safeguards.md), where the engine keeps its own: the limits of dice, steps and output, the checks of the tree and of the sources hold here too, and are not repeated. An id that starts here is never used there for another rule.

| Id | Rule | Why | Where | Guarded by |
| --- | --- | --- | --- | --- |
| S5, S21 | The reader refuses a formula over `limits.length` with `tooLong` before it does anything else. | A long text must cost nothing, even to a program that calls `read` by itself. | `src/parser.ts` | `tests/narrative.test.ts`, "a formula of 1 000 000 characters is refused at once, before it is read" |
| S41 | The dice, their faces and the way they are written are the ones of [the notation page](notation.md), and `diff` is always a difficulty die. The rolls of `tests/fixtures/recorded.json` do not change. | A person must get the same result from the same dice. | `src/parser.ts`, `tests/fixtures/recorded.json` | `tests/narrative.test.ts`, "each die has the faces of the table, from the first to the last"; `tests/recorded.test.ts`, "every recorded roll is the same" |
| S66 | When a roll is edited, a letter that is another die in the new formula does not keep its face: `p` is a difficulty die alone and a proficiency die beside an `a`. Each die has a `name`, which the engine compares. | A face of one die is not a face of the other. | `src/parser.ts` | `tests/narrative.test.ts`, "a roll can be edited, and a letter that is another die in the new formula does not keep its face" |
| SN1 | The expression of `isNarrative` never tries two readings of the same letters: an `s` before a `b` is not a die of its own. | Without it, a text such as `sbsbsb…!` takes a time that doubles with each pair. | `src/parser.ts` | `tests/narrative-exhaustive.test.ts`, "a long text that cannot be narrative is refused quickly, whatever its shape" |
| SN2 | No text that a notation of the engine reads as a formula is narrative dice, and `isNarrative` and the reader agree on every text. | `'auto'` must not take a formula from another notation. | `src/parser.ts` | `tests/narrative-exhaustive.test.ts` |
