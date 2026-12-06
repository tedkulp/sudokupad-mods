// ==UserScript==
// @name         sudokupad-mods
// @namespace    https://github.com/tedkulp/sudokupad-mods
// @version      0.1.0
// @description  Candidate-aware selection and autofill helpers for SudokuPad
// @match        https://sudokupad.app/*
// @grant        none
// @run-at       document-idle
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

  const bivalueCells = grid =>
    grid.placed.map((_, i) => i).filter(i => candidates(grid, i).length === 2);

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

  const core = { candidates, candidateCells, bivalueCells, snyderPairs, showsDigit };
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

  // Double-click a keypad digit: undo whatever the two clicks entered, then select matching cells
  // (with Shift: cells where the digit is a candidate).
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
      app.select(ev.shiftKey
        ? candidateCells(buildGrid(app), d).map(i => p.cells[i])
        : p.cells.filter(c => showsDigit(cellState(c), d)));
    }, true);
  };

  // Bivalue button: fifth slot in the aux row (undo/redo/check/select), selects every bivalue cell.
  const installBivalueButton = app => {
    const btn = document.createElement('button');
    btn.id = 'control-spm-bivalue'; // spm = sudokupad-mods, kept apart from SudokuPad's own control-* ids
    btn.title = 'Select bivalue cells';
    btn.innerHTML = '<div class="icon"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">'
      + '<rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2"/>'
      + '<text x="12" y="16" font-size="9" font-family="sans-serif" text-anchor="middle">1 2</text></svg></div>';
    btn.addEventListener('click', () => {
      app.deselect(); // app.select appends to the current selection
      app.select(bivalueCells(buildGrid(app)).map(i => app.puzzle.cells[i]));
    });
    document.querySelector('.controls-aux')?.append(btn); // layout missing: lose the button, not the script
  };

  Framework.getApp().then(app => { installDoubleClick(app); installBivalueButton(app); });
})();
