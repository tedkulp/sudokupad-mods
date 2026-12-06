Status: ready-for-agent
Blocked by: 01

# Double-click keypad digit selects matching cells

Listen for dblclick on `button.digit[data-control="value"]`. Undo any entries the two clicks made (track via `app.puzzle.on('act')`), then select cells with that digit placed or in a visible corner/centre mark. Fallback per spec if undo is flaky.

Accept: with and without a prior selection, double-clicking 5 selects all 5s and no grid content changes.
