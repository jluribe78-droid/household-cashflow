# Releases

## v1.9.5 · December 17, 2026

Confirmed local Colombia funds are available at the start of their recorded day, preventing a false same-day shortfall when a bill appears earlier in saved row order. Other actual postings retain their existing order; expected funding still follows same-day outflows. Month totals and carryover are unchanged.

Restores a local-funding reference in the USD timeline: Covered in Colombia, no USD sent, COP amount and its USD equivalent, plus the funding-plan action. The row is informational and excluded from cash movements and subtotals. Real USD remittances retain their existing debit rows.

All 43 automated checks pass. Fictional desktop review verified reference visibility, unchanged USD totals and opening the funding planner. No saved financial data or backup schema changes.

## v1.9.4 · December 16, 2026

Local Colombia funding now has a COP-only cash movement, separate from household income and cross-currency remittances. Planned funds update projected COP cash; confirming they are available updates cleared COP cash. USD cash is unaffected, expense rows stay intact, and both currency balances carry independently. Funding can be revised through Edit funding plan; replacing recorded funding requires explicit correction consent and passes posting checks.

The remittance table distinguishes COP received by remittance from local Colombia funds. The USD-equivalent cost remains informational. Existing version-2 backups remain accepted; the optional localCoverage marker is preserved and validated. All 42 automated checks pass, including local/transfer switching, no duplicate income or USD debit, confirmed versus projected funding, restore and month carryover. Fictional desktop verification covered correcting a posted transfer, revising local funds and the resulting next-month opening.

## v1.9.3 · December 16, 2026

Adds an explicit, saved funding choice to the Option F planner: Send a remittance or Covered in Colombia — no remittance needed. Local coverage uses available COP, disables transfer-only controls, and requires sufficient coverage for the selected range. The choice survives reopening and backup restore, can be changed later, and cancellation restores the saved choice. Local plans do not create COP income or reduce USD cash. Previously posted transfers remain unchanged and require a separate correction.

All 41 automated checks pass. Fictional desktop verification covered insufficient funds, local coverage save/reload, switching to a transfer and back, and cancellation. Backup version 2 and existing plans remain compatible.

## v1.9.2 · December 16, 2026

Shows the Colombia funding status and monthly COP expense cost with its USD equivalent directly beneath the Remittances heading, as well as below the USD table. The same derived summary distinguishes local coverage, received remittances, projected coverage and remaining funding needs. Both locations open the existing funding planner; neither creates an expense, income or cash movement. Financial formulas, storage, sync and backup schema are unchanged.

Validated with 40 automated checks and desktop review of the summary, planner and independent currency carryover.

## v1.9.1 · December 16, 2026

Adds a visible Covered in Colombia action beside the USD cost reference. It opens the existing funding planner with the available-COP field focused and an explanation of local coverage. A zero-transfer plan is explicitly confirmed as covered; insufficient funds continue to show the remaining transfer need. Opening or cancelling the planner never marks bills covered or changes balances.

Income keeps Edit and Remove actions in Household Income and the ledger, including cleared entries saved in another month. Actions resolve the original saved record by ID and preserve the displayed month. The editor identifies the source month and applies expected-date and recurrence changes there; cleared cash still follows the posted date. Removal affects the original occurrence once and leaves other scheduled entries intact.

Closed source/posting months continue through explicit correction and reopening. Income edit/removal drafts reject records changed or removed while the form was open. Existing sync, backup schema, saved entries and balance formulas are unchanged.

All 40 automated checks pass. Fictional desktop and 390 px Full budget checks covered creating income, cross-month cleared edits, zero actual income, cancellation, deletion from the card and edit form, reopening a closed posting month, and correct subsequent-month carryover.

## v1.9.0 · December 16, 2026

Adds a persistent Colombia expenses cost reference directly below the USD table. It shows the monthly COP expense subtotal in COP and its estimated USD equivalent at the reference rate, plus local coverage, planned/received remittance, partial funding or missing-data states. Its action opens the existing remittance planner. The summary stays visible when ledger transactions are filtered and reflows on mobile in Full budget.

