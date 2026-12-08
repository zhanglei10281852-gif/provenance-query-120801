import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loanDesk } from './cursor.mjs';

const sample = JSON.parse(await readFile(new URL('loan.json', import.meta.url), 'utf8'));

test('一个阅档租约最多留两行，退还后可在原游标继续', () => {
  const loan = loanDesk(sample.loan);
  const library = loan.open(sample.library);
  const cursor = loan.open(sample.directory).span(0, 4);
  const first = cursor.next();
  const second = cursor.next();
  assert.throws(() => library.locate(first.value.cite), /保持行额度/);
  assert.equal(loan.remaining(), 8);
  loan.release(second.lease);
  const quoted = library.locate(first.value.cite);
  assert.equal(quoted.value.evidence, 'reviewed');
  loan.release(first.lease);
  loan.release(quoted.lease);
  assert.equal(cursor.next().value.role, 'formal');
  assert.equal(loan.remaining(), 5);
});
