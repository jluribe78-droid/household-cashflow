# Whole-app control audit · Option F

December 11, 2026 · v1.5.0

## Scope and decisions

Audit the production application rather than revising the archived comparison options. Reuse the supplied Magnetic notes and the agreed [navigation/icon rules](navigation-and-icon-patterns.md). This is an implementation contract for the current UI, not the deferred Figma library or final AI semantic schema.

Covered surfaces: Overview and Needs review, Explain cash left, Entries in USD/COP/Remittances, income cards/calendar/schedules, Category budgets, Income scenarios, Credit & debt, month navigation/menu, Budget settings, and the shared income/expense/payment/note/filter/remittance/account/settings dialog patterns. Inspect hidden and responsive controls too: a shared visual treatment must not expose a mobile-only or hidden control.

## Action and type scale

| Category | Label typography | Geometry and treatment |
| --- | --- | --- |
| Main action / modal commit | 16px / 24px, weight 600 | 44px minimum height; 9px × 16px padding; primary fill for the task's main outcome. |
| Regular alternative / modal Cancel | 16px / 24px, weight 600 | Same regular geometry; blue outline for an alternative, transparent quiet treatment for Cancel. |
| Contextual / toolbar action | 14px / 20px, weight 600 | 36px desktop, 44px touch; 7px × 8px desktop padding and 11px vertical touch padding. Preserve the agreed outline for named income/schedule shortcuts. |
| Menu item | 16px / 24px, weight 600 | 44px minimum height, 9px × 12px padding; quiet full-width row. Supporting description: 14px / 20px, weight 400, 4px gap. |
| Navigation shortcut | 14px / 20px, weight 600 | Native link, transparent surface, 44px target, 8px × 12px padding, destination/date icon where it aids recognition. |
| Compact icon action | 18px glyph | 36px desktop / 44px touch target. Specific accessible name and hover/focus tooltip. Ambiguous touch actions retain text. |
| Structural icon | 20px glyph | 44px target for panel toggles, close and desktop date-field triggers. Compact arrows and help marks use 16px glyphs. |
| Form picker/input | 16px / 24px, weight 400 | Neutral field border; 44px minimum picker height. Toolbar/menu pickers use 14px / 20px. Native fallbacks retain browser keyboard/touch behavior. |
| Disclosure | 14px / 20px, weight 600 | Inline disclosure: right when collapsed, down when expanded; popup settings menu: down when closed, up when open. Income-group heading disclosures retain 18px / 24px heading typography. |
| Filter chip | 14px / 20px, weight 600 | A removable active criterion, with a subtle selected surface and close glyph; not a primary action. |

Inline editors inherit their data value's typography. Month headings, money, headings, statuses and prose are not relabeled as CTAs merely because some are interactive. Calendar grids preserve their compact date layout. These are explicit semantic exceptions rather than arbitrary size changes.

## Shape, border and interaction rules

Use an 8px control radius and a 1px resting border: accent for outlined actions, transparent for quiet actions, accent fill for primary, and danger fill for final removal/replacement confirmation. A removal request remains a quiet danger action until confirmed. Use a 2px focus outline with 2px offset, and the same subtle hover surface for peer quiet/outlined/menu controls. Do not apply hover or focus meaning to noninteractive status labels.

Shared styles are in `v2-f/controls.css`. `control-system.mjs` assigns category/size attributes from the existing semantic elements, explicit action classes and scoped context. It does not change financial state or event handlers. An insertion observer handles newly created controls; it does not observe data attributes or continuously measure layout. Explicitly preserve hidden state, desktop/mobile visibility, inline data typography and date-grid interaction.

## Icons and content fixes

- One `icons.mjs` registry supplies repeated plus, check, pencil, trash, payment sliders, card variants, note variants, calendar, close and disclosure glyphs.
- Creation entry points use the same plus. Save/commit labels do not receive decorative icons.
- Clear uses the same vector check in tables and income cards.
- Debt account editing uses the same pencil as other editing actions, with visible text on touch. Archive remains labeled because it differs from removal.
- Add/Edit note retain distinct plus/pencil variants. Compact and structural close controls use the same glyph family.
- Generic disclosures use a consistent chevron instead of mixed browser triangles. The user's specified sidebar arrows remain unchanged.
- Standalone Overview shortcuts share the quiet navigation pattern. Transaction names and reference links remain inline links.
- Actions-column alignment uses the visible label/glyph edge rather than the padded control box. Provide enough column space for Plan transfer and View remittances before wrapping.
- Coverage retains the card name and card action, but hides the on-credit/from-cash breakdown at the user's request. Payment allocation, scheduled repayments, cash-flow calculations and stored debt accounts remain unchanged.
- Related heading/supporting copy uses an 8px block gap, with 16px before subsequent content. Keep this distinct from the spacing between modal header/body/footer regions.

## Validation

Use fictional fixtures only. Inspect computed typography, border width, radius, target size, focus/hover, disclosure state, action glyphs and visible alignment across desktop, tablet and narrow mobile layouts. Exercise creation/edit/clear/note/filter/planner/household/source/payment-method/category/scenario/debt forms without performing financial actions. Check date-picker keyboard interaction, dynamic controls, hidden state, no page overflow, reduced motion and unchanged ledger results. Keep the existing financial, backup, filtering and explanation regression checks passing.

Verified normal-pointer layouts at 1536, 768, 390 and 320px; coarse-pointer checks at 1536 and 768px exercise larger touch targets and responsive details. Source fixtures include pending and cleared entries, shortfalls, credit allocation, undated entries, zero transfers, category budgets, scenarios and a debt account. Native-picker keyboard events include both key-down and key-up.
