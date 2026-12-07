// ==UserScript==
// @name         sudokupad-mods
// @namespace    https://github.com/tedkulp/sudokupad-mods
// @version      0.2.0
// @description  Candidate-aware selection and autofill helpers for SudokuPad
// @match        https://sudokupad.app/*
// @license      MIT
// @grant        none
// @run-at       document-idle
// @updateURL    https://raw.githubusercontent.com/tedkulp/sudokupad-mods/main/sudokupad-mods.user.js
// @downloadURL  https://raw.githubusercontent.com/tedkulp/sudokupad-mods/main/sudokupad-mods.user.js
// ==/UserScript==

(() => {
  'use strict';

  // ---- Pure core. Grid model: {digits, placed: (number|null)[], seen: index[][], boxes: index[][]} ----

  const candidates = (grid, i) => {
    if (grid.placed[i] != null) return [];
    const taken = new Set(grid.seen[i].map(j => grid.placed[j]));
    return grid.digits.filter(d => !taken.has(d));
  };

  const candidateCells = (grid, d) =>
    grid.placed.map((_, i) => i).filter(i => candidates(grid, i).includes(d));

  // marks[i] = {corner, centre}, optional. A marked cell counts its marks (minus digits ruled out by
  // placed digits) instead of every candidate: the solver's marks are usually tighter.
  // ponytail: Snyder-only corner marks (e.g. 1 2 with 7 still open) count as the cell's digits too.
  const bivalueCells = (grid, marks) =>
    grid.placed.map((_, i) => i).filter(i => {
      const c = candidates(grid, i), m = marks ? [...marks[i].corner, ...marks[i].centre] : [];
      return (m.length ? c.filter(d => m.includes(d)) : c).length === 2;
    });

  const snyderPairs = grid => {
    const pairs = [];
    grid.boxes.forEach((box, b) => {
      const boxCands = box.map(i => [i, candidates(grid, i)]);
      for (const d of grid.digits) {
        const cells = boxCands.filter(([, c]) => c.includes(d)).map(([i]) => i);
        if (cells.length === 2) pairs.push({ box: b, digit: d, cells });
      }
    });
    return pairs;
  };

  // Marks are hidden under a placed digit, so only an empty cell's marks count.
  const showsDigit = ({ placed, corner, centre }, d) =>
    placed != null ? placed === d : corner.includes(d) || centre.includes(d);

  // Double-click selection: cells showing d (placed or a visible mark, conflicting ones included) plus
  // unmarked cells where d is a candidate. A marked cell without d had it eliminated, so it's skipped.
  // marks[i] = {corner, centre}.
  // ponytail: Snyder-only corner marks (e.g. 1 2 with d still open) hide d, as in bivalueCells.
  const digitCells = (grid, marks, d) => {
    const cand = new Set(candidateCells(grid, d));
    const unmarked = i => !marks[i].corner.length && !marks[i].centre.length;
    return grid.placed.map((_, i) => i)
      .filter(i => (cand.has(i) && unmarked(i)) || showsDigit({ ...marks[i], placed: grid.placed[i] }, d));
  };

  // Mark writes grouped by (type, digit): add(type, d, i), then done() -> [{type: 'corner'|'centre', digit, cells}].
  const markWrites = () => {
    const groups = new Map();
    return {
      add: (type, d, i) => {
        const k = type + d;
        if (!groups.has(k)) groups.set(k, { type, digit: d, cells: [] });
        groups.get(k).cells.push(i);
      },
      done: () => [...groups.values()],
    };
  };

  // Autofill writes: resets the mode's mark type in every empty cell to what the mode computes (removals
  // first, then adds); the other type is untouched. marks[i] = {corner, centre}. mode: 'snyder' (corner
  // marks = Snyder pairs only), or 'corner' / 'centre' = all candidates as that mark type.
  // Hidden marks under a placed digit and marks outside the puzzle's digits are left alone, as in conflictPlan.
  const autofillPlan = (grid, marks, mode) => {
    const type = mode === 'snyder' ? 'corner' : mode;
    const target = grid.placed.map((_, i) => new Set(mode === 'snyder' ? [] : candidates(grid, i)));
    if (mode === 'snyder') for (const { digit, cells } of snyderPairs(grid)) cells.forEach(i => target[i].add(digit));
    const remove = markWrites(), add = markWrites();
    grid.placed.forEach((p, i) => {
      if (p != null) return;
      const have = marks[i][type];
      for (const d of have) if (grid.digits.includes(d) && !target[i].has(d)) remove.add(type, d, i);
      for (const d of target[i]) if (!have.includes(d)) add.add(type, d, i);
    });
    return [...remove.done(), ...add.done()];
  };

  // Conflicting-mark removals: marks in empty cells whose digit isn't a candidate there.
  // Placed cells have no candidates, so their hidden marks are skipped explicitly. Marks outside the
  // puzzle's digits (a 7 in a 6x6, letters read as NaN) aren't candidates either, but no placed digit
  // rules them out, so they stay.
  const conflictPlan = (grid, marks) => {
    const { add, done } = markWrites();
    grid.placed.forEach((p, i) => {
      if (p != null) return;
      const c = candidates(grid, i);
      for (const type of ['corner', 'centre']) {
        for (const d of marks[i][type]) if (grid.digits.includes(d) && !c.includes(d)) add(type, d, i);
      }
    });
    return done();
  };

  const core = { candidates, candidateCells, bivalueCells, snyderPairs, showsDigit, digitCells, autofillPlan, conflictPlan };
  if (typeof module !== 'undefined') { module.exports = core; return; }

  // ---- SudokuPad adapter (page context) ----

  const placed = cell => {
    const v = cell.propGet('given') || cell.propGet('normal');
    return v ? Number(v) : null;
  };

  // Same shape rule SudokuPad uses for default regions (feature-showseencells.js).
  const regionShape = size => {
    let h = Math.floor(Math.sqrt(size));
    while (size % h !== 0 && h > 1) h--;
    return [h, size / h];
  };

  // ponytail: boxes come from currentPuzzle.regions ([[r,c],...] per region) when present,
  // else default box geometry. Unverified against irregular puzzles in the browser.
  const readBoxes = (app, rows, cols) => {
    const regions = app.currentPuzzle?.regions;
    if (Array.isArray(regions) && regions.length && Array.isArray(regions[0]?.[0])) {
      return regions.map(reg => reg.map(([r, c]) => r * cols + c));
    }
    const [rh, rw] = regionShape(cols), boxes = [];
    for (let i = 0; i < rows * cols; i++) {
      const r = Math.floor(i / cols), c = i % cols;
      const b = Math.floor(r / rh) * Math.floor(cols / rw) + Math.floor(c / rw);
      (boxes[b] ||= []).push(i);
    }
    return boxes;
  };

  const buildGrid = app => {
    const cells = app.puzzle.cells;
    const info = Checker.getPuzzleInfo();
    const index = new Map(cells.map((c, i) => [c, i]));
    const { rows, cols } = info;
    return {
      digits: [...Array(cols).keys()].map(n => n + 1),
      placed: cells.map(placed),
      // info.cages holds rows/cols/boxes/regions: SudokuPad's own Show Seen Cells relies on it.
      seen: cells.map((c, i) =>
        PuzzleTools.seenCageCells(c, info).map(s => index.get(s)).filter(j => j !== undefined && j !== i)),
      boxes: readBoxes(app, rows, cols),
    };
  };

  const cellState = cell => ({
    placed: placed(cell),
    corner: cell.propGet('corner').map(Number),
    centre: cell.propGet('centre').map(Number),
  });

  // Double-click a keypad digit (Shift ignored): undo whatever the two clicks entered, then select
  // the digit's cells (digitCells).
  const DIGIT_BUTTON = 'button.digit[data-control="value"]';
  const installDoubleClick = app => {
    const p = app.puzzle;
    let pending = null, baseline = null;
    // Capture phase runs before SudokuPad's own handler, so the stack length predates the click's entry.
    // pointerdown has no click count, so stash there and commit on the first click's mousedown (detail 1).
    document.addEventListener('pointerdown', ev => {
      if (ev.target.closest?.(DIGIT_BUTTON)) pending = p.undoStack.length;
    }, true);
    document.addEventListener('mousedown', ev => {
      if (ev.target.closest?.(DIGIT_BUTTON) && (ev.detail <= 1 || baseline == null)) baseline = pending;
    }, true);
    document.addEventListener('dblclick', ev => {
      const btn = ev.target.closest?.(DIGIT_BUTTON);
      if (!btn) return;
      // ponytail: undo-stack length is an undocumented internal. Each click adds at most one entry,
      // so never undo more than 2: a stale baseline can't eat the solver's real moves.
      for (let n = 0; baseline != null && p.undoStack.length > baseline && n < 2; n++) app.undoOnce();
      baseline = null;
      const d = Number(btn.dataset.value);
      app.deselect(); // app.select appends to the current selection
      // Grid is read after the undo, so the clicks' own entries don't knock out candidates.
      app.select(digitCells(buildGrid(app), p.cells.map(cellState), d).map(i => p.cells[i]));
    }, true);
  };

  // Our buttons sit beside SudokuPad's tool buttons (Digit/Corner/...). Icons share a cell-outline frame.
  const addToolButton = (id, title, svgBody, onClick) => {
    const btn = document.createElement('button');
    btn.id = id;
    btn.title = title;
    btn.innerHTML = '<div class="icon"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">'
      + '<rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2"/>'
      + svgBody + '</svg></div>';
    btn.addEventListener('click', onClick);
    // .controls-tool is a 4-row grid that flows into new columns, so these form their own column
    // right of Digit/Corner/Centre/Colour, in landscape and portrait alike.
    document.querySelector('.controls-tool')?.append(btn); // layout missing: lose the button, not the script
  };

  // Bivalue button: selects every bivalue cell. spm = sudokupad-mods, kept apart from SudokuPad's control-* ids.
  const installBivalueButton = app => addToolButton('control-spm-bivalue', 'Select bivalue cells',
    '<text x="12" y="16" font-size="9" font-family="sans-serif" text-anchor="middle">1 2</text>',
    () => {
      app.deselect(); // app.select appends to the current selection
      app.select(bivalueCells(buildGrid(app), app.puzzle.cells.map(cellState)).map(i => app.puzzle.cells[i]));
    });

  // Autofill button + its mode setting (SudokuPad settings > Gameplay).
  const AUTOFILL_SETTING = 'spmautofill'; // no hyphen: setting names become body classes matched by prefix
  const AUTOFILL_MODES = { snyder: 'Snyder (corner)', corner: 'All candidates (corner)', centre: 'All candidates (centre)' };
  const ACTION = { corner: 'pencilmarks', centre: 'candidates' }; // Puzzle.ToolToAction

  // Apply a plan as one undo group, then restore the selection. SudokuPad's mark actions toggle a digit
  // across the selection: they add it unless every selected cell already holds it, then remove it.
  // So each write must be all-add (no target holds the digit) or all-remove (every target holds it).
  const applyPlan = (app, plan) => {
    if (!plan.length) return; // nothing to do: no empty undo group
    const p = app.puzzle, saved = [...p.selectedCells];
    app.act({ type: 'groupstart' });
    try {
      // arg must be a string: SudokuPad calls val.toLowerCase() on it.
      for (const { type, digit, cells } of plan) {
        app.deselect();
        app.select(cells.map(i => p.cells[i]));
        app.act({ type: ACTION[type], arg: String(digit) });
      }
    } finally { // a throw must not leave the undo group open
      app.deselect();
      app.select(saved);
      app.act({ type: 'groupend' });
    }
  };

  const validMode = m => (Object.hasOwn(AUTOFILL_MODES, m) ? m : null);
  const storedMode = () => validMode(Framework.getData(AUTOFILL_SETTING)) ?? 'snyder';
  const installAutofill = app => {
    Framework.addSetting({
      group: 'gameplay', name: AUTOFILL_SETTING, content: 'Autofill marks', tag: 'multi',
      options: Object.entries(AUTOFILL_MODES).map(([value, content]) => ({ value, content })),
      style: 'display: flex; gap: 0.5rem;',
      // getApp() resolves a tick before app.init() runs initSettings, so this may install before or
      // after it. Before: initSettings resets the setting to undefined. After: it already dropped the
      // saved value as unknown. So the choice lives under its own storage key, and an invalid value
      // is put back from there instead of being saved.
      onToggle: val => (validMode(val)
        ? Framework.setData(AUTOFILL_SETTING, val)
        : Framework.setSetting(AUTOFILL_SETTING, storedMode())),
    });
    Framework.setSetting(AUTOFILL_SETTING, storedMode());

    addToolButton('control-spm-autofill', 'Autofill marks',
      '<text x="7" y="10" font-size="6" font-family="sans-serif">1</text>'
      + '<text x="17" y="10" font-size="6" font-family="sans-serif" text-anchor="end">2</text>'
      + '<text x="7" y="18" font-size="6" font-family="sans-serif">3</text>',
      () => {
        const mode = validMode(Framework.getSetting(AUTOFILL_SETTING)) ?? storedMode();
        applyPlan(app, autofillPlan(buildGrid(app), app.puzzle.cells.map(cellState), mode)); // removals, then adds
      });
  };

  // Remove-conflicting-marks button: decided from the grid, so it works with Check Pencilmarks on or off.
  const installConflictButton = app => addToolButton('control-spm-conflicts', 'Remove conflicting marks',
    '<text x="7" y="10" font-size="6" font-family="sans-serif">1</text>'
    + '<line x1="6" y1="18" x2="18" y2="6" stroke="currentColor" stroke-width="2"/>',
    () => applyPlan(app, conflictPlan(buildGrid(app), app.puzzle.cells.map(cellState)))); // all-remove

  Framework.getApp().then(app => { installDoubleClick(app); installBivalueButton(app); installAutofill(app); installConflictButton(app); });
})();
