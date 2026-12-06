Status: done


# Userscript scaffold + candidate engine

Create `sudokupad-mods.user.js` with Tampermonkey header, wait for `Framework.getApp()`. Implement pure functions: candidates(cell) from placed digits in seen cells; bivalue cells; Snyder pairs per box/digit. Leave one runnable Node assert check covering candidates and Snyder on a small fixture grid.

Accept: check passes; in browser console the script logs candidates for the selected cell.

## Comments

**2026-12-06 (agent):** Built `sudokupad-mods.user.js` (Tampermonkey header, waits for `Framework.getApp()`) with pure `candidates`, `bivalueCells`, `snyderPairs`, plus `test.js` (`node test.js` → `ok`).

- [x] Node check passes (covers candidates, Snyder, bivalue on fixture grids).
- [x] (see browser check below) **Needed a human in the browser:** "script logs candidates for the selected cell". The Chrome extension wasn't connected, so I couldn't run it. To check, load the script in Tampermonkey, open a classic puzzle, click one empty cell, and confirm `[sudokupad-mods] candidates <idx> [...]` is right. In particular, row/col/box digits must be excluded: that proves `Checker.getPuzzleInfo().cages` carries rows/cols/boxes, which `seenCageCells` relies on.

Unverified / deferred:
- Boxes for Snyder come from `currentPuzzle.regions`, falling back to default box geometry. Not checked against irregular puzzles (matters for ticket 05).
- Digits are assumed to be `1..cols`.

Status left at `claimed` until the browser check passes; flip it to `done` after that.

**2026-12-06 (agent):** Browser check passed in Chrome on https://sudokupad.app/sz0nt3gscs (v0.616.0). Selecting r1c2 logged `[sudokupad-mods] candidates 1 [4,5,7,9]`, which is correct. `Checker.getPuzzleInfo().cages` = 27 groups of 9 (rows/cols/boxes), so `seenCageCells` covers them. `currentPuzzle.regions` is undefined on this puzzle, so boxes came from the default-geometry fallback. Both criteria are met; status set to `done`.
