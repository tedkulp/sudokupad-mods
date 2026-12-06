# Spec: sudokupad-mods v1

Vocabulary: see `GLOSSARY.md`.

## Platform
- Single Tampermonkey userscript, `@match https://sudokupad.app/*`, `@grant none` (page context).
- Talks to SudokuPad internals: `Framework.getApp()`, `app.puzzle.cells`, `cell.propGet('given'|'normal'|'centre'|'corner')`, `app.act({type, arg})` with `groupstart`/`groupend` for single-undo, `Checker.getPuzzleInfo()` + `PuzzleTools.seenCageCells(cell, info)` for "sees", `Framework.addSetting` for settings. Internals are undocumented (verified against v0.616.0).
- Dev: Tampermonkey loads the local file. Later: GitHub raw URL with `@updateURL`.

## Candidates
- Digit d is a candidate in an empty cell unless a placed digit d sits in a cell it sees (rows, cols, boxes, extra regions, cages, anti-knight, anti-king, diagonals as SudokuPad knows them).
- Always computed; never derived from the solver's marks.
- Never read `app.currentPuzzle.solution`.

## Features
1. **Double-click keypad digit** (Shift ignored) → select every cell with that digit placed, in a visible corner/centre mark (conflicting marks included), or as a candidate in an empty cell with no marks (a marked cell without the digit had it eliminated).
2. *(merged into 1; Shift + double-click no longer has its own behaviour)*
3. **Autofill button** (next to keypad) → one undoable group that resets the setting's mark type to match the placed digits: in every empty cell, marks of that type become exactly what the mode computes (wrong ones removed, missing ones added). The other mark type, marks hidden under placed digits, and marks outside the puzzle's digits are untouched. Setting (3-way, SudokuPad settings menu):
   - *Snyder (corner)* (default): corner marks = the Snyder pairs (each box and digit with exactly 2 candidate cells); every other corner mark is removed.
   - *All candidates (corner)* / *All candidates (centre)*: marks of that type = every candidate of the cell.
4. **Bivalue button** (next to keypad) → select every bivalue cell. A cell with marks (corner or centre) counts only its marked candidates (marks ∩ candidates); an unmarked cell counts all its candidates. Snyder-only corner marks count too: known false positives.

5. **Remove conflicting marks button** (next to keypad) → one undoable group: remove every conflicting mark (corner and centre) in the grid. Works whether or not Check Pencilmarks is on.

## Double-click side effects
The two clicks enter the digit into any selected cells. Undo those entries, then select. Fallback if flaky: only act on double-click when nothing is selected.

## Out of scope
- Bad-mark flagging: use built-in "check pencilmarks" setting.
- Thermo/arrow/line logic: v2.
- Reading the embedded solution: never.