This is a derived cost reference, not another ledger expense. Locally covered costs do not reduce USD cash. Remittance principal and fees retain their existing single cash impact; no COP income is generated. Existing transfers, expenses, independent currency carryovers, sync and backup format remain unchanged. Saved available-COP overrides are identified as planning assumptions. Same-day or late full funding is labeled planned with a timing warning.

All 40 automated checks pass. Fictional desktop and 390 px Full budget checks cover local funding, transfer planning, the planner shortcut and responsive layout.

## v1.8.1 · December 15, 2026

Balance-explanation links reveal their contributing entry by resetting the current search/filter/sort view before navigating. A pending expense hidden by a Cleared filter is now shown correctly. Financial data and sync are unchanged.

## v1.8.0 · December 15, 2026

Cleared expenses retain Edit and Remove actions, and pending income retains Clear, after closing a month. Correcting a closed period explicitly offers to reopen the affected source/posting months and every later closed month before continuing. Previous confirmed USD/COP amounts are retained in closing notes; later openings recalculate independently. Posting-date and credit-funding safeguards remain in place.

Phone Recent expenses can be edited or deleted with confirmation, including closed-period correction. Explain balance beside each USD/COP closing shows saved or carried opening cash, cleared movements, pending cash, credit-funded expenses, projected closing and any saved confirmed closing, with links to contributing entries. Starting balances are identified as saved inputs, not bank-verified funds.

No financial import, migration, storage key, sync service or backup schema changed. All 34 automated checks pass; desktop and 390 px phone flows were checked using fictional data. No real budget records were edited during release verification.

## v1.7.3 · December 14, 2026

Consolidates imported weekly/biweekly expense occurrence rules in the next-month draft when matching current-plan bills occupy distinct dates on the same cadence. Uses the latest planned occurrence; same-date distinct rules and monthly bills remain separate. Does not change saved rules, prior months or balance calculations.

## v1.7.2 · December 14, 2026

Next-month drafts no longer resurrect old weekly, biweekly or monthly expense rules that have no active occurrence in the previous month. Existing current-plan rule identities remain distinct; quarterly and annual schedules remain eligible between occurrences. Prior months and all saved rules are unchanged. This prevents stale schedules from duplicating the revised current plan.

## v1.7.1 · December 14, 2026

Adds Delete month plan under Month actions. Deletion is limited to the latest open, unposted month; the first month, closed months, cleared history and cross-month postings/card payments/transfer arrivals are protected. A full-backup download and explicit confirmation precede deletion. Stale drafts and local save failures leave the saved budget intact.

Recreating the next month retains current recurring schedules and uses the previous month’s latest planned amounts and names for matching recurring expenses. One-time entries and cleared amounts are not copied. Previous months, initial balances and recurring rules remain unchanged. USD and COP openings continue from previous provisional or confirmed endings independently. Existing sync and backup format are unchanged.

All 28 automated checks pass, including delete/recreate continuity, confirmed carryover, propagation across multiple open months without closing, explicit zero history, and cross-month protections.

## v1.7.0 · December 12, 2026

Adds a focused Expenses workspace on phones up to 640 px: Pending/Recent views, name/payment/amount search, USD/COP filters, and a persistent Add expense action. Clear confirms actual amount, posted date and payment method; Recently cleared entries can be corrected. Full budget remains available under More, and desktop planning remains intact.

Uses the same ledger, entry IDs, posting validation, storage and sync. No data migration or backup-format change. Forms retain drafts on validation/storage failure, block stale submissions after another tab changes the budget, and guard repeated saves. Card purchases and cash payments retain their existing financial treatment; scheduled bills clear independently.

Validated with fictional data at 320/390/430 px, shortened form viewport, and desktop. All 23 model/control tests pass. Physical-device iOS/Android acceptance remains outstanding.

## v1.6.4 · December 12, 2026

Fixes action tooltips being discarded when hovering a different control soon after a click. Removes the global click cooldown and limits pointer dismissal to the clicked sidebar toggle. Moving a sidebar no longer blocks the other toggle until an unnecessary exit/re-entry. Help entered during motion is scheduled again when the transition settles. The clicked toggle still stays quiet until an intentional pointer exit, and keyboard help remains available.

