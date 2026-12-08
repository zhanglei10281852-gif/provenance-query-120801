import { createHmac, createHash, randomUUID } from 'node:crypto';

export function loanDesk({
  units, inMemoryRows, receiptKey = null, windowId = randomUUID(), chargesBeforePreview = null,
}) {
  let balance = units;
  const live = new Map();
  const actionLog = [];
  let sequence = 0;
  const signed = [];
  let cursorId = 0;
  let order = 0;
  let previewSent = false;

  function digest(rows) {
    return createHash('sha256').update(JSON.stringify(rows)).digest('hex');
  }

  function record(section, method, detail, result, traversal = null) {
    if (!receiptKey) return;
    const body = { windowId, sequence: ++order, section: section.id, version: section.version, method,
      detail, result, authorityScope: section.authorityScope ?? null, traversal, balance };
    const signature = createHmac('sha256', receiptKey).update(JSON.stringify(body)).digest('hex');
    signed.push({ body, digest: signature });
  }

  function charge({ id, version, method }, cost, detail) {
    if (balance < cost) throw new Error('借阅窗余额不足');
    if (!previewSent && chargesBeforePreview !== null && units - balance + cost > chargesBeforePreview) {
      throw new Error('预览封窗之前额度不足');
    }
    balance -= cost;
    actionLog.push({ id, version, method, detail, balance, held: live.size });
  }

  function issue(row) {
    if (live.size >= inMemoryRows) throw new Error('阅档保持行额度不足');
    const lease = ++sequence;
    live.set(lease, row);
    return { lease, value: structuredClone(row) };
  }

  function release(lease) {
    if (!live.delete(lease)) throw new Error('阅档租约不存在');
    actionLog.push({ released: lease, held: live.size });
  }

  function open(section) {
    const { id, version, methods, events, complete } = section;
    const index = new Map(events.map((item) => [item.id, item]));
    function fee(method, detail) {
      if (!Object.hasOwn(methods, method)) throw new Error('当前档案不提供此操作');
      charge({ id, version, method }, methods[method], detail);
      record(section, 'charge', [method, detail], methods[method]);
    }
    return {
      span(start, end) {
        fee('span', [start, end]);
        const rows = events.filter((row) => row.t >= start && row.t < end);
        let position = 0;
        let completeCursor = false;
        const id = ++cursorId;
        return {
          next() {
            if (position === rows.length) {
              if (!completeCursor) {
                record(section, 'span-end', [start, end], position, { id, digest: digest(rows) });
                completeCursor = true;
              }
              return null;
            }
            const value = issue(rows[position]);
            position++;
            record(section, 'span', [start, end], value.value, { id, ordinal: position });
            return value;
          },
        };
      },
      locate(key) {
        if (index.has(key) && live.size >= inMemoryRows) throw new Error('阅档保持行额度不足');
        fee('locate', [key]);
        record(section, 'locate', [key], index.get(key) ?? null);
        return index.has(key) ? issue(index.get(key)) : null;
      },
      bucket(key) {
        fee('bucket', [key]);
        const matches = events.filter((row) => row.bucket === key);
        let position = 0;
        let completeCursor = false;
        const id = ++cursorId;
        return {
          next() {
            if (position === matches.length) {
              if (!completeCursor) {
                record(section, 'bucket-end', [key], position, { id, digest: digest(matches) });
                completeCursor = true;
              }
              return null;
            }
            const row = issue(matches[position]);
            position++;
            record(section, 'bucket', [key], row.value, { id, ordinal: position });
            return row;
          },
        };
      },
      complete(start, end) {
        fee('complete', [start, end]);
        const ranges = complete.filter(([lo, hi]) => lo < end && hi > start);
        record(section, 'complete', [start, end], ranges);
        return structuredClone(ranges);
      },
    };
  }

  function preview(exposed) {
    if (previewSent) throw new Error('预览已经封窗');
    previewSent = true;
    actionLog.push({ preview: structuredClone(exposed), balance });
    record({ id: 'loan-window', version: '1' }, 'preview', null, structuredClone(exposed));
  }

  return { open, release, preview, windowId, actionLog, receipts: () => structuredClone(signed), remaining: () => balance };
}

export function checkReceipt({ body, digest }, receiptKey) {
  const calculated = createHmac('sha256', receiptKey).update(JSON.stringify(body)).digest('hex');
  return calculated === digest;
}
