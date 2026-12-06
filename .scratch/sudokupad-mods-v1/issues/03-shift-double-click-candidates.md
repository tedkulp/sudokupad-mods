Status: done
Blocked by: 02

# Shift + double-click selects candidate cells

Same handler as 02 with shiftKey: select cells where the digit is a candidate.

Accept: shift-double-click 5 selects exactly the empty cells where 5 is a candidate; grid unchanged.

## Comments

**2026-12-06 (agent):** Shift + double-clicking a keypad digit now selects every empty cell where that digit is a candidate. It uses the same dblclick handler as 02, and the grid is read after undoing the two clicks' entries. Pure `candidateCells` is covered in `test.js`.

- [x] Shift-double-click 5 selects exactly the empty cells where 5 is a candidate, and the grid is unchanged. Checked in Chrome on https://sudokupad.app/sz0nt3gscs (v0.616.0) with real shift + double-clicks, with and without a prior selection. The selection matched `candidateCells` exactly, given/normal/corner/centre were identical before and after, and the input tool stayed `normal`.

Notes:
- Same fragility as 02: if the undo baseline is missed, the clicks' entries would stay and skew candidates.
- Irregular-region puzzles not browser-checked (this feature doesn't use `boxes`).