No ledger, saved budget, normal sync or backup-format changes.

## v1.6.3 · December 11, 2026

Replaces competing sidebar width, height and JavaScript button animations with a shared View Transition. Layout updates once while browser snapshots carry the 220 ms motion. The same controls stay in the DOM, left navigation and Household Income push content into their final responsive layout, interrupted toggles converge on the latest choice, and Reduced Motion (or browsers without View Transitions) switches immediately.

Pointer help and hover fill on sidebar toggles remain dismissed after clicking until a physical pointer exit/re-entry; layout-generated hover events cannot rearm them. Keyboard focus remains visible. Verified responsive reversal, no tooltip reopening after 1.5 seconds, rearmed help after deliberate pointer movement, and only one or two ledger resize observations during a transition.

No financial data, ledger calculations, normal sync, authentication or backup format changed. The separate read-only budget check remains available.

## v1.6.2 · December 11, 2026

Fixes Household Income panel motion across desktop breakpoints and removes the mobile padding snap at collapse. The existing toggle follows its destination without negative animation progress; Reduced Motion and interrupted reversals remain supported. Action tooltips wait 500 ms, cancel on pointer exit, and stay dismissed after clicks while retaining keyboard help.

Overview now separates cards with restrained surfaces and outlines, and sections with subtle inset-aligned rules and consistent spacing.

Adds a separate read-only online-budget checker under Budget Settings. It authenticates temporarily, reads the saved cloud budget, compares it with the browser copy, and offers separate downloads. It never runs reconciliation, uploads budget data, restores either copy, or stores its temporary login. Existing normal sync and ledger calculations are unchanged.

Includes a manual release and recovery guide. Automated checks cover responsive layout, sidebar reversal and Reduced Motion, pointer/keyboard tooltip behavior, ledger regressions, and read-only budget verification.

## v1.6.1 · December 11, 2026

Fixes Settings menus being covered by the sticky Budget Period bar. Sign-in, backup and payment-method actions now receive pointer interaction above the period bar. Verified actual click hit testing and sign-in dialog access at desktop/mobile widths. Storage, authentication, cloud sync and financial data are unchanged.

## v1.6.0 · December 11, 2026

Adds in-place view navigation and a shared sticky Your Budget period bar. Both sidebars use one persistent trigger, responsive reflow and coordinated motion with Reduced Motion support. Sidebar tooltips are suppressed while moving; the income trigger follows its live destination, and sticky table headers reuse their elements during resizing.

Inter body text and Sharp Sans headings, shared toolbar heights, illustrated help, consistent spacing and a quieter page gradient refine the interface. Entries use the page canvas with light bottom borders. Jump To sits closer to its table; Today and clickable paydays retain consistent navigation and arrival feedback.

Household Income groups use shaded person headers, labeled contextual Add income actions and white entry rows with direct edit/remove access. Amounts align to the right inset; dates, cadence and status have a consistent reading order without redundant Received by or Occurrence fields. The calendar stays in place, highlights today's listed paydays and uses compact links with comfortable tap targets.

Existing browser storage, private sync, ledger calculations and backup formats remain unchanged. See `docs/release-readiness.md` for validation and release scope.

## v1.5.0 · December 11, 2026

Whole-app icon and CTA audit introduces shared glyphs and control-category styling across tables, cards, menus and dialogs. Regular actions use 16px/24px typography; contextual/toolbar actions use 14px/20px. Button borders, focus rings, radii, padding, hover states and touch targets follow shared rules. Creation/check/edit/remove/note/payment/calendar/close/disclosure icons are reused; native data-value typography and responsive visibility are preserved.

Actions-column labels and glyphs align by their visible edge. Heading/supporting copy gaps are tighter and consistent. Coverage keeps card names and actions while hiding the on-credit/from-cash breakdown at the user’s request. Financial allocation, debt accounts, ledger calculations and backups remain unchanged.

Validated all five views and core forms at desktop/tablet/mobile widths, coarse-pointer targets, date-picker keyboard behavior and existing ledger/filter/sort/navigation regressions.

