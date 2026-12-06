// Run: node test.js
const assert = require('node:assert');
const { candidates, candidateCells, bivalueCells, snyderPairs, showsDigit, digitCells, autofillPlan, conflictPlan } = require('./sudokupad-mods.user.js');

// Plain 9x9 sudoku grid model: row/col/box "sees", digits from a string ('.' = empty).
function classicGrid(str) {
  const rc = i => [Math.floor(i / 9), i % 9];
  const box = i => { const [r, c] = rc(i); return Math.floor(r / 3) * 3 + Math.floor(c / 3); };
  const idx = [...Array(81).keys()];
  return {
    digits: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    placed: [...str].map(ch => (ch === '.' ? null : Number(ch))),
    seen: idx.map(i => idx.filter(j => j !== i && (rc(i)[0] === rc(j)[0] || rc(i)[1] === rc(j)[1] || box(i) === box(j)))),
    boxes: [...Array(9).keys()].map(b => idx.filter(i => box(i) === b)),
  };
}

const g = classicGrid(
  '53..7....' +
  '6..195...' +
  '.98....6.' +
  '8...6...3' +
  '4..8.3..1' +
  '7...2...6' +
  '.6....28.' +
  '...419..5' +
  '....8..79'
);

// r1c3: row has 5,3,7; col has 8; box has 5,3,6,9,8 -> {1,2,4}
assert.deepStrictEqual(candidates(g, 2), [1, 2, 4]);
// Placed cells have no candidates.
assert.deepStrictEqual(candidates(g, 0), []);
// r5c5: row 4,8,3,1; col 7,9,6,2,1,8; box 6,8,3,2 -> {5}
assert.deepStrictEqual(candidates(g, 40), [5]);

// Tiny fixture: box 0 has 1-6 placed; its r3 cells (18,19,20) each allow 7,8,9 -> no pairs.
const top = '123......' + '456......';
assert.ok(!snyderPairs(classicGrid(top + '.'.repeat(63))).some(p => p.box === 0));
// A 7 at r4c1 (index 27) knocks 7 out of r3c1 -> Snyder pair 7 in box 0 = r3c2, r3c3.
const tiny = classicGrid(top + '.'.repeat(9) + '7' + '.'.repeat(53));
assert.deepStrictEqual(snyderPairs(tiny).filter(p => p.box === 0), [{ box: 0, digit: 7, cells: [19, 20] }]);

// Bivalue: in that fixture only r3c1 is down to two (8, 9).
assert.deepStrictEqual(bivalueCells(tiny), [18]);
assert.deepStrictEqual(bivalueCells(classicGrid('.'.repeat(81))), []);
// With marks: a marked cell counts its marks (corner + centre) minus digits placed digits rule out.
const bm = tiny.placed.map(() => ({ corner: [], centre: [] }));
bm[19].corner = [7, 8];         // candidates 7,8,9 but marked 7 8 -> bivalue
bm[20].centre = [7, 8, 9];      // three marks -> not bivalue
bm[18].corner = [1, 2, 8];      // bivalue unmarked (8,9), but 1,2 are placed in its box -> 8 only -> not bivalue
bm[22].corner = [7]; bm[22].centre = [8]; // corner + centre union -> bivalue
assert.deepStrictEqual(bivalueCells(tiny, bm).filter(i => [18, 19, 20, 22].includes(i)), [19, 22]);
assert.deepStrictEqual(bivalueCells(tiny, tiny.placed.map(() => ({ corner: [], centre: [] }))), [18]); // no marks = as before

// candidateCells: empty cells where the digit is a candidate. In tiny, 7 is out of row 4, col 1 and box 3.
const sevens = candidateCells(tiny, 7);
assert.ok(!sevens.includes(27) && !sevens.includes(0) && !sevens.includes(18) && !sevens.includes(28));
assert.ok(sevens.includes(19) && sevens.includes(20));

// showsDigit: placed digit wins; marks only count in empty cells.
assert.ok(showsDigit({ placed: 5, corner: [], centre: [] }, 5));
assert.ok(!showsDigit({ placed: 3, corner: [5], centre: [5] }, 5));
assert.ok(showsDigit({ placed: null, corner: [1, 5], centre: [] }, 5));
assert.ok(showsDigit({ placed: null, corner: [], centre: [5] }, 5));
assert.ok(!showsDigit({ placed: null, corner: [1], centre: [2] }, 5));

// digitCells: placed, shown in a mark, or a candidate in a cell with no marks. In tiny, 7 is placed at 27.
const dm = tiny.placed.map(() => ({ corner: [], centre: [] }));
dm[0].corner = [7];         // placed 1 with a hidden 7 -> excluded
dm[28].centre = [7];        // r4c2 sees the 7 (conflicting mark) -> included
dm[19].corner = [8, 9];     // candidate 7, but its marks leave it out (eliminated) -> excluded
const d7 = digitCells(tiny, dm, 7);
assert.ok([27, 28, 20].every(i => d7.includes(i))); // 20: unmarked candidate
assert.ok(!d7.includes(0) && !d7.includes(18) && !d7.includes(19)); // 18: empty, unmarked, 7 not a candidate
assert.deepStrictEqual(d7, [...sevens.filter(i => i !== 19), 27, 28].sort((a, b) => a - b)); // exactly
dm[45].corner = [7];        // marked and a candidate -> listed once
assert.strictEqual(digitCells(tiny, dm, 7).filter(i => i === 45).length, 1);

