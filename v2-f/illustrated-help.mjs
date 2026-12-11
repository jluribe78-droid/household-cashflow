import {icon} from './icons.mjs?release=1.6.0';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const definitions={
 Item:['edit','Example: “Example utilities”. Edit the name to identify this particular entry.'],
 Schedule:['calendar','Example: Dec 15 · Monthly. A date places this occurrence on the timeline; a repeat schedule creates future occurrences.'],
 Amount:['edit','Example: $25.00 USD or 95,000 COP. Keep the original currency; a converted equivalent is secondary.'],
 Status:['check','Pending means not confirmed. Cleared means it posted. Past due means its due date has passed and it still needs review.'],
 'Cash left':['payment','Example: $100 cash before an expense − $25 paid from cash = $75 cash left. A purchase entirely on credit leaves cash unchanged until repayment.'],
 Coverage:['card','Cash covers: expected cash can fund the bill. Short: there is a funding gap. A card name identifies credit funding; choosing one changes the cash projection.'],
 Notes:['note','Example: “Amount confirmed on statement”. Notes add context to this occurrence without changing the calculation.'],
 Actions:['edit','The pencil edits this entry. The bin opens removal confirmation. Plan transfer opens the remittance planner.'],
 'Opening balances':['calendar','Starting USD and COP balances are separate. A month’s closing balances feed the next month; an unconfirmed prior close makes the opening provisional.']
};
export function illustratedHelp(label,description){
 const fallback=/rate|equivalent|exchange/i.test(label)?['payment','Example: 35,000 COP ÷ 3,500 COP/USD = $10 USD, before fees. A reference rate is an estimate; the actual posted deposit remains authoritative.']:['note','Use this information to interpret the nearby value. Saved transaction amounts and dates remain the source for calculations.'];
 const [kind,example]=definitions[label]??fallback;
 const preview=label==='Status'?'<div class="help-state-preview"><span class="entry-status pending">Pending</span><span class="entry-status cleared">Cleared</span><span class="entry-status past-due">Past due</span></div>':label==='Actions'?'<div class="help-state-preview">'+icon('edit')+'<span>Edit</span>'+icon('remove')+'<span>Remove</span></div>':'';
 return '<div class="help-title">'+icon(kind)+'<strong>'+esc(label)+'</strong></div><p>'+esc(description)+'</p>'+preview+'<div class="help-example">'+esc(example)+'</div>';
}
export function actionExplanation(label){
 const rules=[[/^Add (income for|unassigned income)/i,'Record an income entry with this person already selected. This does not change their recurring schedule.'],[/^(Edit|Set up) schedule/i,'Review the repeat frequency, dates and expected amount for this person and income source. Schedule changes control future occurrences.'],[/^Edit payment/i,'Review or correct how this expense is funded: cash, a card, or a combination. Cash left is recalculated from that choice.'],[/^Change card/i,'Choose a different saved card or credit line for this expense.'],[/^Use card/i,'Review credit funding for this expense to address its projected cash shortfall.'],[/^Add note|^Edit note/i,'Add or update context for this entry without changing its amount or date.'],[/^Remove|^Delete/i,'Review the entry and confirm removal before it is deleted.'],[/^Edit/i,'Open the saved entry to review and change its details.'],[/^Show household income/i,'Expand income details in place. The timeline responds to the space used by the panel.'],[/^Collapse household income/i,'Close the income details and return space to the timeline.'],[/^Show navigation/i,'Expand the budget views in place. Choose a monthly planning view or Accounts.'],[/^Collapse navigation/i,'Collapse the navigation column and return its space to the workspace.'],[/^Back to top/i,'Return to the beginning of this page and its navigation control. Reduced Motion uses an immediate jump.'],[/^Choose|^Open.*calendar|date/i,'Choose a date using the calendar or keyboard. The selected date is applied to this field.'],[/^Close|^Dismiss/i,'Dismiss this panel. Use the task’s save or confirmation action to apply changes.']];
 return rules.find(([pattern])=>pattern.test(label))?.[1]??'';
}
