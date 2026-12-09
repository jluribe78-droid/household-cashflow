// Build the row-level forecast from the same dated movements used by the report.
// Actual postings use their recorded order. On any given day, expected inflows
// are counted after expected outflows because their posting order is unknown.
export function entryForecast(period, currency) {
  const precision = currency === "COP" ? 0 : 2;
  const displayBalance = value => value === null ? null : Number(value.toFixed(precision)) || 0;
  const entries = new Map();
  const balances = new Map();
  const movementBalances = new Map();
  let incomplete = false;
  const events = period.events.flatMap((event, order) => {
    const actual = event.mode === "actual";
    if (!actual && !event.stays) return [];
    const date = actual ? event.posted || event.due : event.due;
    const amount = actual ? event.actual : event.plan;
    const cashAmount = amount === null ? null : amount - (event.cardCharge ?? 0);
    const outgoing = ["expense", "out", "card-payment"].includes(event.type);
    const priority = actual ? 0 : outgoing ? 1 : 2;
    if ((!date || amount === null) && !event.fee) incomplete = true;
    return [{ ...event, date, amount, cashAmount, priority, outgoing, actual, order }];
  });
  for (const event of events) {
    if (!entries.has(event.rowId)) entries.set(event.rowId, []);
    entries.get(event.rowId).push(event);
  }

  let balance = period.opening;
  let cleared = period.opening;
  let unreliable = false;
  const dated = events.filter(event => event.date)
    .sort((a, b) => a.date.localeCompare(b.date) || a.priority - b.priority);
  for (const event of dated) {
    if (event.amount === null) unreliable = true;
    const before = displayBalance(balance);
    if (balance !== null && event.amount !== null) {
      const delta = event.outgoing ? -event.cashAmount : event.cashAmount;
      balance += delta;
      if (event.actual) cleared += delta;
    }
    const value = unreliable ? null : displayBalance(balance);
    const amountNeeded = value !== null && value < 0 && before > value && !event.actual ? -value : 0;
    movementBalances.set(event, { value, cleared: event.actual ? displayBalance(cleared) : null });
    const earlier = balances.get(event.rowId);
    const point = { value, date: event.date, amountNeeded };
    if (earlier?.date === event.date && earlier.amountNeeded > amountNeeded) point.amountNeeded = earlier.amountNeeded;
    balances.set(event.rowId, point);
  }
  return { entries, balances, movementBalances, incomplete };
}
