# diceglot-narrative

The narrative dice of Genesys and Star Wars for [diceglot](https://github.com/paulosincos/diceglot), a dice engine for JavaScript and TypeScript: `2g1y1p`, `3pro boo`, `1w`.

This is an independent project. It is not affiliated with, endorsed by or sponsored by the owners of Genesys or Star Wars. The names only say which dice these are, and they belong to their owners.

## Install

```sh
npm install diceglot diceglot-narrative
```

It needs version 2 of diceglot, from 2.0.0 on.

## Use

Give the notation to the engine, alone or with others:

```ts
import { createEngine, obsidiandiceroller } from 'diceglot';
import { narrative } from 'diceglot-narrative';

const engine = createEngine({ notation: ['auto', obsidiandiceroller, narrative] });

const outcome = engine.roll('2g1y1p');
outcome.breakdown; // such as [Success, Success + Advantage][Triumph][Threat]
outcome.value; // the symbols that are left, such as 3 successes and 1 triumph

engine.roll('4d6kh3').total; // read by obsidiandiceroller
```

With `'auto'`, the engine picks narrative dice by the look of the formula, and the first notation of the list reads everything else. So put the notation of the other dice first, and not this one. Without `'auto'`, ask for it in the call: `engine.roll('2g1y1p', { notation: 'narrative' })`.

| Export | What it is |
| --- | --- |
| `narrative` | the notation, for the `notation` of the engine |
| `isNarrative(formula)` | is the whole formula narrative dice? |
| `NarrativeSymbol` | the type of the symbols: `success`, `failure`, `advantage`, `threat`, `triumph`, `despair`, `light`, `dark` |

`diceglot` is a peer dependency: the program and the notation must use the same copy of the engine.

## Versions

The package follows [semantic versioning](https://semver.org), at its own pace: its version says nothing about the one of the engine. The `peerDependencies` say which versions of `diceglot` it works with, now any 2.x from 2.0.0 on.

- **Major:** an export leaves or changes, a formula that was read is refused or means something else, the same random numbers give another result, or the package needs a new major version of `diceglot`.
- **Minor:** a new export, a new formula that is read, or a newer 2.x of `diceglot` is needed.
- **Patch:** a fix. A formula that did not do what [the notation page](docs/notation.md) says may change its result, and the [CHANGELOG](https://github.com/paulosincos/diceglot-narrative/blob/main/CHANGELOG.md) says so.

## Documentation

- [The notation](docs/notation.md): what can be written, the faces of each die and how the result is counted.
- [Safeguards](docs/safeguards.md), [decisions](docs/decisions.md) and [compromises](docs/compromises.md): the limits and the choices behind the code.
- [The guides of diceglot](https://github.com/paulosincos/diceglot/tree/main/docs): results, errors, limits, dice from outside and editing a roll work here as in any notation.

## Development

The tests use [diceglot](https://github.com/paulosincos/diceglot) from a folder beside this one. Clone it there, run `npm ci && npm run build` in it, and then `npm ci` here.

```sh
npm run check   # types
npm run lint
npm test
npm run build
npm run test:coverage   # with the floors
npm run test:package    # the packed file, as a program gets it
```

`NARRATIVE_FULL=1 npm test` tries every text of up to 4 characters of the alphabet of the dice, about 2.9 million.

## Credits and license

The parser is written with the public contract of diceglot, which was inspired by [Dice Rolls](https://github.com/perezamadorluisenrique-gif/dice-rolls) by Siulved54. It is under the [MIT license](https://github.com/paulosincos/diceglot-narrative/blob/main/LICENSE). The way the dice are written follows [Dice Roller](https://github.com/javalent/dice-roller), an Obsidian plugin; no code of it is here.

This is an independent project. It is not affiliated with, endorsed by or sponsored by the owners of Genesys, Star Wars or Dice Roller. These names are trademarks of their respective owners, and are used only to say which dice these are and how they are written.
