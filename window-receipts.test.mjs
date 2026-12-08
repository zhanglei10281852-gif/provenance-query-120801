import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loanDesk, checkReceipt } from './cursor.mjs';

test('同样的目录和版号在两次真实独立阅档中有不同的签认窗', async () => {
  const input = JSON.parse(await readFile(new URL('alternatives.json', import.meta.url), 'utf8'));
  const key = Buffer.from('仅用于本地目录收据');
  const sample = (id) => {
    const port = loanDesk({ ...input.loan, receiptKey: key, windowId: id });
    const cursor = port.open(input.sections.catalogue).bucket('original');
    for (let row = cursor.next(); row; row = cursor.next()) port.release(row.lease);
    const receipts = port.receipts();
    assert.equal(receipts[0].body.method, 'charge');
    assert.equal(receipts[0].body.result, 1);
    return receipts.slice(1);
  };
  const [first, second, end] = sample('original-window');
  const [anotherFirst, , anotherEnd] = sample('other-window');
  assert(checkReceipt(first, key));
  assert(checkReceipt(anotherEnd, key));
  assert.equal(first.body.traversal.ordinal, 1);
  assert.equal(second.body.traversal.ordinal, 2);
  assert.equal(end.body.result, 2);
  assert.equal(first.body.windowId, end.body.windowId);
  assert.notEqual(anotherFirst.body.windowId, end.body.windowId);
  assert.notEqual(anotherEnd.digest, end.digest);
  assert.equal(first.body.sequence, 2);
});
