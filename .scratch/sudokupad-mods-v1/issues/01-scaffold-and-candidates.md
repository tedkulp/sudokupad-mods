Status: ready-for-agent


# Userscript scaffold + candidate engine

Create `sudokupad-mods.user.js` with Tampermonkey header, wait for `Framework.getApp()`. Implement pure functions: candidates(cell) from placed digits in seen cells; bivalue cells; Snyder pairs per box/digit. Leave one runnable Node assert check covering candidates and Snyder on a small fixture grid.

Accept: check passes; in browser console the script logs candidates for the selected cell.