## v1.4.1 · December 11, 2026

Numeric table headings, body values and footer totals now share a text edge with trailing help in a dedicated rail, including sticky headers. Coverage actions align with the first text line, including wrapped card names. Edit payment uses adjustment sliders; Add/Edit note use distinct plus/pencil variants.

The income sidebar toggle is icon-only with accessible labeling and tooltips. Jump to cash flow is mobile-only again. Redundant timeline section dividers are replaced by spacing; ledger row/table boundaries remain. Financial calculations and saved data are unchanged.

## v1.4.0 · December 11, 2026

Section jumps, Today and clickable paydays share a quiet navigation treatment, consistent icon spacing, focus behavior and brief arrival highlights. Payday links open the relevant income groups, highlight same-date entries and support direct anchors. Reduced Motion uses immediate scrolling and a static arrival cue.

Search, Filters and Sort form one toolbar group; Density occupies a distinct display group. Sort and Density use matching trigger heights, centered contents and consistent label/value typography. Icon criteria are documented by purpose and action family rather than button priority. Financial calculations, debt accounts and backup compatibility are unchanged.

## v1.3.1 · December 11, 2026

Corrects an older numeric-header style override so every help icon follows its heading, including sticky table headers. Credit tracker and financial calculations are unchanged.

## v1.3.0 · December 11, 2026

Credit & debt adds manually maintained accounts, native USD/COP totals, minimum payments by payment currency, APR, optional credit limits and utilization, due dates, dated balance history and archive/restore. Debt snapshot imports preview changes and preserve newer manual updates. Account updates never duplicate cash-flow deductions. Debt accounts persist in existing private sync and full backups; old backups remain compatible.

Header help icons now consistently follow labels and share tooltip placement with contextual actions. Edit payment and Use card have distinct icons. Timeline search has a bounded desktop width, with grouped filter and sort controls and responsive layouts.

## v1.2.0 · December 11, 2026

Table filtering, stable numeric/date/name/status sorting, active-filter chips and separate no-results recovery states are live. Search supports notes, payment methods, dates, accents and formatted numeric amounts. Cash left and month totals continue to use the complete chronological ledger. Temporary view preferences stay in the current browser tab; they do not sync into the budget.

Status pills share Pending’s typography and roomier, consistent padding. Payment, card and note actions use compact desktop icons with hover/focus tooltips; touch layouts retain text labels. Clear, Use card and transfer planning retain explicit labels. Existing edit/remove icons use the same tooltip behavior.

Filters use a shared desktop dialog and a mobile sheet with Reset, Cancel and Apply controls. Source transaction links and Today reveal their target by clearing relevant view constraints with an announcement. No backup schema or financial calculation changes.

## v1.1.1 · December 11, 2026

Explain cash left now works with the live ledger in Overview → Needs review. Each cash outflow that creates or deepens a negative balance has an expandable explanation with the prior balance, exact ledger cash movement, resulting balance, and linked chronological transaction trail. Transfer fees and card repayments use the same ledger rules as Cash left. Unknown inputs are identified; no external AI service receives financial data. Three shortfalls are shown initially, with remaining cases expandable and audit trails loaded on demand.

The proposed filtering, sorting and no-results behavior is documented in `docs/table-search-plan.md`; those controls are planned separately.

## v1.1.0 · December 11, 2026

Option F becomes the live interface with Needs review, consistent funding warnings, and separate available and projected COP coverage. The cash-left explanation remains a fictional sample prototype at `v2-f/?demo=shortfall`.

The release reuses the production local-storage key, Supabase configuration, sync session and conflict protection. Existing version-2 JSON backups remain compatible. Private financial data stays outside the repository. Sample mode disables persistence and sync.

The existing `v2-d/` link forwards to `v2-f/`, preserving query parameters and timeline links. The previous interface remains at `v2-d/rollback.html`. It uses the same ledger and should be used in one tab at a time.

Validation includes ledger calculations, storage and backup compatibility, sign-in availability, sample isolation, and desktop/mobile layout checks.
