import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createArchive, createWindow } from './archive.mjs';

test('按编号读取不同馆藏版本会看到不同凭证', async () => {
  const records = JSON.parse(await readFile(new URL('records.json', import.meta.url), 'utf8'));
  const current = createArchive(records.ranges.south, createWindow(2));
  const old = createArchive(records.history.s1, createWindow(4));
  assert.throws(() => current.range(0, 12), /不提供/);
  assert.equal(current.lookup('s-39').source, '午前手稿');
  assert.equal(old.lookup('s-39').source, '旧册');
  assert.deepEqual(old.covers(0, 12), [[0, 6]]);
  assert.throws(() => current.covers(0, 6), /预算/);
});

test('两个馆区共享单次阅档额度，不能额外从另一边核证', async () => {
  const { ranges, window } = JSON.parse(await readFile(new URL('records.json', import.meta.url), 'utf8'));
  const consume = createWindow(window.units);
  const north = createArchive(ranges.north, consume);
  const south = createArchive(ranges.south, consume);
  assert.equal(north.range(0, 12).length, 2);
  assert.equal(south.lookup('s-39').evidence, 'reviewed');
  assert.deepEqual(north.covers(0, 12), [[0, 7]]);
  assert.throws(() => south.lookup('s-42'), /预算/);
  assert.deepEqual(north.events.map(({ balance }) => balance), [4, 0]);
  assert.equal(south.events[0].balance, 2);
});
