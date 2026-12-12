# Mobile-First Expenses MVP

December 12, 2026 · Mobile implementation · Previous production baseline: [v1.6.4](https://github.com/jluribe78-droid/household-cashflow/releases/tag/v1.6.4).

Implemented for v1.7.0: a phone-only Expenses workspace uses the existing saved ledger and sync. The standalone prototype remains fictional and isolated. Design-system work is paused.

## Product Decision

Make the phone a fast companion for **adding expenses and confirming what cleared**. Keep the existing desktop interface as the planning workspace. Reuse one ledger, one set of posting rules, and the existing USD/COP month balances. Do not introduce a second mobile budget or import/copy process.

The mobile start screen should be **Expenses**, with Pending and Recent views, an obvious Clear action per pending entry, and one labeled Add expense action fixed near the bottom. Keep currency explicit on every amount. A compact All / USD / COP filter and name search are enough for the first version.

[Open the clickable sample](../prototypes/mobile-expenses/index.html). It uses fictional, in-memory data. Reloading resets it. It never reads local storage, signs in, calls sync or changes a live transaction.

## Why This Fits

| Reference | Observed pattern | Decision for this app |
| --- | --- | --- |
| [YNAB: Add transactions](https://support.ynab.com/en_us/how-to-add-transactions-in-ynab-HyDwA_byi?mobile-help=true) | Current mobile guidance places Add Transaction at the bottom of Home, Plan, Spending and registers; supports prefilled shortcuts. | One direct, labeled Add expense button. No need to find an account, sidebar or overflow menu first. |
| [Monarch: Manual transactions](https://help.monarch.com/hc/en-us/articles/360058441811-Creating-Manual-Transactions) | Manual entry asks for amount, merchant, date, account and category, with notes/tags optional. | Keep the essential facts visible; keep optional notes and planning detail out of the main path. Do not copy Monarch's account-balance behavior into this manual ledger. |
| [YNAB: Scheduled transactions](https://support.ynab.com/scheduled-transactions-a-guide-BygrAIFA9?mobile-help=true) | Scheduled and uncleared entries are distinct from confirmed cleared transactions. | A due date or Autopay label must never clear an expense automatically. Confirm actual amount and posting date. |
| [Apple: Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets) | A temporary sheet supports a focused task; more involved flows may need a larger surface. | A single-column entry surface that can occupy the screen while the keyboard is open. Avoid a short draggable sheet with nested scrolling. |
| [W3C: Target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum) | WCAG AA minimum is 24 CSS pixels with exceptions; enhanced target size is 44. | Use at least 44 × 44 CSS pixels for frequent actions, with a 48 px main action. Do not treat the AA minimum as the desired phone target. |

These are pattern references, not evidence that this app has achieved a particular entry speed or that competitors' financial logic fits it.

## First Screen

- Compact header: Expenses, selected month, truthful local/cloud sync state and access to More.
- Pending by default. Group past due, due today and upcoming entries; users can still find and clear an early payment.
- Each row: name and payment method on the left, amount plus currency on the right, date/status secondary, visible **Clear** action.
- Recent: cleared expenses with a visible way to correct the amount, date or payment method.
- Search by name; optional currency filter. No sort menu or density settings in the primary mobile toolbar.
- One persistent **Add expense** button, with safe-area padding and enough list padding that it never covers the last row.

Do not put total USD and COP into one unlabeled balance. Do not use swipe-only gestures, hover tooltips or unlabeled icon menus for the two essential tasks.

## Add Expense

1. Tap Add expense.
2. Enter amount first, with a numeric keyboard and a visible currency control.
3. Enter what it was for. Confirm payment method and date. Keep **Already cleared** explicit and off initially, preserving the existing pending-entry convention.
4. Add expense. Return to Pending with a clear saved/sync message.

Notes and optional categorization can be under More details. New recurring rules, remittance quote fields and household-income setup do not belong in this quick form. An existing planned bill should normally be cleared rather than recorded as another expense; the UI should explain this when the user searches a matching bill. Do not silently merge entries based only on matching text/amount.

For production, reuse existing entry validation and posting logic. Currency-specific payment options must remain intact. A card purchase must not also deduct its full amount from cash; later card repayment remains a separate cash movement.

## Clear Expense

1. Tap the row's labeled Clear action.
2. Review posted amount, actual posting date and payment method in a short confirmation surface.
3. Confirm cleared. The entry moves to Recent, which opens automatically.

Prefill a known planned amount, but require a real amount when the plan is unknown. Always display the posting date. Recommend Today for a newly posted item, editable by the user; this differs from the current desktop helper, which can prefill an older expected date. Resolve and test that default deliberately during production implementation. Never silently backdate a late bill or accept a future posting date.

Keep an explicit confirmation rather than a blind one-tap update: the actual amount/date can differ from the plan. This changes a ledger record; it does not initiate a bank payment. Do not apply a schedule change or clear other occurrences.

## Leave Out of the Initial Mobile Workspace

Full cash-flow tables and their density/sort controls; permanent sidebars; pay calendar; income schedules and scenarios; category-budget editing; remittance planning; account/debt management; analytics; month closing; AI recommendations. Provide **Full budget** in More for exceptional planning tasks. Do not delete any of these capabilities from desktop or change their data.

The native mobile date picker stays. Keep helper information accessible by tap when necessary; tooltips must not carry required instructions.

## Production Acceptance Criteria

| Area | Acceptance |
| --- | --- |
| Entry | Open the form in one tap. Required fields fit a single-column flow. The amount field gets the numeric keyboard after the user's action. Save is reachable with the keyboard open. |
| Clearing | Name, planned/actual amount, posting date and payment method remain explicit. No duplicated occurrence or unintended rule change. |
| Data | Same stable entry IDs, existing storage key, private sync and backup compatibility. Independent USD/COP carryovers and transfer-fee treatment stay unchanged. |
| Sync | Differentiate Saved on this device, Saving online, Synced, Offline and Needs review. Never display Synced just because the interface loaded. No automatic resolution of divergent copies. |
| Resilience | Preserve a draft on validation/network failure. Prevent duplicate submission. An offline save stays local and clearly says so; reconnect uses existing conflict handling. |
| Empty states | Distinguish no pending expenses, no recent items, no search results and no currency-filter results. Offer Add expense or reset controls appropriate to the state. |
| Access | 44 px frequent targets, 16 px input text, clear focus order, labeled buttons, screen-reader status announcements and Reduced Motion. Keyboard/Switch Control can complete both flows. |
| Layout | Check 320, 390 and 430 px widths, landscape, 200% text zoom and the software keyboard. No sideways page scroll or sticky action covering content. Verify on physical iOS Safari and Android Chrome before claiming device approval. |
| Existing budget | Export privately before release; use the read-only cloud checker to compare saved copies. After deployment, reload the same signed-in tab and verify Synced plus the user's expected records. Never clear browser storage as a cache workaround. |

## Delivery Sequence

1. Review the focused sample and confirm the phone's two-task flow.
2. Implement the mobile-only presentation against existing ledger actions; avoid a backup/storage migration.
3. Test fictional same-currency cash/card cases, different posted amounts, zero/unknown inputs, earlier/later dates, closed months, offline save, sync conflict and repeated taps.
4. Publish a separate reviewed mobile release. Verify the existing live data; physical iOS Safari and Android Chrome checks remain device acceptance work.

The prototype demonstrates the interaction and layout only. It does not implement production ledger calculations, offline sync, duplicate matching or complete posting validation. No native app, bank connection or external AI service is required for this MVP.

## v1.7.0 Verification

The production mobile UI was checked with fictional budgets at 320, 390 and 430 px, plus a reduced-height viewport for form scrolling. Add, clear with a corrected amount, explicit already-cleared entry, COP card choices, Recent, search reset, Full budget/return, repeated submission, local-storage failure and concurrent-tab detection were exercised. Financial tests cover currency carryovers, schedules, unknown/zero amounts, closed months, posting dates, card cash treatment and existing backup restoration. Existing sync was also exercised with a fictional network: conditional upload, failed-network local retention, and reconnect upload passed. Desktop remains the full planning interface. These browser checks do not establish physical-device keyboard or screen-reader approval.

The form keeps a draft open if validation or local saving fails. A concurrent local-budget change blocks submission rather than replacing the newer copy. Successful local saves use the existing sync reconciliation and conflict handling. No new ledger storage key or backup version is introduced. Existing imported note metadata remains intact; the optional mobile note uses the same memo field as desktop.
