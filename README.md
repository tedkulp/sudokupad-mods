# sudokupad-mods

A userscript that adds candidate-aware selection and mark helpers to [SudokuPad](https://sudokupad.app).

It works out which digits are still possible in each cell from the placed digits. It never reads the puzzle's solution. "Sees" follows what SudokuPad knows: rows, columns, boxes, extra regions, cages, anti-knight, anti-king and diagonals.

## Features

- **Double-click a keypad digit**: selects every cell with that digit placed or in a corner/centre mark, plus unmarked empty cells where it's still possible. A marked cell without the digit is skipped, since you eliminated it there. The two clicks' own entries are undone first. Shift makes no difference.
- **Select bivalue cells**: selects every empty cell down to two digits. A cell with marks counts only its marks.
- **Autofill marks**: resets one mark type across the grid to match the placed digits, in one undo step. Wrong marks of that type are removed and missing ones added; the other type is left alone. Choose the mode in SudokuPad's settings under Gameplay → *Autofill marks*:
  - *Snyder (corner)* (default): corner marks become just the Snyder pairs (a digit with exactly two possible cells in a box)
  - *All candidates (corner)* or *All candidates (centre)*: every possible digit, as that mark type
- **Remove conflicting marks**: removes every corner and centre mark whose digit is already placed in a cell it sees, in one undo step. Works with *Check Pencilmarks* on or off.

The three buttons sit in a column to the right of SudokuPad's Digit / Corner / Centre buttons.

## Install

1. Install the [Tampermonkey](https://www.tampermonkey.net) browser extension.
2. Open **[sudokupad-mods.user.js](https://raw.githubusercontent.com/tedkulp/sudokupad-mods/main/sudokupad-mods.user.js)** and click **Install** in the Tampermonkey tab that appears.
   If you see the script's code instead, open Tampermonkey's dashboard, go to **Utilities → Import from URL**, and paste that link.
3. Open any puzzle on `sudokupad.app`.

Tampermonkey checks that URL for updates, so new versions arrive on their own.

## Limits

- It relies on SudokuPad's undocumented internals, checked against v0.616.0. A SudokuPad update can break it.
- Snyder-only corner marks (such as `1 2` while 7 is still possible) count as a cell's only digits. Bivalue selection and double-click both treat them that way.
- Thermo, arrow and other line constraints aren't used when working out possible digits.

## Development

The puzzle logic is a pure core at the top of the script, tested without a browser:

```sh
node test.js   # prints "ok"
```

Terms used in the code and docs are defined in [GLOSSARY.md](GLOSSARY.md).

Bump `@version` in the script header when releasing: Tampermonkey only updates installed copies when the version goes up.

## License

[MIT](LICENSE)
