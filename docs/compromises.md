# Compromises

The decisions that a limit held back: a file that does not change, a safeguard or the compatibility. They are here to be looked at again, when the limit goes. The ones of the engine are in the [docs of diceglot](https://github.com/paulosincos/diceglot/blob/main/docs/compromises.md).

### CN1. A space at the end is an error that says that something is missing

- **We wanted:** `2g1y `, with a space at the end, to be read, or to say that the space does not fit.
- **What stopped it:** the recorded rolls, which do not change, have `4pro 2y ` with the code `endsEarly`.
- **What we did:** nothing changes. A program can take the spaces at the ends out before the roll.
- **To change it:** a decision that lets the recorded error of this case change. No roll would change.
- **Status:** open
