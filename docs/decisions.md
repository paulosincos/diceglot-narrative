# Decisions

The choices of design of this package. An id is never reused, and a decision changes only by a new one that names it.

| Id | Decision |
| --- | --- |
| DN1 | The notation is a package of its own and uses only the public contract of diceglot ([writing a notation](https://github.com/paulosincos/diceglot/blob/main/docs/guides/writing-a-notation.md)). `diceglot` is a peer dependency, so the notation and the program share one copy of the engine and of its `DiceError`. |
| DN2 | The dice are written as the Dice Roller plugin of Obsidian writes them. Where its code and its documentation disagree, the documentation counts: `diff` is a difficulty die. |
| DN3 | A single die needs its number (`1w`), because one letter or one word is more often a name. |
| DN4 | The recorded rolls are formulas of our own, made at random, with dice from a seed. |
| DN5 | The package follows [semantic versioning](https://github.com/paulosincos/diceglot-narrative/blob/main/README.md#versions) from 2.0.0 on, at its own pace. It starts at 2.0.0 with the stable version of the engine, and after that the two numbers are not kept equal: `peerDependencies` says which engine it works with. A new major version of the engine is a major version here too, because the program has to change it. |
| DN6 | The error of a formula may suggest another notation of the program (`suggestsOthers`). A program with the two kinds of dice gets `4d6kh3` with this notation selected, and the error said only that the `d` did not fit. This notation is never suggested by another one: its formulas are often names. |
| DN7 | The tests compare the code and the values of an error, and not its English text, which belongs to the engine and may change in a minor version. |
| DN8 | The five packages of notations have the same setup: the engine from a folder beside, so a package can use what the next version of the engine has; the types of the tests are checked; the coverage has floors; the CI tries the packed file, and runs the tests with the lowest and with the newest engine on npm that `peerDependencies` allows. To publish, one job tests and packs, and another one, which runs no code of a dependency, has the right to publish. |
