# Credit & debt and table interaction patterns

December 11, 2026 · production Option F

## Evidence and decisions

Use the project's Magnetic research notes and UI foundations for control hierarchy, semantic color, spacing and responsive behavior. This iteration adapts those patterns; it does not copy the Figma library wholesale or establish the future design-system semantic contract.

- [Monarch: manual account editing](https://help.monarch.com/hc/en-us/articles/360058636951-Edit-Accounts) and [manual balance history](https://help.monarch.com/hc/en-us/articles/14882425704212-Importing-Account-Balances-Manually) support a dedicated account record, dated balance snapshots and editable metadata. Adopt this distinction between account balances and individual transactions.
- [Monarch: bill tracking](https://www.monarch.com/blog/introducing-bill-sync) distinguishes statement balances, minimum payments and due dates. Keep those fields explicit; missing minimums and dates remain unknown rather than invented.
- [YNAB: credit card payments](https://support.ynab.com/en_us/credit-card-payments-a-guide-r1_506Q1j) distinguishes a payment's cash movement from the card's balance. Saving a debt snapshot must not deduct cash again. Cash payments continue to be recorded once in the existing ledger.
- [Carbon: data-table guidance](https://www.carbondesignsystem.com/building-blocks/core/components/data-table/guidelines) supports a grouped toolbar for search and table-specific controls. Bound search width on large screens, keep Filter and Sort adjacent, and distinguish the Density appearance preference.

## Reusable interaction rules

Column help always follows its label, including right-aligned numeric headings and sticky copies. Both help and action tooltips use an eight-pixel gap, centered placement above the trigger, viewport clamping, and a below-trigger fallback when needed. Differences near a viewport edge are intentional collision avoidance. Hover and keyboard focus disclose action names; mobile retains text labels. Tooltips never supply the only accessible name.

Edit payment uses a wallet with a pencil; Change card uses a card with a change arrow; Use card uses a card with a plus and keeps its text label. These are contextual quiet actions. Clear stays explicit, while edit/remove remain compact row icons. Color is supplemented by labels and shapes.

Debt totals remain separate by native currency. Converted reference amounts from spreadsheets are not imported a second time. Minimums use their explicitly stated payment currency, even when the debt's balance currency differs. Regular APR and promotional terms are separate: a note about a promotion is not enough to fabricate an exact expiry date or payoff schedule.

The tracker supports creation, editing, dated balance updates, APR, optional limits and utilization, minimums, optional due dates, notes, optional links to existing payment methods, archive/restore, search and sorting. Mobile uses bordered account cards with the same spacing rhythm. Snapshots older than 30 days carry an update notice. Paid-off accounts stay visible until archived.

## Persistence and future integrations

`debtAccounts` is an optional addition to the version-2 budget object. Existing backups restore without it. Full backups and private budget sync retain it. No account details or imported figures belong in the repository. Import accepts a validated `household-debt-snapshot` version-1 file, previews additions/updates, and keeps same-date or newer local balances. Imports do not alter the linked spreadsheet.

Stable account IDs, native currency, source keys and dated balance history provide a starting point for future provider adapters. Bank integration, automatic interest accrual, amortization and debt-payoff recommendations are not implemented. Future adapters must reconcile account identities and snapshots without duplicating ledger payments.

## Acceptance checks

Test native-currency totals, minimum currencies, missing balances, archived and credit balances, duplicate IDs, malformed imports, backward-compatible backups, old imports after manual edits, same-date corrections and backdated snapshots. Exercise desktop, tablet and narrow mobile layouts, keyboard forms, empty search recovery and unchanged cash-flow entries after debt edits. Keep all test data fictional.
