export function loanDesk({ units, inMemoryRows }) {
  let balance = units;
  const live = new Map();
  const actionLog = [];
  let sequence = 0;

  function charge({ id, version, method }, cost, detail) {
    if (balance < cost) throw new Error('借阅窗余额不足');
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
    }
    return {
      span(start, end) {
        fee('span', [start, end]);
        const rows = events.filter((row) => row.t >= start && row.t < end);
        let position = 0;
        return {
          next() {
            if (position === rows.length) return null;
            const value = issue(rows[position]);
            position++;
            return value;
          },
        };
      },
      locate(key) {
        if (index.has(key) && live.size >= inMemoryRows) throw new Error('阅档保持行额度不足');
        fee('locate', [key]);
        return index.has(key) ? issue(index.get(key)) : null;
      },
      bucket(key) {
        fee('bucket', [key]);
        const matches = events.filter((row) => row.bucket === key);
        let position = 0;
        return {
          next() {
            if (position === matches.length) return null;
            const row = issue(matches[position]);
            position++;
            return row;
          },
        };
      },
      complete(start, end) {
        fee('complete', [start, end]);
        return structuredClone(complete.filter(([lo, hi]) => lo < end && hi > start));
      },
    };
  }

  return { open, release, actionLog, remaining: () => balance };
}
