import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loanDesk } from './cursor.mjs';

const source = JSON.parse(await readFile(new URL('costs.json', import.meta.url), 'utf8'));

test('实际借阅工作台允许按索引桶或原件编号组合，费用可观察', () => {
  function route(method) {
    const desk = loanDesk(source.window);
    const catalog = desk.open(source.catalog);
    const proof = desk.open(source.proof);
    const request = method === 'bucket' ? catalog.bucket('index').next() : catalog.locate('k2');
    const formal = proof.locate(request.value.key);
    const coverage = catalog.complete(0, 4);
    assert.equal(formal.value.text, '登载原文');
    assert.deepEqual(coverage, [[0, 4]]);
    desk.release(formal.lease);
    desk.release(request.lease);
    return desk.remaining();
  }
  assert.equal(route('bucket'), 4);
  assert.equal(route('locate'), 2);
});
