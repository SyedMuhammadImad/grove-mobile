import test from 'node:test';
import assert from 'node:assert/strict';
import { csv } from '../src/exportCsv';
import type { Tree } from '../src/engine';

// Independent quoted-CSV reader: retain commas/newlines inside quoted cells.
function read(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') { if (quoted && text[i + 1] === '"') { cell += '"'; i++; } else quoted = !quoted; }
    else if (!quoted && c === ',') { row.push(cell); cell = ''; }
    else if (!quoted && c === '\r' && text[i + 1] === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; i++; }
    else cell += c;
  }
  assert.equal(quoted, false); row.push(cell); rows.push(row); return rows;
}
const tree = (note?: string, tag = 'Read'): Tree => ({ id: 'csv-one', startedAt: 1_700_000_000_000, endsAt: 1_700_001_500_000, finishedAt: 1_700_001_500_000, minutes: 25, species: 'oak', tag, outcome: 'grown', note });

test('CSV has unique headers aligned with every row, including legacy missing notes', () => {
  const rows = read(csv([tree('A reflection'), tree()]));
  assert.equal(rows[0].length, 9); assert.equal(new Set(rows[0]).size, 9);
  assert.deepEqual(rows.map(row => row.length), [9, 9, 9]);
  assert.equal(rows[0][8], 'intention_note'); assert.equal(rows[1][8], 'A reflection'); assert.equal(rows[2][8], '');
  assert.equal(read(csv([])).length, 1);
});

test('CSV round-trips commas, quotes, multiline reflections and Unicode', () => {
  const note = 'Read "deep work", then reflect\r\nTomorrow: 🌲';
  const rows = read(csv([tree(note, 'Study, writing')]));
  assert.equal(rows[1][4], 'Study, writing'); assert.equal(rows[1][8], note);
});

test('CSV neutralizes spreadsheet formulas in editable notes and tags', () => {
  for (const input of ['=SUM(1,2)', '+1+2', '-1+2', '@SUM(1,2)', '\t=1', '\r=1', '\n=1']) {
    const row = read(csv([tree(input, input)]))[1];
    assert.equal(row[4], `'${input}`); assert.equal(row[8], `'${input}`);
  }
});
