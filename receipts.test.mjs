import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loanDesk, checkReceipt } from './cursor.mjs';

test('正式原文和档端覆盖收据可由另外持钥的阅览室核对', async () => {
  const data = JSON.parse(await readFile(new URL('loan.json', import.meta.url), 'utf8'));
  const key = Buffer.from('档案室测试密钥');
  const host = loanDesk({ ...data.loan, receiptKey: key });
  host.open(data.library).locate('record-1');
  host.open(data.directory).complete(0, 4);
  const original = host.receipts().find(({ body }) => body.method === 'locate');
  const coverage = host.receipts().find(({ body }) => body.method === 'complete');
  assert(checkReceipt(original, key));
  assert(checkReceipt(coverage, key));
  assert(!checkReceipt({ ...coverage, body: { ...coverage.body, version: 'd3' } }, key));
});
