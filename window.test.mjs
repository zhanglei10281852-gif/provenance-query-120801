import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createArchive, createWindow } from './archive.mjs';

const request = JSON.parse(await readFile(new URL('access.json', import.meta.url), 'utf8'));

test('正式引证保留同一窗口预算，预览可取不同的原文', () => {
  function visit(preview) {
    const consume = createWindow(request.window.units);
    const directory = createArchive(request.sections.directory, consume);
    const library = createArchive(request.sections.library, consume);
    const rows = directory.range(0, 4);
    const early = library.lookup(preview);
    const proof = library.lookup(rows.find(({ role }) => role === 'formal').cite);
    const complete = directory.covers(0, 4);
    assert.throws(() => library.lookup('paper-1'), /预算/);
    return { early: early.id, proof: proof.id, complete };
  }
  assert.deepEqual(visit('oral-1'), { early: 'oral-1', proof: 'record-1', complete: [[0, 4]] });
  assert.deepEqual(visit('paper-1'), { early: 'paper-1', proof: 'record-1', complete: [[0, 4]] });
});
