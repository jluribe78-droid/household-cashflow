# Household Cash Flow

[Open Household Budget v1.5.0](https://jluribe78-droid.github.io/household-cashflow/v2-f/). Existing live budgets continue using the same browser storage and private sync service. The previous app URL forwards here. [Previous interface](https://jluribe78-droid.github.io/household-cashflow/v2-d/rollback.html).

A static, browser-local app. Open it with a local static server (e.g. `python3 -m http.server 8000`), or put these files at the root of a GitHub repository and enable Pages from its branch root. There are no build steps, keys, external libraries, or live Google Sheet connection.

Import your private JSON backup using the app. Keep that file outside the repository. Month data lives in the current browser profile and site origin. Export a backup before clearing browser data, changing sites, or moving to another device. This is projected cash flow: cleared and planned amounts affect the projection; unknown rows can make closing balances unavailable. Enter zero when an item truly has no cash flow. The opening balances are starting account cash in each currency. Internal remittances reduce USD and add the actual COP received. Record a fee separately. If budgeting credit card payments as cash outflows, avoid entering the same card purchases again as account cash outflows.

The source uses W/M/3M markers on some rows. The app preserves them as text alongside source week groups. Source closing balances are reference snapshots. Imported USD and COP amounts retain original currencies. An explicitly blank source income that the sheet sums as zero is imported as zero with a missing-input label. Linked transfers without a usable numeric source value remain blank. New months copy marked recurring expenses as estimates and reset income and transfers. Review the amounts and the due dates each month.

Scenario figures are gross annual comparisons. Enter an effective withholding percentage and optional monthly benefit and retirement deductions to estimate take-home. Use a paystub or offer to confirm those inputs.
