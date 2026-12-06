Status: done
Blocked by: 01

# Bivalue button

Add a button next to the keypad that selects every bivalue cell.

Accept: button visible, selection matches bivalue cells, nothing selected if none.

## Comments

**2026-12-06 (agent):** A bivalue button now sits as the fifth slot in the aux row next to the keypad (undo/redo/check/select). Its icon is a cell with "1 2". Clicking it replaces the selection with every empty cell that has exactly two candidates. It reuses the pure `bivalueCells`, which is already covered in `test.js`.

- [x] Button visible: it renders in `.controls-aux` at the same size as its neighbours. Checked in Chrome on https://sudokupad.app/sz0nt3gscs (v0.616.0).
- [x] Selection matches bivalue cells: a real click selected 13,17,20,54,60,63,67, the same as `bivalueCells`. Spot check: r2c5 = {7,8}. A prior selection (r1c1) was replaced.
- [x] Nothing selected if none: `deselect()` + `select([])` leaves 0 selected with no error. The pure none case is in `test.js`.

Notes:
- The button is added once at startup. If SudokuPad ever rebuilds the controls row, the button would vanish. Not seen in testing.
- If `.controls-aux` is missing, the button is skipped and the double-click features still work.
