# Glossary

**Placed digit**: A digit occupying a cell, either a *given* (part of the puzzle) or *entered* by the solver.

**Corner mark**: A small digit drawn at the edge of a cell (SudokuPad "pencilmark"). With *Alternate Pencilmarks* on, each digit has a fixed position.

**Centre mark**: A small digit drawn in the middle of a cell (SudokuPad calls these "candidates"; we don't, see *Candidate*).

**Candidate**: A digit that is still possible in an empty cell given the placed digits in every cell it *sees*. A property of the cell, not something drawn.

**Sees**: Two cells see each other if they share a row, column, box, extra region, cage, or variant relation SudokuPad knows about (anti-knight, anti-king, diagonal).

**Bivalue cell**: An empty cell with exactly two candidates. If the cell has marks (corner or centre), only its marked candidates count.

**Conflicting mark**: A corner or centre mark in an empty cell whose digit is not a *candidate* there (the digit is placed in a cell it *sees*). SudokuPad draws these red when *Check Pencilmarks* is on.

**Snyder mark**: A corner mark recording that, within a box, a digit is a candidate in exactly two cells, and both are marked.

**Autofill**: Resetting one mark type across the whole grid to match the placed digits, in one undoable step. Either *Snyder* (default: Snyder marks only) or *all candidates* (every candidate of every empty cell), written as corner marks or as centre marks.
