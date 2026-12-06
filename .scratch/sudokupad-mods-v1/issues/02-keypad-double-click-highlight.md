Status: done
Blocked by: 01

# Double-click keypad digit selects matching cells

Listen for dblclick on `button.digit[data-control="value"]`. Undo any entries the two clicks made (track via `app.puzzle.on('act')`), then select cells with that digit placed or in a visible corner/centre mark. Fallback per spec if undo is flaky.

Accept: with and without a prior selection, double-clicking 5 selects all 5s and no grid content changes.

## Comments

**2026-12-06 (agent):** Double-clicking a keypad digit (`button.digit[data-control="value"]`) undoes what the clicks entered, then selects every cell with that digit placed or in a visible corner/centre mark. Pure `showsDigit` is covered in `test.js`.

- [x] With a prior selection, double-clicking 5 selects all 5s and the grid is unchanged. Checked in Chrome on https://sudokupad.app/sz0nt3gscs (v0.616.0) with real mouse double-clicks and with synthetic two-click sequences, covering a given 5, an entered 5, a corner 5 and a centre 5.
- [x] Without a prior selection: same result.

How undo works: this doesn't use `on('act')`. The undo-stack length is recorded on the first click's capture-phase pointerdown/mousedown. On dblclick it calls `app.undoOnce()` back to that length, at most 2 entries (one per click), so a stale baseline can't undo the solver's real moves. The spec's fallback wasn't needed.

Notes:
- Undone entries land on SudokuPad's redo stack, the same as pressing Undo.
- Shift + double-click is ignored here so that ticket 03 can handle it.
- I couldn't test a slow OS double-click (one longer than the browser's own timing) with the available tools.
- `buildGrid` is unused until tickets 03–05. The ticket-01 candidates debug log has been removed.