// autofillPlan: resets the mode's mark type to what the mode computes; the other type is untouched.
// Removals come first, then adds, grouped by (type, digit). No marks anywhere = fresh grid.
const noMarks = grid => grid.placed.map(() => ({ corner: [], centre: [] }));
const box0 = plan => plan.filter(w => w.cells.every(i => tiny.boxes[0].includes(i)));
// Snyder: the 7 pair in box 0 gets corner-marked.
assert.deepStrictEqual(box0(autofillPlan(tiny, noMarks(tiny), 'snyder')), [{ type: 'corner', digit: 7, cells: [19, 20] }]);
// A stray corner 7 elsewhere in box 0 is removed and the pair still written; centre marks are left alone.
const m7 = noMarks(tiny); m7[18].corner = [7]; m7[19].corner = [7]; m7[18].centre = [8];
assert.deepStrictEqual(box0(autofillPlan(tiny, m7, 'snyder')), [
  { type: 'corner', digit: 7, cells: [18] },
  { type: 'corner', digit: 7, cells: [20] },
]);

// All candidates: every empty cell's marks of that type become exactly its candidates.
const plan = autofillPlan(tiny, noMarks(tiny), 'centre');
assert.ok(plan.every(w => w.type === 'centre'));
const written = (pl, i) => pl.filter(w => w.cells.includes(i)).map(w => w.digit);
assert.deepStrictEqual(written(plan, 18), [8, 9]);
assert.deepStrictEqual(written(plan, 0), []); // placed
// r3c1 (18) has candidates 8, 9: a conflicting 1 is removed, 8 kept, 9 added; its corner marks are untouched.
const c1 = noMarks(tiny); c1[18].centre = [1, 8]; c1[18].corner = [1];
const cp = autofillPlan(tiny, c1, 'centre');
assert.deepStrictEqual(cp.filter(w => w.cells.includes(18)), [
  { type: 'centre', digit: 1, cells: [18] },
  { type: 'centre', digit: 9, cells: cp.find(w => w.digit === 9).cells },
]);
// Hidden marks under a placed digit and marks outside the puzzle's digits are left alone.
const c2 = noMarks(tiny); c2[0].corner = [5]; c2[18].corner = [0, NaN, 8, 9];
assert.ok(!autofillPlan(tiny, c2, 'corner').some(w => w.cells.includes(0) || w.cells.includes(18)));

// Running twice changes nothing. apply mirrors SudokuPad: remove if every target holds the digit, else add.
const apply = (marks, plan) => {
  for (const w of plan) {
    const all = w.cells.every(i => marks[i][w.type].includes(w.digit));
    w.cells.forEach(i => { marks[i][w.type] = all ? marks[i][w.type].filter(d => d !== w.digit) : [...marks[i][w.type], w.digit]; });
  }
  return marks;
};
for (const mode of ['snyder', 'corner', 'centre']) {
  const marks = apply(noMarks(g), autofillPlan(g, noMarks(g), mode));
  assert.deepStrictEqual(autofillPlan(g, marks, mode), [], mode);
  // From messy marks too: every write is all-add or all-remove, so the reset lands in one pass.
  const messy = noMarks(g); messy[2][mode === 'centre' ? 'centre' : 'corner'] = [1, 7, 9]; messy[3].corner = [5];
  assert.deepStrictEqual(autofillPlan(g, apply(messy, autofillPlan(g, messy, mode)), mode), [], mode);
}

// conflictPlan: removals of marks whose digit a placed digit in a seen cell rules out.
// tiny: box 0 has 1-6 placed, 7 at r4c1 (27). r3c1 (18) candidates 8,9.
const cm = noMarks(tiny);
cm[18].corner = [1, 8];   // 1 placed in its box -> conflicting; 8 is a candidate -> kept
cm[18].centre = [7, 9];   // 7 placed in its column -> conflicting; 9 kept
cm[19].corner = [7];      // 7 is still a candidate at r3c2 -> kept
cm[0].corner = [2]; cm[0].centre = [3]; // hidden under a placed 1 -> ignored
assert.deepStrictEqual(conflictPlan(tiny, cm), [
  { type: 'corner', digit: 1, cells: [18] },
  { type: 'centre', digit: 7, cells: [18] },
]);
// Same (type, digit) across cells groups into one write.
const cm2 = noMarks(tiny); cm2[18].corner = [7]; cm2[36].corner = [7]; // r5c1 sees the 7 at r4c1
assert.deepStrictEqual(conflictPlan(tiny, cm2), [{ type: 'corner', digit: 7, cells: [18, 36] }]);
// Marks outside the puzzle's digits (0, letters read as NaN) aren't ruled out by a placed digit -> kept.
const cm3 = noMarks(tiny); cm3[18].corner = [0, NaN]; cm3[18].centre = [10];
assert.deepStrictEqual(conflictPlan(tiny, cm3), []);
// Nothing conflicts -> empty plan; autofilled marks never conflict.
assert.deepStrictEqual(conflictPlan(tiny, noMarks(tiny)), []);
assert.deepStrictEqual(conflictPlan(g, apply(noMarks(g), autofillPlan(g, noMarks(g), 'corner'))), []);

console.log('ok');
