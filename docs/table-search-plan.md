# Table search, filtering and sorting · implemented in v1.2.0

Status: implemented in Option F v1.2.0. These controls do not change ledger data or its calculation order.

## Placement and hierarchy

Keep the current search in the Cash flow timeline toolbar. Place **Filters** with an active-filter count and **Sort: Date · oldest first** beside it on desktop. Keep Add expense and Plan remittance in the main action group. Density remains a view setting with separate spacing.

On mobile, search fills the first row; labeled Filters and Sort controls share the next row and wrap if needed. Filters opens a sheet with a title, close button, Reset filters and Apply filters. Use existing menu, modal, focus and reduced-motion patterns. Desktop uses the same dialog fields and focus behavior. Applied filters appear as removable chips below search; these chips are interactive selections, distinct from status and coverage indicators.

## First filter set

- Scope: All sections, USD, COP, Remittances. Keep the existing section jump navigation.
- Type: Income, Expense, Remittance, Card repayment.
- Status: Pending, Cleared, Past due. Derive past due from the same ledger status logic.
- Date range: use the displayed due/posted date; include a separate No date option.
- Payment: Cash, card or credit line; show source-specific choices only when applicable.
- Needs attention: Cash shortfall, Missing date, Missing amount, Projected COP coverage.

Combine fields with AND; multiple choices within one field use OR. Search and filters apply together. Keep filters and sorting through edits and returns from Overview. Reset the date range when changing month, announce the reset, and preserve other choices in the current tab. Do not put these temporary preferences in the shared budget backup.

Expand search to item, notes, category, person, source, payment method, recipient/provider, date and amount. Normalize accents and case. Parse amount queries against numeric values so separators and USD/COP formatting are predictable. Document whether all words must match. Search must include generated card repayments and expected arrivals.

## Sorting and financial meaning

Default to date ascending with the ledger's stable same-day order. Other choices: Date newest first, Item A–Z/Z–A, Amount high–low/low–high, Status. Sort amounts numerically within each currency table; remittance amounts sort by USD sent, with COP received remaining secondary. Unknown amounts and undated items go last in both directions. Use ledger order as a stable tie-breaker.

Always calculate the entire chronological ledger before applying filters or display sorting. A row's Cash left remains its balance after that transaction in ledger order. When another sort is active, display **Cash left follows date order** and offer **Restore date order**. Explanations always show the full chronological trail, including transactions hidden by filters.

Keep month totals labeled **Full month**. If matching totals are later added, label them **Matching results** and separate USD and COP. Do not combine currencies or double-count remittance principal as household spending. A transfer may appear in multiple timelines; combined result counts must deduplicate transactions or explicitly count displayed rows.

Begin with the toolbar Sort control on all breakpoints. Optional clickable column headers can follow after the sticky header implementation supports one operable control and consistent focus. Use native buttons, a visible direction indicator and aria-sort on the active header. Avoid duplicate tab stops in sticky copies.

## Empty and incomplete states

| Situation | Message | Recovery |
| --- | --- | --- |
| No entries in this month/section | No transactions yet | Add expense / Add income / Plan remittance, appropriate to context |
| Search finds nothing | No transactions match “…” | Clear search; keep other filters |
| Filters find nothing | No transactions match these filters | Clear filters; keep search |
| Search + filters find nothing | No transactions match your search and filters | Clear search, Clear filters; secondary Reset view |
| One section has no matches | No matching USD/COP/remittance entries | Keep the section heading and matching sections visible |
| Missing information prevents coverage | Add missing dates or amounts to check coverage | Open affected entries; never show “No shortfalls” as assurance |

Keep search, active filters and recovery actions visible. Hide unrelated Today/date dividers and empty table bodies in the result area. Do not replace a no-results state with an Add transaction prompt. Announce result counts politely after typing settles; do not move keyboard focus. Clearing search returns focus to search.

## Implementation sequence and acceptance

1. Extract a read-only table view model with searchable fields, filters, stable sorting and distinct empty-state reasons. Keep ledger calculations upstream.
2. Implement search recovery and per-section empty states, with visible result counts and full-month totals.
3. Add filters, active chips and the shared desktop/mobile Sort control.
4. Verify sticky headers, row details, direct links, keyboard interaction, mobile sheet focus and large-data performance. Optional sortable column headers remain a future enhancement; the toolbar Sort control is implemented.

Use fictional fixtures covering both currencies, partial card funding, synthetic card repayments, separate send/arrival dates, fees, zero values, unknown amounts, undated entries, same-day ties, accented text, long labels and cross-month entries. Assert that balances and confirmed totals remain identical before/after filtering and sorting. Test at 1536, 768, 390 and 320px, keyboard-only, reduced motion and enlarged text. Opening an explanation or following a link must reveal its source row and state which filters were cleared.

## Reference patterns

[WAI sortable table example](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/) describes sortable header buttons and aria-sort. [Carbon's filtering example](https://react.carbondesignsystem.com/?path=/story/components-datatable-filtering--default) provides a no-results message with a clear-filter recovery action. Adapt these behaviors to the existing Option F hierarchy, spacing and status semantics.

## Related action and status refinements

All status pills use Pending’s 14px type, 20px line height and 4px/10px padding. Compact payment/card/note actions use 18px icons with accessible labels and hover/focus tooltips on desktop. Touch layouts keep visible text labels and 44px targets. Clear, Use card and planning/recovery actions remain labeled. Notes stay readable when present.

Tooltip behavior follows [Carbon accessibility guidance](https://www.carbondesignsystem.com/building-blocks/core/components/tooltip/accessibility) and [WCAG hover/focus guidance](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus): hoverable content, keyboard focus, Escape dismissal, and no focus inside the tooltip. These visual labels introduce no new keyboard shortcuts.
