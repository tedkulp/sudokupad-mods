Status: done
Blocked by: 01

# Autofill button + mode setting

Add Autofill button next to the keypad and a 3-way setting via `Framework.addSetting` (Snyder corner default / All corner / All centre). Write marks inside one groupstart/groupend; add-only per spec skip rules. Restore the prior selection afterwards.

Accept: one undo reverts the whole autofill; running twice adds nothing new; each mode behaves per spec.

## Comments

**2026-12-06 (agent):** The Autofill button is now the sixth slot in the aux row next to the keypad. Its icon is a cell with corner marks 1, 2 and 3. The mode setting is "Autofill marks" under Settings > Gameplay, with the options Snyder (corner) (default), All candidates (corner) and All candidates (centre). A pure `autofillPlan(grid, marks, mode)` works out which marks to add, and is covered in `test.js`. The adapter writes each (mark type, digit) group by selecting its cells, all inside one groupstart/groupend, and then restores the selection.

- [x] One undo reverts the whole autofill: checked for all three modes on https://sudokupad.app/sz0nt3gscs (v0.616.0). The page went back to exactly its state before the autofill.
- [x] Running twice adds nothing: in the browser the second click changed no marks and added no undo entry, in all modes. `test.js` checks the same thing for all modes.
- [x] Each mode follows the spec: every planned mark showed up (Snyder 32 marks, all corner 156, all centre 158). Snyder skips a box/digit that already has a corner mark of that digit. All-candidates skips cells that already have marks of that type. Both are in `test.js`.
- [x] Prior selection restored: r1c1 + r5c5 stayed selected after each run.

Notes:
- SudokuPad drops unknown setting names from its saved settings when it loads, so the mode is also saved under its own `Framework.setData('spmautofill')` key and restored at startup.
- SudokuPad's mark actions need the digit as a string (`arg: String(digit)`). Writes run in `try/finally` so an error can't leave the undo group open.
- The mode is stored as a plain string. A value forced in through the URL (`?setting-spmautofill`) is not checked when you click.

**2026-12-06 (agent):** Fix: under Tampermonkey, clicking Autofill threw `Cannot read properties of undefined (reading 'length')`. Cause: `Framework.getApp()` resolves a tick before `app.init()` runs `initSettings`, so the script installed first. `initSettings` then reset `spmautofill` to `undefined`, and `onToggle` saved that over the stored choice. The browser test injected after init, so it missed this. Now `onToggle` saves only valid modes and puts an invalid value back from storage (default `snyder`), and the click checks the mode again. Reproduced and verified in the browser by running `Framework.initSettings` after install.
