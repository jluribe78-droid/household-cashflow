import { cashDelta, isCashOutflow } from "./cash-movement.mjs";

// Build the row-level forecast from the same dated movements used by the report.
// Confirmed local funds are available at the start of their recorded day.
// Other actual postings use their recorded order. On any given day, expected inflows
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
    const outgoing = isCashOutflow(event);
    const priority = actual ? (event.type === "local-funding" ? -1 : 0) : outgoing ? 1 : 2;
    if ((!date || amount === null) && !event.fee) incomplete = true;
    return [{ ...event, date, amount, delta: cashDelta(event, amount), priority, outgoing, actual, order }];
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
      balance += event.delta;
      if (event.actual) cleared += event.delta;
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
