export function createWindow(budget) {
  let balance = budget;
  return (cost) => {
    if (balance < cost) throw new Error('阅档预算不足');
    balance -= cost;
    return balance;
  };
}

export function createArchive(section, consume) {
  const events = [];
  function request(method, args) {
    if (!Object.hasOwn(section.methods, method)) throw new Error('馆区不提供这种查询');
    const balance = consume(section.methods[method]);
    events.push({ version: section.version, method, args, balance });
  }
  function lookup(id) {
    request('lookup', [id]);
    return structuredClone(section.events.find((row) => row.id === id));
  }
  function range(start, end) {
    request('range', [start, end]);
    return structuredClone(section.events.filter(({ t }) => t >= start && t < end));
  }
  function covers(start, end) {
    request('covers', [start, end]);
    return structuredClone(section.complete.filter(([a, b]) => a < end && b > start));
  }
  return { lookup, range, covers, events };
}
