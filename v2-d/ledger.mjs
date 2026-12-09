import { incomePerson, incomeSource } from "./model.mjs?preview=paydays";

const present = value => value !== null && value !== undefined;
const monthOf = date => date?.slice(0, 7) ?? "";

function postingLegs(row) {
  if (!row) return [];
  if (row.kind !== "transfer") {
    const card = row.cardPlan;
    return [...(card?.posted ? [{ amount: Math.min(card.charge,row.actual??row.plan??0), date:card.posted, currency:row.cc, label:"card payment" }] : [null]), { amount: row.actual, date: row.actualDate, currency: row.cc, label: "posted" }];
  }
  return [
    { amount: row.actual, date: row.actualDate, currency: "USD", label: "USD sent" },
    { amount: row.receivedActual, date: row.arrivalActual, currency: "COP", label: "COP received" },
    { amount: row.feeActual, date: row.actualDate, currency: "USD", label: "USD fee" },
  ];
}

export function validatePostingChange(months, previous, edited, today) {
  if (edited?.cardPlan?.due) {
    const card = edited.cardPlan;
    if (!edited.due || card.due < edited.due || card.charge > (edited.actual ?? edited.plan ?? 0))
      throw Error("The card charge must fit the expense amount and the card payment must be on or after its expected date.");
    if (card.posted && (!edited.actualDate || card.posted < edited.actualDate))
      throw Error("Record the merchant charge before posting the card payment.");
  }
  if (present(previous?.actual) && months[monthOf(previous.actualDate || previous.due)]?.closed &&
      (previous.cardPlan?.name !== edited?.cardPlan?.name ||
       previous.cardPlan?.charge !== edited?.cardPlan?.charge ||
       previous.cardPlan?.appliesToPosted !== edited?.cardPlan?.appliesToPosted))
    throw Error("Reopen the original posted month before changing its payment method.");
  const before = postingLegs(previous);
  const after = postingLegs(edited);
  for (let index = 0; index < Math.max(before.length, after.length); index++) {
    const oldLeg = before[index];
    const leg = after[index];
    if (oldLeg?.amount === leg?.amount && oldLeg?.date === leg?.date && oldLeg?.currency === leg?.currency) continue;
    if (present(oldLeg?.amount) && months[monthOf(oldLeg.date || previous.due)]?.closed) {
      throw Error("Reopen the original posted month before changing or removing this movement.");
    }
    if (!leg || (!present(leg.amount) && !leg.date)) continue;
    if (!leg.date) throw Error("Enter the posted date for " + leg.label + ".");
    if (leg.date > today) throw Error("Use a posted date that has already occurred.");
    const period = months[monthOf(leg.date)];
    if (!period) throw Error("Create the budget month for " + leg.date + " before recording this posting.");
    if (period.closed) throw Error("Reopen the posted month before recording this movement.");
  }
}

function movements(row, sourceMonth) {
  const base = { row, sourceMonth };
  if (row.kind !== "transfer") {
    return [{ ...base, type: row.kind, currency: row.cc, plan: row.plan, due: row.due, actual: row.actual, posted: row.actualDate },
      ...(row.cardPlan?.due ? [{ ...base, type:"Card payment · "+row.cardPlan.name, currency:row.cc, plan:row.cardPlan.charge,
        due:row.cardPlan.due, actual:row.cardPlan.posted?row.cardPlan.charge:null, posted:row.cardPlan.posted }] : [])];
  }
  return [
    { ...base, type: "USD sent", currency: "USD", plan: row.plan, due: row.due, actual: row.actual, posted: row.actualDate },
    { ...base, type: "COP received", currency: "COP", plan: row.received, due: row.arrival, actual: row.receivedActual, posted: row.arrivalActual },
    { ...base, type: "Transfer fee", currency: "USD", plan: row.fee, due: row.due, actual: row.feeActual, posted: row.actualDate },
  ].filter(leg => leg.type !== "Transfer fee" || present(leg.plan) || present(leg.actual));
}

function allMovements(state) {
  return Object.entries(state.months).flatMap(([month, data]) => data.rows.flatMap(row => row.skipped ? [] : movements(row, month)));
}

export function reviewMonth(state, month) {
  return allMovements(state).filter(leg => {
    if (leg.row.excludedFromForecast) return false;
    if (leg.type === "Transfer fee" && leg.plan === 0 && !present(leg.actual)) return false;
    const dueMonth = monthOf(leg.due) || leg.sourceMonth;
    const inFlight = leg.type === "COP received" && present(leg.row.actual) &&
      monthOf(leg.row.actualDate || leg.row.due) <= month;
    return (!present(leg.actual) && (dueMonth === month || inFlight)) ||
      (present(leg.actual) && !leg.posted && dueMonth === month) ||
      (present(leg.actual) && leg.posted && !state.months[monthOf(leg.posted)] && (dueMonth === month || leg.sourceMonth === month));
  }).sort((a,b) => (a.due || "9999").localeCompare(b.due || "9999"));
}

export function monthCsv(state, month, sourceLabel = value => value) {
  const columns = ["Report month","Entry month","Entry ID","Entry","Movement","Currency","Planned amount","Expected date","Posted amount","Posted date","Status","Received by","Income source","Category","Provider","Autopay"];
  const rows = allMovements(state).filter(leg => (monthOf(leg.due) || leg.sourceMonth) === month || monthOf(leg.posted) === month)
    .sort((a,b) => (a.posted || a.due).localeCompare(b.posted || b.due))
    .map(leg => {
      const { row } = leg;
      const status = !present(leg.actual) ? "Pending" : leg.posted ? "Cleared" : "Missing posted date";
      return [month,leg.sourceMonth,row.id,row.name,leg.type,leg.currency,leg.plan,leg.due,leg.actual,leg.posted,status,
        row.kind === "income" ? incomePerson(row) : "",row.kind === "income" ? sourceLabel(incomeSource(row)) : "",
        row.category,row.provider,row.kind === "expense" && row.autopay ? "Yes" : ""];
    });
  const cell = value => {
    let text = String(value ?? "");
    if (typeof value === "string" && /^(?:\s*[=+@-]|[\t\r\n])/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"','""') + '"';
  };
  return [columns,...rows].map(values => values.map(cell).join(",")).join("\r\n") + "\r\n";
}
