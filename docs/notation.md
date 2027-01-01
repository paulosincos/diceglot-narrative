# The narrative notation

These are the dice of Genesys and Star Wars (Fantasy Flight narrative dice), written as the Dice Roller plugin writes them: `2g1y1p`, `3pro boo`. It is a notation of its own, named `narrative`. A narrative die does not give a number: it gives symbols, such as success, advantage or triumph, and the result is the list of symbols that are left after the ones that cancel each other are removed.

You do not need to program to read this page, except for the last parts. The [README](../README.md) says how a program uses it. The "Try it" links open the playground of [diceglot](https://github.com/paulosincos/diceglot), the engine that rolls it.

## In short, for players

| Formula | What it does | Try it |
| --- | --- | --- |
| `2g1y1p` | two ability dice, one proficiency die and one difficulty die | [Try it](https://paulosincos.github.io/diceglot/#v=1&f=MmcxeTFw&n=narrative) |
| `3pro boo` | three proficiency dice and one boost die | [Try it](https://paulosincos.github.io/diceglot/#v=1&f=M3BybyBib28&n=narrative) |
| `ggp` | with no number, one die each: two ability and one difficulty | [Try it](https://paulosincos.github.io/diceglot/#v=1&f=Z2dw&n=narrative) |
| `1w` | one force die (a number is needed when there is a single die) | [Try it](https://paulosincos.github.io/diceglot/#v=1&f=MXc&n=narrative) |
| `0g` | zero dice: nothing is rolled | [Try it](https://paulosincos.github.io/diceglot/#v=1&f=MGc&n=narrative) |

```
dice    := digits? (word | letter)
formula := dice (' '? dice)*
```

| Die | Faces | Letters (upper or lower case) | Words |
| --- | --- | --- | --- |
| Ability | 8 | `g`, `a` | |
| Proficiency | 12 | `y`, `p` (see below) | `pro` |
| Difficulty | 8 | `p`, `d` | `diff` |
| Challenge | 12 | `r`, `c` | |
| Boost | 6 | `b` | `boo` |
| Setback | 6 | `s`, `k` | `sb`, `blk` |
| Force | 12 | `w`, `f` | |

- **Without a number, it is one die:** `ggp` is two ability dice and one difficulty die. With a number, it is that many dice: `2g1y`. Zero is valid and rolls nothing (`0g`).
- **Words are only valid in lower case, and the longest one wins:** `sb` is one die, and not an `s` and a `b`. Where `sb` cannot be the word, as in `sblk` and `sboo`, it is an `s` followed by the word. `Sb`, with a capital `S`, is two dice.
- **`p` is proficiency** when the formula has an `a`, `c` or `d` anywhere (including the `d` of `diff`), and **difficulty** in the other cases. In `2g1y1p`, the `p` is difficulty. In `1a2p`, it is proficiency. In `1diff1p`, `diff` is difficulty and `p` is proficiency.
- **At most one space between two dice,** and none before the first or after the last.
- **Letters and words do not mix with calculations:** `2g1y+1` is not narrative.

### When a formula is narrative

The **whole** formula is made of narrative dice, and has two dice or more, or a single one **with a number** (`1w`, `3pro`). `w` alone is not: Dice Roller does not accept a single die either, and the Force die is often rolled alone, so the number is required.

```
letter = [GgAaYyPpRrCcBbKkWwFfSs]        without the d
word   = pro|diff|boo|blk|sb
^(?!sb$)(?:\d*(?:word|letter)(?: ?\d*(?:word|letter|[Dd]))+|\d+(?:word|letter))$
```

- **The formula cannot start with the letter `d`** for a die, as in Dice Roller. `1dS`, `4dF` and `3d` are ordinary dice, and `d` is a name. The word `diff` can come first: `diff boo`.
- **No formula that a notation of the engine reads becomes narrative.** The tests check it with every text of up to 4 characters of the alphabet above, plus `d`, `o`, `i`, `l`, digits and space (`tests/narrative-exhaustive.test.ts`, with `NARRATIVE_FULL=1`). A name (`cab`, `gd`) may also have the shape of narrative dice: the program chooses.

A deliberate difference from Dice Roller: there, a defect turns `diff` into proficiency. Here, `diff` is difficulty, as its documentation says.

## Faces

From face 1 to the last one. S success, F failure, V advantage, A threat, T triumph, D despair, L light, E dark, `–` blank.

| Die | Faces |
| --- | --- |
| Boost | –, –, VV, V, SV, S |
| Setback | –, –, F, F, A, A |
| Ability | –, S, S, SS, V, V, SV, VV |
| Difficulty | –, F, FF, A, A, A, AA, FA |
| Proficiency | –, S, S, SS, SS, V, SV, SV, SV, VV, VV, T |
| Challenge | –, F, F, FF, FF, A, A, FA, FA, AA, AA, D |
| Force | E, E, E, E, E, E, EE, L, L, LL, LL, LL |

## Result

- **Success and failure cancel each other, and so do advantage and threat.** The other symbols do not cancel.
- **A triumph is also worth a success**, and a despair a failure. The triumph stays in the list: `2 Success, 1 Triumph`.
- Only the symbols that are left show, in this order: success or failure, advantage or threat, triumph, despair, light, dark. With none, or with a count of zero (`0g`), the result is **empty** (`items: []`), and the program shows "Nothing".
- **Highlight:** a triumph is `max`, a despair is `min`, and both, `mixed`. A plain success does not highlight. It counts what came out on the dice, before the symbols cancel.
- **Breakdown:** each written die is replaced by the faces that came out, one per die: `[Success, Success + Advantage][–][2 Threat]`. A die written with a count of zero shows `[]`.
- **Limit:** each die counts in the limit of dice (10,000 by default, configurable: see the [configuration guide](https://github.com/paulosincos/diceglot/blob/main/docs/guides/configuration.md)), checked **before** drawing the first one: `10001g` and `5000g5000y1b` give `tooManyDice` without drawing anything. The text of a roll has a limit too (`limits.output`), and thousands of dice with many symbols can go over it, with `tooMuchOutput`. Each die is one draw, from left to right.
- **With `average`,** it gives `averageSymbols`, even in `0g`.
- **A narrative saved formula:** it can be used by name. Alone, it gives its result; in a function that repeats it, such as `repeat(3, skill)`, it gives one result for each time; in a calculation, in a group, in `max` or in `min`, it gives `notNumber`. The formula around it needs a notation that has names and, for these cases, functions and groups.
