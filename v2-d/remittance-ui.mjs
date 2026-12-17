import { copProjection, evaluateQuote } from "./remittance-planner.mjs?release=1.9.4";

const providers = [
  ["Western Union", "https://www.westernunion.com/us/en/send-money-to-colombia.html"],
  ["Remitly", "https://www.remitly.com/us/en/providers-colombia"],
];

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const cop = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const rate = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dateLabel = date => new Date(date + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
const field = (label, name, attributes) => '<label>' + label + '<input name="' + name + '" ' + attributes + '></label>';
const displayCop = value => value === null ? "—" : cop.format(value) + " COP";
const number = (form, name) => form.elements.namedItem(name).valueAsNumber;

function summaryTitle(target,incomplete,receipts){
  if(target===null)return "COP balance needed";
  if(target>0)return displayCop(target)+" still to send";
  if(incomplete)return "0 COP estimated to send";
  return receipts?"Covered with planned transfers":"No remittance needed";
}

export function plannerMarkup(projection, expenseSummary) {
  const missing = projection.target === null;
  const title = summaryTitle(projection.target,projection.incomplete,projection.totals.receipts);
  const note = missing ? "Enter available COP to calculate how much to send." : projection.firstNeed ?
    "First funds needed by " + dateLabel(projection.firstNeed) + "." : projection.incomplete ?
    "Some movements still need a date or amount." : "Based on this month’s expected movements.";
  const balance = missing ? "" : "COP opening balance · "+displayCop(projection.available)+". ";
  return '<div class="remittance-planner" id="remittance-planner"><div class="remittance-plan-summary">'+
    '<div aria-live="polite"><strong data-remittance-summary>'+title+'</strong><p class="muted" data-remittance-note>'+balance+note+'</p></div>'+
    '<button type="button" data-open-planner>'+(missing?"Enter available COP":projection.target?"Plan a remittance":"Review plan")+'</button></div>'+expenseSummary+
    '<dialog class="planner-dialog" aria-labelledby="planner-dialog-title"><div data-planner-editor></div></dialog></div>';
}

export function mountPlanner(root, period, month, { makeDraft, recordTransfer, today, savedPlan, rememberPlan, transferFor, estimateUsd, expenseSubtotal, coveredLabel = "Use COP balance · $0 to send", fundingChoice = false }) {
  const container = root.querySelector("[data-planner-editor]");
  const dialog = root.querySelector(".planner-dialog");
  const launcher = root.querySelector("[data-open-planner]");
  const start = month + "-01";
  const [year, monthNumber] = month.split("-").map(Number);
  const end = month + "-" + new Date(year, monthNumber, 0).getDate();
  const sendDefault = today < start ? start : today > end ? end : today;
  const dateBounds = 'type="date" min="' + start + '" max="' + end + '"';
  container.innerHTML =
    '<div class="planner-dialog-heading"><h2 id="planner-dialog-title">Plan a remittance</h2></div>'+
    '<form class="planner-form budget-form">'+(fundingChoice?'<fieldset class="planner-funding-choice"><legend>How will this plan be covered?</legend><label><input type="radio" name="fundingMode" value="transfer" checked> Send a remittance</label><label><input type="radio" name="fundingMode" value="local"> Covered in Colombia — no remittance needed</label><p class="muted">Change this choice whenever you revise the plan. Local coverage does not reduce USD cash or create COP income. Local funding is counted once in COP cash, separately from income. Posted funding changes require confirmation.</p></fieldset><div class="fields" data-local-funds hidden>'+field("Other Colombia funds · COP","localFunds",'type="number" min="0" step="1" inputmode="numeric"')+'<label><input type="checkbox" name="localFundsConfirmed"> These COP funds are already available</label></div><label data-replace-funding hidden><input type="checkbox" name="replaceFunding"> Correct the recorded funding to this plan (recalculates cash balances)</label>':'')+'<div class="planner-funding" aria-live="polite"><span>Still needed after using available COP</span><strong data-planner-amount></strong><p data-planner-need></p><dl class="planner-estimate"><div><dt>Full transfer estimate</dt><dd data-full-estimate></dd></div></dl></div>'+
    '<div class="fields planner-main-fields">'+
    field("Available COP for this plan", "available", 'type="number" min="0" step="1" inputmode="numeric" aria-describedby="planner-balance-hint" placeholder="Use budget balance"')+
    field("From", "from", dateBounds + ' value="' + start + '" required') +
    field("Through", "through", dateBounds + ' value="' + end + '" required') +
    '</div><div class="planner-caption"><p class="muted" id="planner-balance-hint"></p>'+
    '<button type="button" class="tertiary" data-use-budget-balance hidden>Use budget balance</button></div>'+
    '<details class="planner-disclosure"><summary>Set a different COP target</summary><div class="fields">'+
    field("Custom COP to send", "target", 'type="number" min="0" step="1" inputmode="numeric" placeholder="Use projected need"')+
    '</div>'+(expenseSubtotal>0?'<button type="button" class="tertiary" data-use-expense-subtotal>Use expense subtotal</button>':"")+'</details>'+
    '<details class="planner-disclosure" data-funding-details><summary>How this is calculated</summary>'+
    '<dl class="planner-breakdown">'+
    '<div><dt>Bills still to pay</dt><dd data-planner-bills></dd></div>'+
    '<div><dt>COP available at the start <small data-planner-balance-source></small></dt><dd data-planner-available></dd></div>'+
    '<div data-planner-posted-row hidden><dt>Net posted movements in range</dt><dd data-planner-posted></dd></div>'+
    '<div><dt><label class="planner-check"><input type="checkbox" name="includeIncome"> Count expected Colombian income</label></dt><dd data-planner-income></dd></div>'+
    '<div data-planner-receipts-row hidden><dt><label class="planner-check"><input type="checkbox" name="includeTransfers"> Count expected remittances</label></dt><dd data-planner-receipts></dd></div>'+
    '</dl><p class="muted" data-planner-assumptions></p>'+
    '<details class="planner-adjust"><summary>View COP timeline</summary><div class="fields">' +
    field("Expected arrival for preview", "previewArrival", 'type="date" min="' + start + '"') +
    '</div><div class="scroll" tabindex="0" role="region" aria-label="Projected Colombia balances"><table class="planner-timeline"><thead><tr><th scope="col">Date</th><th scope="col">Without this transfer</th><th scope="col">With this transfer</th></tr></thead><tbody></tbody></table></div></details></details>' +
    '<p class="muted planner-caption" data-planner-warning hidden></p>'+
    '<div class="fields" data-quote-budget hidden>'+
    field("USD budget, including fee", "budget", 'type="number" min="0" step=".01" inputmode="decimal"') +
    '</div>'+
    '<div class="actions planner-dialog-actions"><button class="primary" type="submit" data-use-plan>Use this plan</button>'+
    '<button type="button" data-plan-full>Plan full transfer</button><button type="button" class="tertiary" data-show-quotes>Compare quotes</button>'+
    '<button type="button" class="tertiary" data-cancel-plan>Cancel</button></div>'+
    '<button type="button" class="tertiary" data-record-transfer>Record a separate transfer</button></form>' +
    '<div class="planner-quotes" hidden><h4>Compare provider quotes</h4><p class="muted">Check each provider using the same payment and delivery method, then enter the checkout totals.</p>' +
    '<div class="planner-providers">' + providers.map(([name, href]) =>
      '<form class="planner-provider" aria-label="' + name + '"><h4>' + name + '</h4>' +
      '<a href="' + href + '" target="_blank" rel="noopener noreferrer">Check provider quote</a><div class="fields">' +
      field("Total USD charged", "total", 'type="number" min=".01" step=".01" required') +
      field("Fee included · USD", "fee", 'type="number" min="0" step=".01" required') +
      field("COP received", "cop", 'type="number" min="1" step="1" required') +
      field("Estimated arrival", "arrival", 'type="date" min="' + start + '" required') +
      '</div><p data-quote-rate class="muted planner-caption"></p><p data-quote-fit class="muted"></p><button type="submit">Review quote</button></form>'
    ).join("") + '</div><p data-quote-result role="status"></p><button type="button" class="tertiary" data-hide-quotes>Hide quote comparison</button></div>';

  const plan = container.querySelector(".planner-form");
  const comparison = container.querySelector(".planner-quotes");
  const need = container.querySelector("[data-planner-need]");
  const assumptions = container.querySelector("[data-planner-assumptions]");
  const timeline = container.querySelector(".planner-timeline tbody");
  const providerForms = Array.from(container.querySelectorAll(".planner-provider"));
  const quoteBudget = container.querySelector("[data-quote-budget]");
  const quoteButton = plan.querySelector("[data-show-quotes]");
  const usePlan = plan.querySelector("[data-use-plan]");
  const warning = container.querySelector("[data-planner-warning]");
  const balanceHint = container.querySelector("#planner-balance-hint");
  const useBudgetBalance = container.querySelector("[data-use-budget-balance]");
  useBudgetBalance.onclick = () => {
    plan.elements.available.value = "";
    selectedQuote = null;
    updatePlan();
    plan.elements.available.focus();
  };
  const expenseButton=container.querySelector("[data-use-expense-subtotal]");
  if(expenseButton)expenseButton.onclick=()=>{
    plan.elements.target.value=String(expenseSubtotal);
    selectedQuote=null;
    updatePlan();
    plan.elements.target.focus();
  };
  function showQuotes(open) {
    comparison.hidden = !open;
    quoteBudget.hidden = !open;
    quoteButton.hidden = open;
  }
  let selectedQuote = null;
  let arrivalCustomized = false;
  let planningInputs;
  let applied = false;
  let editingSnapshot;
  let arrivalWasCustomized;
  const controls = Array.from(plan.querySelectorAll("input"));
  const snapshot = () => controls.map(input=>({value:input.value,checked:input.checked}));
  let returnFocus=launcher;
  let transfer=transferFor();
  const fullButton=plan.querySelector("[data-plan-full]");
  const fullEstimate=plan.querySelector("[data-full-estimate]");
  function openPlanner(event) {
    returnFocus=event.currentTarget;
    transfer=transferFor(returnFocus.dataset.planRemittance);
    editingSnapshot=snapshot();
    arrivalWasCustomized=arrivalCustomized;
    applied=false;
    if(fundingChoice)plan.elements.replaceFunding.checked=false;
    if(fundingChoice&&returnFocus.hasAttribute("data-local-coverage"))plan.elements.fundingMode.value="local";
    updatePlan();
    container.querySelector("#planner-dialog-title").textContent = returnFocus.hasAttribute("data-local-coverage") ? "Covered in Colombia" : "Plan a remittance";
    dialog.showModal();
    plan.elements.available.focus();
  }
  launcher.onclick=openPlanner;
  for(const trigger of root.closest(".expenses-panel").querySelectorAll("[data-plan-remittance]"))trigger.onclick=openPlanner;
  container.querySelector("[data-cancel-plan]").onclick=()=>dialog.close();
  container.querySelector("[data-record-transfer]").onclick=()=>{
    dialog.close();
    recordTransfer();
  };
  dialog.addEventListener("close",()=>{
    if (!applied && editingSnapshot) {
      controls.forEach((input,i)=>Object.assign(input,editingSnapshot[i]));
      arrivalCustomized=arrivalWasCustomized;
      selectedQuote=null;
      updatePlan();
      showQuotes(false);
    }
    if(returnFocus.isConnected&&!document.querySelector("dialog[open]"))returnFocus.focus({preventScroll:true});
  });

  function updatePlan() {
    const from = plan.elements.from, throughField = plan.elements.through;
    throughField.setCustomValidity(from.value && throughField.value && from.value > throughField.value ?
      "Choose an end date on or after the start date." : "");
    const localFunding=fundingChoice&&plan.elements.fundingMode.value==="local";
    const compareButton = quoteButton;
    plan.elements.includeIncome.disabled=localFunding;
    plan.elements.includeTransfers.disabled=localFunding;
    plan.querySelector("[data-local-funds]")?.toggleAttribute("hidden",!localFunding);
    if(fundingChoice){plan.elements.available.closest("label").hidden=localFunding;plan.querySelector("[data-replace-funding]").hidden=!(transfer&&(transfer.actual!==null||transfer.receivedActual!==null));}
    container.querySelector(".planner-estimate").hidden=localFunding;
    fullButton.hidden=localFunding;
    plan.querySelector("[data-record-transfer]").hidden=localFunding;
    quoteButton.hidden=localFunding;
    plan.elements.target.closest("details").hidden=localFunding;
    if(localFunding)showQuotes(false);
    if(localFunding)quoteButton.hidden=true;
    if (!from.value || !throughField.value || !from.validity.valid || !throughField.validity.valid ||
      !plan.elements.available.validity.valid || !plan.elements.target.validity.valid) {
      container.querySelector("[data-planner-amount]").textContent = "—";
      need.textContent = throughField.validationMessage || "Check the date range and amounts.";
      for (const element of container.querySelectorAll(".planner-breakdown dd")) element.textContent = "—";
      assumptions.textContent = "";
      timeline.innerHTML = "";
      compareButton.disabled = true;
      showQuotes(false);
      warning.hidden = true;
      balanceHint.textContent = "Choose a valid date range to see the budget balance.";
      useBudgetBalance.hidden = true;
      usePlan.disabled = true;
      fullButton.disabled=true;
      fullEstimate.textContent="—";
      return;
    }
    const startDate = from.value, through = throughField.value;
    const balanceValue = number(plan, "available");
    const availableOverride = !localFunding&&Number.isFinite(balanceValue) ? balanceValue : null;
    const projectionOptions = { start:startDate, end:through,
      includeTransfers:!localFunding&&plan.elements.includeTransfers.checked, includeIncome:!localFunding&&plan.elements.includeIncome.checked };
    let fundingPeriod=transfer?{...period,events:period.events.filter(event=>
      event.rowId!==transfer.id||(!localFunding&&event.mode==="actual"))}:{...period,events:[...period.events]};
    if(localFunding){const localAmount=number(plan,"localFunds");if(Number.isFinite(localAmount))fundingPeriod.events=[...fundingPeriod.events,{rowId:"local-preview",name:"Colombia funds",cc:"COP",type:"local-funding",mode:plan.elements.localFundsConfirmed.checked?"actual":"plan",stays:true,due:startDate,posted:startDate,plan:localAmount,actual:localAmount}];}
    const full=copProjection(fundingPeriod,{...projectionOptions,availableOverride:0});
    fullEstimate.textContent=displayCop(full.target)+(full.incomplete?" · incomplete":"");
    const fullUsd=estimateUsd(full.target);
    if(fullUsd!==null)fullEstimate.textContent+=" · ≈ "+usd.format(fullUsd)+" USD";
    fullButton.disabled=full.target===0||Boolean(full.incomplete)||fullUsd===null;
    const budgetProjection = copProjection(fundingPeriod, projectionOptions);
    const projection = availableOverride === null ? budgetProjection : copProjection(fundingPeriod, { ...projectionOptions, availableOverride });
    const budgetLabel = startDate === start ? "COP opening balance" : "Budget COP available at the start";
    balanceHint.textContent = budgetProjection.available === null ?
      "COP opening balance is missing. Enter a balance for this plan or update the budget’s opening balance." :
      budgetLabel+" · "+displayCop(budgetProjection.available)+". "+
      (availableOverride === null ? "Used automatically when this field is blank." : "Your entered amount applies only to this plan.");
    if(returnFocus.hasAttribute("data-local-coverage"))balanceHint.textContent += " Enter the COP actually available for this range, then confirm coverage. Local funds update COP cash once; they do not add income or change USD cash.";
    useBudgetBalance.hidden = availableOverride === null || budgetProjection.available === null;
    const override = localFunding?NaN:number(plan, "target");
    const target = Number.isFinite(override) ? override : projection.target;
    const canUsePlan = (!localFunding||(projection.target===0&&Number.isFinite(number(plan,"localFunds")))) && target !== null && !projection.incomplete && (target!==0||projection.target===0) && (target===0||estimateUsd(target)!==null);
    usePlan.disabled = !canUsePlan;
    usePlan.textContent = localFunding?"Save covered in Colombia":target===0?coveredLabel:target===null?"Plan transfer":"Plan "+displayCop(target)+" transfer";
    compareButton.disabled = target === null || target <= 0;
    const budgetValue = number(plan, "budget");
    const budget = Number.isFinite(budgetValue) && plan.elements.budget.validity.valid ? budgetValue : null;
    const deadline = projection.firstNeed ?? through;
    const preview = plan.elements.previewArrival;
    if (!arrivalCustomized) preview.value = deadline;
    container.querySelector("[data-planner-amount]").textContent = displayCop(target);
    need.textContent = target>0&&estimateUsd(target)===null?"USD estimate unavailable. Compare quotes to enter a provider rate.":
      projection.target === null ? "Enter available COP for this plan to calculate what your bills need." :
      projection.firstNeed ? displayCop(projection.firstAmount) + " needed by " + dateLabel(projection.firstNeed) + "." :
      projection.incomplete?"No additional COP estimated for the entries included.":
      "Bills in this date range are covered with these assumptions.";
    if(localFunding&&projection.target>0)need.textContent="Enter sufficient other Colombia funds for this date range to save local coverage. Otherwise choose Send a remittance to fund the remaining "+displayCop(projection.target)+".";
    const { totals } = projection;
    container.querySelector("[data-planner-bills]").textContent = displayCop(totals.bills);
    container.querySelector("[data-planner-available]").textContent = displayCop(projection.available);
    container.querySelector("[data-planner-balance-source]").textContent = availableOverride === null ? "From budget" : "For this plan only";
    container.querySelector("[data-planner-posted-row]").hidden = totals.posted === 0;
    container.querySelector("[data-planner-posted]").textContent = displayCop(totals.posted);
    container.querySelector("[data-planner-income]").textContent = plan.elements.includeIncome.checked ? displayCop(totals.localIncome) : "Excluded";
    const pendingReceipt = fundingPeriod.events.some(event=>event.mode==="plan"&&event.stays&&event.type==="in"&&event.due>=startDate&&event.due<=through&&event.plan>0);
    container.querySelector("[data-planner-receipts-row]").hidden = !pendingReceipt;
    container.querySelector("[data-planner-receipts]").textContent = plan.elements.includeTransfers.checked ? displayCop(totals.receipts) : "Excluded";
    const caveats = [];
    warning.hidden = !projection.incomplete;
    warning.textContent = projection.incomplete ?
      projection.incomplete + " undated or unpriced movements are missing from this estimate." : "";
    if (projection.reservedBills) caveats.push(availableOverride === null ?
      displayCop(projection.reservedBills) + " is reserved for unpaid bills due before this range." :
      displayCop(projection.reservedBills) + " in earlier unpaid bills is outside this override.");
    if (projection.earlierExpected) caveats.push("Unconfirmed income or receipts dated before this range are excluded.");
    if (totals.localIncome || totals.receipts) caveats.push("Expected income and receipts count after bills due on the same day.");
    if (selectedQuote) caveats.push("Timeline includes the selected provider quote.");
    else if (preview.value === deadline && projection.firstNeed) caveats.push("The preview assumes your new transfer posts before bills on its arrival day.");
    assumptions.textContent = caveats.join(" ");
    const arrival = selectedQuote?.arrival || preview.value;
    const amount = selectedQuote?.cop ?? target;
    const projectedRows = [...projection.days];
    if (arrival >= startDate && arrival <= through && !projectedRows.some(point => point.date === arrival)) {
      const earlier = projectedRows.filter(point => point.date < arrival).at(-1);
      projectedRows.push({ date: arrival, balance: earlier ? earlier.balance : projection.available });
      projectedRows.sort((a, b) => a.date.localeCompare(b.date));
    }
    timeline.innerHTML = projectedRows.map(point => {
      const balance = point.balance === null || amount === null || !arrival ? null : point.balance + (point.date >= arrival ? amount : 0);
      return '<tr><th scope="row">'+dateLabel(point.date)+(point.date===arrival?" · Arrival":"")+'</th>'+
        '<td class="'+(point.beforeExpected<0||point.balance<0?"danger":"")+'">'+displayCop(point.balance)+
        (point.beforeExpected<0&&point.beforeExpected!==point.balance?'<small>Before expected funds: '+displayCop(point.beforeExpected)+'</small>':"")+'</td>'+
        '<td class="'+(balance<0?"danger":"")+'">'+displayCop(balance)+'</td></tr>';
    }).join("");
    planningInputs = { target, budget, deadline, through, firstNeed:projection.firstNeed, incomplete:projection.incomplete, availableOverride, available:projection.available, budgetLabel, receipts:totals.receipts, startDate, full:full.target, fullDeadline:full.firstNeed??through };
    if (!comparison.hidden) updateQuotes();
  }

  function readQuote(form) {
    const quote = { total: number(form,"total"), fee: number(form,"fee"), cop: number(form,"cop"),
      arrival: form.elements.arrival.value, provider: form.getAttribute("aria-label") };
    const result = evaluateQuote(quote, planningInputs.target, planningInputs.budget, planningInputs.deadline);
    return { ...quote, ...result, valid: form.checkValidity() && result.valid };
  }

  function updateQuotes() {
    const quotes = providerForms.map(form => {
      const quote = readQuote(form);
      form.querySelector('[type="submit"]').disabled = !quote.valid;
      const { target, budget } = planningInputs;
      const usable = budget === null ? null : budget - quote.fee;
      const minimum = target > 0 && usable > 0 ? Math.ceil(target / usable * 100) / 100 : null;
      form.querySelector("[data-quote-rate]").textContent = quote.valid ?
        rate.format(quote.cop / quote.principal) + " COP/USD before fee" +
        (minimum === null ? "" : " · Need " + rate.format(minimum) + " COP/USD at this fee") : "";
      form.querySelector("[data-quote-fit]").textContent = !quote.valid ? "Enter the checkout quote." :
        quote.concerns.join(" · ") || "Meets target, budget and arrival deadline.";
      return quote;
    });
    const complete = quotes.filter(quote => quote.valid);
    const best = complete.filter(quote => !quote.concerns.length).sort((a,b) => a.total-b.total || b.cop-a.cop)[0];
    container.querySelector("[data-quote-result]").textContent = best ?
      best.provider + (complete.length > 1 ? " is the lowest-cost quote that meets the plan: " : " meets the plan: ") + usd.format(best.total) + " total." :
      complete.length ? "Review the timing, budget or COP target before choosing a quote." : "";
  }

  plan.addEventListener("input", event => {
    if(fundingChoice)plan.elements.replaceFunding.setCustomValidity("");
    if (event.target === plan.elements.previewArrival) arrivalCustomized = true;
    selectedQuote = null;
    updatePlan();
  });
  function applySummary() {
    const {target,firstNeed,through,incomplete,availableOverride,available,budgetLabel,receipts,startDate}=planningInputs;
    root.querySelector("[data-remittance-summary]").textContent=fundingChoice&&plan.elements.fundingMode.value==="local"&&target===0?"Covered in Colombia · no remittance needed":savedPlan?.amount>0?"Planned to send "+displayCop(savedPlan.amount):
      summaryTitle(target,incomplete,receipts);
    const range=dateLabel(startDate)+"–"+dateLabel(through);
    const notes=[range+"."];
    if(availableOverride!==null)notes.push(displayCop(availableOverride)+" available for this plan.");
    else if(available!==null)notes.push(budgetLabel+" · "+displayCop(available)+".");
    if(firstNeed)notes.push("First funds needed by "+dateLabel(firstNeed)+".");
    if(incomplete)notes.push(incomplete+" undated or unpriced "+(incomplete===1?"movement is":"movements are")+" excluded.");
    root.querySelector("[data-remittance-note]").textContent=notes.join(" ");
    launcher.textContent=fundingChoice?"Edit funding plan":target?"Plan a remittance":"Review plan";
  }
  function keepPlan(decision) {
    rememberPlan({
      ...Object.fromEntries(controls.filter(input=>input.name!=="replaceFunding"&&(input.type!=="radio"||input.checked)).map(input=>[input.name,input.type==="checkbox"?input.checked:input.value])),
      arrivalCustomized
    },decision);
    applySummary();
    applied=true;
  }
  plan.onsubmit = event => {
    event.preventDefault();
    if(usePlan.disabled)return;
    confirmPlan(planningInputs.target);
  };
  fullButton.onclick=()=>confirmPlan(planningInputs.full);
  function confirmPlan(amount){
    if(!plan.reportValidity())return;
    if(fundingChoice&&transfer&&(transfer.actual!==null||transfer.receivedActual!==null)&&!plan.elements.replaceFunding.checked){plan.elements.replaceFunding.setCustomValidity("Confirm the correction of recorded funding before saving.");plan.elements.replaceFunding.reportValidity();return;}
    const {full,deadline,fullDeadline}=planningInputs;
    const usdAmount=estimateUsd(amount);
    if(usdAmount===null)return;
    const arrival=amount===full?fullDeadline:deadline;
    keepPlan({id:transfer?.id,amount,usd:usdAmount,full,due:sendDefault>arrival?arrival:sendDefault,arrival,localFunding:fundingChoice&&plan.elements.fundingMode.value==="local",localFunds:fundingChoice?number(plan,"localFunds"):null,localConfirmed:fundingChoice&&plan.elements.localFundsConfirmed.checked,localDate:plan.elements.from.value,replaceFunding:fundingChoice&&plan.elements.replaceFunding.checked});
    dialog.close();
  }
  quoteButton.onclick = () => {
    if(quoteButton.disabled||!plan.reportValidity())return;
    showQuotes(true);
    updateQuotes();
    plan.elements.budget.focus();
  };
  container.querySelector("[data-hide-quotes]").onclick = () => {
    showQuotes(false);
    quoteButton.focus();
  };
  for (const form of providerForms) {
    form.oninput = () => {
      selectedQuote = null;
      updatePlan();
    };
    form.onsubmit = event => {
      event.preventDefault();
      const quote = readQuote(form);
      if (!quote.valid) return;
      selectedQuote = quote;
      updatePlan();
      const due = sendDefault;
      keepPlan();
      dialog.close();
      makeDraft({ provider:quote.provider, name:quote.provider+" remittance", plan:quote.principal, fee:quote.fee,
        received:quote.cop, due, arrival:quote.arrival }, quote.concerns, transfer?.id);
    };
  }
  if(savedPlan){
    for(const input of controls){
      if(input.type==="radio")input.checked=input.value===(savedPlan.fundingMode??(savedPlan.amount===0?"local":"transfer"));
      else if(Object.hasOwn(savedPlan,input.name))input[input.type==="checkbox"?"checked":"value"]=savedPlan[input.name];
    }
    arrivalCustomized=Boolean(savedPlan.arrivalCustomized);
  }
  updatePlan();
  if(savedPlan&&!usePlan.disabled)applySummary();
}
