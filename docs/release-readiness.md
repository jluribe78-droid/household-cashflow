# v1.6.0 release readiness

December 11, 2026. Final v1.6.0 release validation record.

## Scope

The candidate contains Option F's navigation/period bar, typography and local fonts, sidebar motion, illustrated help, income layout, calendar navigation, table surfaces and spacing refinements, plus release/audit documentation. Cache versions are consistent across Option F modules and its entry styles.

Existing storage keys, sync configuration, financial calculations and backup schemas are unchanged. GitHub Pages remains static. Earlier comparison options and unrelated working-tree edits are outside this candidate.

## Validation

- `node --test tests/*.test.mjs`: all 16 tests pass, including separate currency balances, transfer fees, shortfall explanations, backup compatibility, safe action bindings, filters and sorting.
- Module syntax and local dependency/resource checks pass.
- Chromium UI checks cover all five views, regular/compact control typography, visible actions, menus, income/expense/payment/note/filter/remittance/account dialogs, and page/dialog bounds at 1536, 768, 390 and 320px.
- Sidebar checks additionally cover 981/980px, rapid reversal, one persistent trigger, no hover preview, no moving tooltip, animation cleanup and immediate Reduced Motion. Sticky header nodes remain stable, with zero child-list rebuild mutations during those sidebar checks.
- Desktop calendar arrow/Enter/Escape behavior and native mobile date inputs are checked. Jump/Today/payday arrival, income owner preselection and visible edit/remove controls are checked with fictional data.
- Sidebar edge meets the period bar before/after scroll; Jump To sits 8px above the first table section. Income card amounts share the right 16px inset. White income entries and transparent main table surfaces retain light horizontal boundaries.

Automated checks use isolated local Chromium and fictional data. These checks do not represent a VoiceOver/NVDA or physical-device Safari audit, and do not establish a frame-rate guarantee across devices.

## Publication checks

Publish the scoped v1.6.0 commit and tag while keeping previous interface/redirect paths available. Verify the deployed version, asset loading, redirects and fictional sample UI on desktop/mobile before declaring the release live. The GitHub release records the published commit and verification result.
