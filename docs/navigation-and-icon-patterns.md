# Navigation, toolbar affinity and icon criteria

December 11, 2026 · Option F

This is an implementation decision record, not the deferred formal design-system schema. It extends the supplied Magnetic reference and the project's existing design notes without changing Option A/B comparison builds.

## Navigation shortcuts

Section Jump to links, Today, the mobile timeline shortcut and payday-list links use native anchors, transparent backgrounds, blue 14px semibold labels, 20px line height, 18px icons, 8px icon gaps, 8px/12px padding and 44px minimum height. Hover adds a subtle surface; keyboard focus adds an outline. Section identity uses country flags or a transfer glyph, while date shortcuts use the same calendar glyph.

Calendar-grid paydays retain their day number and payday marker instead of repeating calendar glyphs in every cell. Their quiet state, hover, focus and minimum height follow the same family. The grid supplies date context. On a narrow seven-column calendar, do not force 44px cell widths and create horizontal page overflow.

All shortcut arrivals use the same focus/scroll/highlight helper. Reveal a filtered section or date before navigating. Open the relevant income group for a payday and highlight other entries on the same date. Highlighting ends after 1.8 seconds. Reduced Motion disables smooth scrolling and the highlight fade; the static highlight still identifies arrival. Preserve sticky-header scroll offsets. Modified-click retains normal link behavior. Direct payday anchors open the income panel on reload.

The Income/Expense/Remittance legend explains symbols and has no hover or navigation treatment. Links within prose and linked transaction names remain text links; they are not standalone shortcut controls.

## Table toolbar

Search, Filters and Sort form one labeled group: Find and order transactions. Density changes presentation rather than the data set, so it belongs in a separate Table display group at the trailing edge of the same table toolbar. A subtle divider separates the groups on wide screens. On smaller screens, Search takes the full width, Filters and Sort wrap together when possible, and Density follows as a separate display group. Do not group Density with the navigation links or the legend.

Sort and Density use equal 44px trigger heights, explicit line heights, centered contents, and matching label/value typography. Picker arrows are centered independently. Keep browser keyboard interaction and the existing viewport-aware popup placement.

## Icon criteria

Priority comes from the control variant (filled, outlined or quiet), not from whether an icon exists.

| Family | Icon rule | Application |
| --- | --- | --- |
| Creation shortcuts | Use the established plus where it helps recognize a repeated create action; keep the action text. | Add income and Add expense entry points. |
| Navigation shortcuts | Use a consistent destination/date identifier with a visible label. | Country/transfer shortcuts and calendar shortcuts. |
| Contextual row actions | Use distinct, recognizable glyphs; compact desktop actions may use icons with accessible names and hover/focus tooltips. Keep text on touch when meaning is ambiguous. | Adjustment sliders for Edit payment; card+arrow for Change card; card+plus and visible Use card text for shortfalls; note+plus for Add note and note+pencil for Edit note. |
| Editing and removal | Reuse the same pencil/trash meanings, shapes and target behavior. Confirm removal separately. | Row edit/remove controls. |
| Menus and disclosures | Use a chevron to communicate opening or selecting; an ellipsis groups scoped commands. A settings gear identifies configuration. | Sort, Density, month actions, budget/income settings. |
| Confirmations | Use a clear verb/object label; an icon is optional only when it adds meaning. Do not add decoration merely because a button is primary. | Save balance, Import debts, Cancel. |
| Status and warnings | Icons communicate state, not a clickable action. Pair semantic color with text. | Shortfall warning, income/expense legend. |

Use 18px glyphs for compact navigation and contextual actions, with 8px text gaps. Small chevrons/help marks may be 16px; larger structural controls such as panel toggles/close may be 20px. These are purpose-specific sizes, not arbitrary per-instance variations. Stroke weight and color should be consistent within each family. Match icon color to its label; destructive actions use the established danger color. Decorative icons are hidden from assistive technology; icon-only controls have specific accessible names. Do not rely on hover alone on touch devices.

## References and tradeoffs

- The project's supplied Cisco Magnetic notes (research reference pp. 138, 151, 164 and 183–194) distinguish navigation, action priority and contextual help. Its form/table references (pp. 229, 257, 333, 347, 358 and 370) support value-selection semantics and consistent control grouping. This record makes app-specific implementation choices; it does not claim Magnetic mandates every value above.
- [W3C link pattern](https://www.w3.org/WAI/ARIA/apg/patterns/link/) supports native anchors for local destinations and normal keyboard/link behavior.
- [Carbon button guidance](https://www.carbondesignsystem.com/building-blocks/core/components/button/guidelines) recommends action-relevant icons used sparingly and recognizable icon-only actions. Carbon uses its own icon placement/size conventions; this app retains its established leading 18px glyphs rather than mixing two systems.
- [Carbon table guidance](https://www.carbondesignsystem.com/building-blocks/core/components/data-table/guidelines) places search, filtering and display preferences in the table toolbar. Separate affinity groups preserve their distinct purposes.

## Verification

Use fictional data. Check desktop, tablet and 390px/320px layouts; matching shortcut styles and icon sizes; section and Today focus; Today dividers; multiple same-date income entries; payday deep links; highlight cleanup; reduced motion; Sort alignment; Density placement/persistence; popup bounds; and no horizontal page overflow. Verify filters, sorting, no-results recovery, Cash left and linked explanations remain correct.

## Alignment and divider audit · v1.4.1

Numeric column labels and their values share the same right text edge. A dedicated trailing help rail prevents the info button from shifting the heading text inward; sticky copies inherit identical padding. Numeric footer values follow the same edge. Status controls have enough desktop space for the badge and Clear when available.

Coverage labels and glyphs use the first text line as their optical alignment reference. Wrapped card names keep the action beside that first line; narrow warning/action pairs may stack. Edit payment now uses adjustment sliders instead of a card-like wallet shape, keeping it distinct from Use card and Change card. Add note and Edit note use plus/pencil variants respectively. The income sidebar trigger shows only its existing icon, with a specific accessible name and hover/focus tooltip.

The mobile timeline shortcut is explicitly hidden outside the mobile/coarse-pointer breakpoint; shared link styling must never override responsive visibility. Remove redundant rules beneath section headings, above each subsequent currency section and above the Jump to group. Use spacing for those boundaries; retain table framing, row rules, card edges and meaningful financial totals.
