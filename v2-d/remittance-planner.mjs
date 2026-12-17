import { cashDelta } from "./cash-movement.mjs";

export function copProjection(period, { start, end, includeTransfers = true, includeIncome = true, availableOverride = null }) {
  const dates = new Map();
  const totals = { bills: 0, posted: 0, localIncome: 0, receipts: 0 };
  let available = period.opening;
  let reservedBills = 0;
  let earlierExpected = 0;
  let incomplete = 0;
  for (const event of period.events) {
    const actual = event.mode === "actual";
    if (!actual && (!event.stays || (event.type !== "expense" && event.type !== "card-payment" &&
      !(["local-funding"].includes(event.type)) && !(includeTransfers && event.type === "in") && !(includeIncome && event.type === "income")))) continue;
    const date = actual ? event.posted || event.due : event.due;
    const amount = actual ? event.actual : event.plan;
    if (date && date > end) continue;
    if (!date || amount === null) {
      incomplete++;
      continue;
    }
    const delta = cashDelta(event, amount);
    if (date < start) {
      if (actual && available !== null) available += delta;
      if (!actual && ["expense","card-payment"].includes(event.type)) reservedBills -= delta;
      if (!actual && !["expense","card-payment"].includes(event.type)) earlierExpected++;
      continue;
    }
    if (!dates.has(date)) dates.set(date, { posted: 0, bills: 0, expected: 0 });
    const day = dates.get(date);
    if (actual) { day.posted += delta; totals.posted += delta; }
    else if (["expense","card-payment"].includes(event.type)) { day.bills -= delta; totals.bills -= delta; }
    else {
      day.expected += amount;
      if (event.type === "income") totals.localIncome += amount;
      else totals.receipts += amount;
    }
  }
  if (availableOverride !== null) available = availableOverride;
  else if (available !== null) available -= reservedBills;
  let balance = available;
  let lowest = balance;
  let firstNeed = balance !== null && balance < 0 ? start : null;
  let firstAmount = firstNeed ? Math.ceil(-balance) : 0;
  if (firstNeed && !dates.has(start)) dates.set(start, { posted: 0, bills: 0, expected: 0 });
  if (!dates.has(end)) dates.set(end, { posted: 0, bills: 0, expected: 0 });
  const days = [...dates.keys()].sort().map(date => {
    const day = dates.get(date);
    let beforeExpected = balance;
    if (balance !== null) {
      beforeExpected += day.posted - day.bills;
      lowest = Math.min(lowest, beforeExpected);
      if (beforeExpected < 0 && (!firstNeed || firstNeed === date)) {
        firstNeed = date;
        firstAmount = Math.max(firstAmount, Math.ceil(-beforeExpected));
      }
      balance = beforeExpected + day.expected;
    }
    return { date, balance, beforeExpected };
  });
  return { days, firstNeed, firstAmount, target: lowest === null ? null : Math.ceil(Math.max(0, -lowest)),
    available, reservedBills, earlierExpected, incomplete, totals };
}

export function copCoverageWithoutNewFunds(period, start, end) {
  const projection = copProjection(period, { start, end, includeTransfers: false, includeIncome: false });
  return projection.target === 0 && projection.incomplete === 0;
}

export function evaluateQuote({ total, fee, cop, arrival }, target, budget, deadline) {
  const valid = [total, fee, cop].every(Number.isFinite) && total > fee && fee >= 0 && cop > 0 && Boolean(arrival);
  if (!valid) return { valid, concerns: [] };
  const concerns = [];
  if (budget === null) concerns.push("Set a USD budget to compare");
  else if (total > budget) concerns.push("Over USD budget");
  if (target === null) concerns.push("Set a COP target to compare");
  else if (cop < target) concerns.push("Below COP target");
  if (deadline && arrival > deadline) concerns.push("Arrives after needed date");
  else if (deadline && arrival === deadline) concerns.push("Confirm same-day arrival");
  return { valid, concerns, principal: Math.round((total - fee) * 100) / 100 };
}
