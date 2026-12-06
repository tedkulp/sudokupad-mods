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

  const core = { candidates, bivalueCells, snyderPairs };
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

  Framework.getApp().then(app => {
    app.puzzle.on('act', (_, action) => {
      if (action.type !== 'select') return;
      const sel = app.puzzle.selectedCells;
      if (sel.length !== 1) return;
      const i = app.puzzle.cells.indexOf(sel[0]);
      console.log('[sudokupad-mods] candidates', i, candidates(buildGrid(app), i));
    });
  });
})();
