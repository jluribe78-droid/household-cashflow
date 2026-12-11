# Whole-app control audit · Option F

December 11, 2026 · v1.6.0

## Scope and decisions

Audit the production application rather than revising the archived comparison options. Reuse the supplied Magnetic notes and the agreed [navigation/icon rules](navigation-and-icon-patterns.md). This is an implementation contract for the current UI, not the deferred Figma library or final AI semantic schema.

Covered surfaces: Overview and Needs review, Explain cash left, Entries in USD/COP/Remittances, income cards/calendar/schedules, Category budgets, Income scenarios, Credit & debt, month navigation/menu, Budget settings, and the shared income/expense/payment/note/filter/remittance/account/settings dialog patterns. Inspect hidden and responsive controls too: a shared visual treatment must not expose a mobile-only or hidden control.

## Action and type scale

| Category | Label typography | Geometry and treatment |
| --- | --- | --- |
| Main action / modal commit | 16px / 24px, weight 600 | 44px minimum height; 9px × 16px padding; primary fill for the task's main outcome. |
| Regular alternative / modal Cancel | 16px / 24px, weight 600 | Same regular geometry; blue outline for an alternative, transparent quiet treatment for Cancel. |
| Contextual / toolbar action | 14px / 20px, weight 600 | 36px desktop, 44px touch; 7px × 8px desktop padding and 11px vertical touch padding. Person income shortcuts are labeled quiet actions; source schedules use contextual calendar icons. |
| Menu item | 16px / 24px, weight 600 | 44px minimum height, 9px × 12px padding; quiet full-width row. Supporting description: 14px / 20px, weight 400, 4px gap. |
| Navigation shortcut | 14px / 20px, weight 600 | Native link, transparent surface, 44px target, 8px × 12px padding, destination/date icon where it aids recognition. |
| Compact icon action | 18px glyph | 36px desktop / 44px touch target. Specific accessible name and hover/focus tooltip. Ambiguous touch actions retain text. |
| Structural icon | 20px glyph | 44px target for panel toggles, close and desktop date-field triggers. Compact arrows and help marks use 16px glyphs. |
| Form picker/input | 16px / 24px, weight 400 | Neutral field border; 44px minimum picker height. Toolbar/menu pickers use the same 16px / 24px input scale. Native fallbacks retain browser keyboard/touch behavior. |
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

## Typography, toolbar and motion refinement — December 11, 2026

- Body, controls and financial figures use self-hosted Inter (400/500/600/700); headings use the supplied Sharp Sans Bold web font. Keep font licensing/provenance with `v2-f/fonts/`.
- Search, Filters, Sort and Density share a 44px interaction height. Sort and Density retain explicit labels and dropdown chevrons; the redundant Sort glyph and the isolated Density divider are removed. Search and filtering/sorting stay grouped; density remains a display preference beside them. They wrap when necessary rather than compressing labels or touch targets.
- The timeline no longer has an outer card outline or vertical cell rules. Very subtle blue surfaces and alternate rows provide grouping. Mobile entry cards retain their existing subtle borders. Sticky toolbars remain opaque while rows pass beneath them.
- Income panel entrance and exit use a short horizontal slide. The pinned desktop column changes width over 200ms. Native disclosure content opens/closes over 180ms where `interpolate-size` is supported; other browsers retain native disclosure behavior. Reduced Motion disables these transitions.
- Validation: Chromium at 1536, 768, 390 and 320 CSS pixels; matching toolbar heights and wide-screen alignment, loaded font families, no page overflow, mobile card boundaries, hover-preview dismissal, pinned close, accordion entrance/exit and Reduced Motion. Rechecked search/filter/sort/empty states, calculation links and date-picker keyboard behavior. All 16 automated tests pass. Viewport emulation is not a physical-device Safari test.

Reference: [Carbon data-table toolbar guidance](https://v10.carbondesignsystem.com/components/data-table/usage/) supports grouping search, filtering and display utilities; [W3C C39](https://www.w3.org/WAI/WCAG22/Techniques/css/C39) describes honoring reduced-motion preferences. The precise spacing, palette and font pairing are app-specific design decisions informed by the supplied Magnetic references.

## View sidebar and section navigation — December 11, 2026

- Replaced the horizontal view tabs with labeled left navigation for the same five views. The header trigger and panel pin/collapse control use the supplied Chrome-style directional list glyphs. Income-panel toggles use rounded split-panel glyphs inspired by the supplied ChatGPT references, with the division on the right to describe the right-hand inspector.
- Hovering the left trigger previews the full navigation as an overlay. Clicking pins it; wide layouts make room for the column. Below 1100px it remains an overlay and selecting a destination closes it. No empty rail remains when closed. Buttons have accessible labels, 44px targets and the existing tooltip/focus treatment. Escape dismisses navigation, excluding open modal dialogs. Motion honors Reduced Motion.
- All three section introductions use the same quiet blue surface. Fixed section jumps to scroll to the normal-flow section wrapper, not the current rectangle of its sticky heading; focus and arrival highlighting remain on the heading.
- Checked 1536/768/390/320px layouts, view switching, overlay bounds, overflow, hover preview dismissal, pinning, Escape, section background parity and return from Remittances to USD. All 16 automated tests remain passing. Changes remain in the local Option F preview.

## Canvas, navigation support and spacing refinement

- The page gradient and opaque sticky surfaces share viewport-aligned gradient layers, avoiding a flat-color switch when scrolling. Jump to uses a restrained tint without a visible outline. Column headers use slate blue with 9.19:1 text contrast and 5.76:1 help-icon contrast against their surface.
- Zebra rows alternate across visible entries after search/sort; Today dividers and hidden entries do not consume a stripe. Every cell, including the pinned Item cell, uses the same row surface. Mobile entries retain their individual card treatment. Country indicators are self-hosted flat SVG flags with contextual spacing.
- Added one fixed lower-right Back to top control, following [NN/g guidance](https://www.nngroup.com/articles/back-to-top/). It appears after scrolling, uses the shared tooltip/focus pattern and a 44px target, hides behind modal tasks, and returns focus to the navigation trigger at the page top. Reduced Motion uses immediate scrolling. With the income column pinned on wide screens, it sits beside the timeline rather than over the income panel.
- Explicit spacing roles now use 8px for details, 12px for controls, 16px for groups, 24px for sections and 32px for major sections. Mobile uses 16px section spacing and 24px major spacing. Timeline and dialog insets are 24px desktop / 16px mobile. Removed compounded toolbar-bottom and first-section-top spacing. The navigation row, section heading and table now share the same left edge, with a measured 24px gap after the complete navigation row on desktop and 16px on mobile; heading-to-table spacing is 16px.
- Checked measured gaps, left edges, dialog bounds, overflow, back-to-top visibility/focus/modal behavior and date-picker keyboard behavior at 1536/768/390/320px. These are Chromium viewport checks, not physical-device accessibility certification.

## Shared budget-period scope and navigation grouping

- Added a compact sticky Budget period bar above every view. The selector is supporting context rather than a page heading. The future-month action, opening balances and reference rate remain outside the sticky area so they scroll away.
- Sidebar separates Monthly planning (Overview, Entries, Category budgets, Income scenarios) from Accounts (Credit & debt). Account balances retain their own as-of dates; no calculations or storage schema changed.
- Measured period-bar height drives timeline/header offsets. The desktop/tablet bar is 62px; narrow mobile uses 82px with a small label above its controls. Verified 1536/768/390/320px, all five destinations, bounded layout and clearance between the period bar and sticky section headings. All 16 automated tests pass.
- Legend research recommendation, not yet implemented: replace the prominent always-visible movement legend with accessible contextual definitions through the existing Type help. Alternatively use a small labeled Entry types disclosure. Avoid hover-only help, unidentified icon-only help and making a non-interactive legend resemble filter controls. Sources: [Carbon tooltip guidance](https://www.carbondesignsystem.com/building-blocks/core/components/tooltip/guidelines), [NN/g contextual help](https://www.nngroup.com/articles/onboarding-tutorials/).

## Entry-type help replaces the permanent legend

Removed the large repeated movement legend. Type help now previews the same three semantic icons used in ledger rows with definitions for Income, Expense and Remittance (including the principal/fee distinction). The shared help opens on focus, hover or click/tap and supports Escape dismissal. A compact Entry types help trigger remains on mobile because the Type column is hidden in card layouts. Verified preview count, text, focus/tap, Escape and popup bounds at 1536/768/390/320px.

Plan future month remains a secondary planning action in the non-sticky month-context row. Opening balances and the reference rate stay there as supporting information for the selected period, outside the compact sticky selector.

## Sticky context consolidation and inspector fixes

Supersedes the earlier non-sticky month-context decision: at the user's request, the future-month planning action and opening balances/reference rate now live inside the sticky Budget period bar. The left navigation trigger is aligned with that bar and remains available while scrolling. Desktop fits the context on one row; tablet/mobile wrap it within the same bar, intentionally taking more sticky space in exchange for persistent context.

Resolved conflicting sticky offsets by explicitly positioning the toolbar after the measured period bar, section headings after the toolbar, and cloned column headings after the section heading. Removed intermediate gaps that exposed underlying rows. The desktop income inspector also clears the period bar and has a bounded scrolling height. Its 21rem width allows Add income and Settings to align; expanded settings retain an in-flow layout. Calendar weekdays, ordinary days and payday link/outline centers share fixed seven-column geometry.

Interface headings and titles use sentence case, retaining proper names, month names and acronyms; personal/account names are never forcibly recased. Verified sidebar/period containment, sticky layer edges, viewport overflow, desktop action alignment, settings expansion and calendar centers at 1536/768/390/320px. All 16 automated tests pass. Local Option F only.

## Persistent in-place toggles and full-width context band

Supersedes prior hover-preview/pin behavior: the user requested both sidebars operate in place. Removed hover overlays and internal duplicate close/pin controls. Navigation uses its one persistent period-band toggle; Household income uses its one persistent timeline-header toggle. Wide layouts give each open sidebar a grid column; narrow layouts reflow the panel above the content instead of presenting an overlay or modal. Controls retain expanded state labels and Reduced Motion behavior. Menu groups remain available across view changes.

Budget period is now a full-width square-edged application band directly beneath the app header, outside the page's main container, with 16px vertical padding and an 80px desktop minimum height. Future-month planning and opening balances stay in the same sticky band. Verified no hover preview, no duplicate controls/dialogs, content push/reflow, repeated toggle operation, and page overflow at 1536/768/390/320px; all 16 automated tests pass. Local Option F only.

## Sidebar palette and persistent inspector label

Supersedes navy navigation: the left column now uses slate blue #c4d5ed, close to the Budget period band's #c9d9ef. Removed filled hover/selected menu tiles; current-page text weight/color and a small marker identify the active destination, with keyboard focus retained. The continuous column background remains. Household income retains its white inspector surface. Its heading and sole toggle now share one persistent header group in both states; the panel does not duplicate either. Verified palette, transparent menu fills, white inspector, header/toggle visibility and repeated in-place behavior at desktop/mobile sizes; all 16 automated tests pass.

## White shell, independent income header and illustrated help

Renamed the shared band to Your budget and removed the duplicated title inside navigation. The band and navigation column now use white surfaces. Household income's heading/toggle are separate grid siblings of the timeline, at the top of the right-hand column in both states. The body expands beneath that header; when collapsed the timeline spans the available body width. Narrow layouts stack these elements in flow.

Removed decorative outer and nested card treatments from income groups/entries and Overview sections, keeping semantic warnings and actual controls intact. Jump to is now a labeled plain row of in-page links with arrival feedback. This uses whitespace/typography for grouping, based on NN/g common-region guidance, and retains link labels matching destinations and sticky offsets per its in-page-link guidance.

Extended all entry-help definitions with a titled icon preview and illustrative examples; Status and Actions include state/action previews. Type retains the three exact movement glyphs. Action tooltips preview their control glyph with an explanatory sentence where it adds useful context. Tooltips contain no interactive elements and retain keyboard focus, Escape dismissal and hover behavior. Definitions preserve the existing dynamic source text and use fictional examples rather than private financial amounts. Checked independent header placement, single-control behavior, no overflow and illustrated definitions at 1536/768/390/320px. All 16 automated tests pass.

## Overview structure and state-dependent income control

Overview now has an explicit page heading and section order: Cash by currency, Needs review, monthly activity paired with the pay calendar on wide screens, then detailed cash timelines. The grid uses aligned section edges and 32px desktop / 24px mobile separation, without decorative rounded cards. Balances distinguish the primary cleared amount from the secondary projected closing amount. Needs review has three aligned columns on wide screens; mobile uses one column. Bills use one name/date and a right-aligned amount per row. Removed a duplicated disclosure chevron from Explain cash left.

Income correction: the collapsed state displays only its icon beside Plan remittance. Expanding moves that same DOM button into the panel heading, with matching desktop top/right coordinates; collapsing returns the same button to its action slot. No duplicate control is created. The expanded inspector uses #e1eaf7 to distinguish it from the workspace. Its heading and simplified content exist only inside the expanded panel. Verified single-node transfer, contrast surface, repeated open/close, page bounds and desktop alignment at 1536/768/390/320px. Overview checks covered its grid, flat surfaces, calculation disclosure and linked entries. All 16 automated tests pass.

Main navigation hover/current surfaces now reuse the picker soft-surface/action-text/focus tokens, replacing its separate dot styling.

## Income section boundaries, shared alignment and motion follow-through

Added flat near-white calendar and person-group surfaces within the blue income inspector; individual entries retain white backgrounds without decorative rounded outlines. The header/actions, calendar, person, source and entries now have distinguishable containment. Generic paycheck schedule action labels use sentence case; user-saved names and proper nouns are preserved.

Logo, navigation trigger and menu glyphs share a measured left-column center axis across desktop/mobile. Your budget uses the same 16px desktop / 14px mobile text scale as the selected month. On wide screens with navigation expanded, the month selector shares the timeline heading's left edge; when navigation is collapsed the compact context grouping remains together. The blue inspector's upper backing fills the page gutter up to the context band and its sticky position is flush with that band's lower edge.

Panel motion uses the shared 200ms easing, animating height on narrow layouts and opacity/grid layout on wide screens. The existing toggle moves between slots with a temporary layout spacer and a FLIP transform; no duplicate glyph or panel overlay is created. While the single control travels, its fixed coordinates avoid clipping inside the animating panel. Cleanup restores its original layout styles. Rapid reversal preserves the intermediate body geometry. Reduced Motion bypasses movement. Checked intermediate animation, one-icon identity, reversals, cleanup, section backgrounds, icon-axis alignment, type scale and overflow at 1536/768/390/320px. All 16 automated tests pass.

## Title Case and edge-to-edge navigation states

User clarified that interface titles should use Title Case, superseding Sentence case. Added display-only title casing for headings, column headings and context titles. Proper nouns/acronyms and saved personal/account/source names are preserved; button actions remain sentence case. Jump To remains a plain row of destination links with arrival feedback, without a bubble.

Main navigation hover/current states now use square, edge-to-edge bands extending to the viewport's left edge. Glyphs keep the same axis as the menu toggle and logo; keyboard focus is inset so its ring stays visible. Checked Title Case rendering, state geometry, preserved icon alignment, view switching and overflow at 1536/768/390/320px. Refresh query tokens prevent the local preview from reusing older control/style modules.

## Income entry padding and navigation caption alignment

Income person wrappers now use 8px gutters and entries use 8px horizontal / 12px vertical padding, replacing the previous 16px wrapper / 0px entry gutters. Usable text width is unchanged. Entries have white surfaces and a subtle inset edge against a slightly darker person surface, with 12px inter-entry gaps instead of 16px. This makes boundaries visible while reducing vertical footprint. Navigation group captions align with item glyph left edges; Your Budget has one bottom structural divider. Measured text width, padding, caption alignment and no overflow at 1536/390/320px; icon-transfer and edge-to-edge navigation checks also pass.

## Compact person and schedule actions; plain column headings

Person headers now pair the disclosure/name with a compact Add income action. The action sits outside the native summary, avoiding nested interactive controls, and preserves the specific accessible name and owner preselection. Modern anchor positioning places it directly beside the name; the fallback retains it on the same header row. It stays available when the person's details collapse.

Replaced schedule text buttons with the shared calendar icon action and explanatory tooltip. Single-source schedules place the icon beside source/status; multiple schedules keep their own icons beside each schedule's label. Tooltips and accessible names retain the person/source context. The schedule form and recurrence behavior are unchanged.

Removed the filled table column band. Column headings use a 2px slate-blue baseline; sticky clones have an opaque canvas-matched backing. Verified name/action alignment, unchanged owner preselection, calendar glyph and tooltip/editor behavior, plain header background and 2px rule at 1536/768/390/320px. Core automated tests remain passing.

## Inspector section hierarchy and continuous edge

Removed the per-entry inset/accent borders, retaining white row surfaces and internal padding. The inspector's single left edge extends through its top gutter and the full workspace column. Calendar content now uses the same symmetric inspector inset, without double padding. Settings is an in-flow menu bounded by the content width, so it pushes the calendar instead of overlaying it.

Person disclosures now span the whole section header with their chevron at the far edge; Add income remains an independent sibling action anchored after the name. Source labels nest under the person using smaller/lighter type and indentation, with horizontal rules and the inline status pipe removed. Verified section-toggle behavior, retained person action, chevron edge, source nesting, calendar insets, menu bounds/no overlap and no page overflow at 1536/768/390/320px. All 16 core tests remain passing.

## Stable actions, scoped shortcuts and pinned Item painting

Added subtle list-row hover/focus treatment inside the income inspector (no whole-card click behavior), and removed its outer sidebar border. The top Add income action remains the general entry point; person shortcuts now read Add for [Name] and retain an explicit accessible label/person preselection. Settings uses a stable two-column action header and an aligned in-flow menu measured to the toolbar width, so the primary action no longer stretches or shifts when expanded.

Pinned Item-header backgrounds now paint in shared viewport coordinates instead of using a fixed background inside a horizontally translated header track. Both window scroll and local table scroll refresh the paint origin. Verified pinned geometry/origin through horizontal scroll positions, plus stable action size/position, aligned menu rows, scope wording, sidebar border removal and overflow at 1536/768/390/320px. All 16 automated tests pass.

## Settings disclosure clipping correction

The shared disclosure animation clipped the full-width Settings content to its narrower trigger column. Settings now allows visible overflow through its native details-content wrapper while retaining normal closed-state hiding. Verified actual hit testing at the menu's left edge, aligned item text, stable primary action size/position and no page overflow at 1536/768/390/320px; visually inspected the 320px layout. This corrects the prior geometry-only validation, which did not detect painted clipping.

Income flow recommendation (not implemented): retain one prominent general Add income action, replace repeated outlined person actions with quiet contextual shortcuts, and keep recurrence editing with the income source. Distinguish recording an occurrence from modifying future recurrence; defer people/source configuration through Settings. Research references: https://www.nngroup.com/articles/progressive-disclosure/ and https://support.ynab.com/en_us/editing-and-deleting-scheduled-transactions-a-guide-Skru9yNJo .

## Simplified income flow applied in Option F

Applied the approved recommendation: the panel retains one filled Add income action; each person has a quiet plus icon beside their name, with an explicit person-specific accessible name and shared explanatory tooltip. The shortcut stays independent of the section disclosure and preselects the owner even when that section is collapsed. Desktop targets are 36px and touch/mobile targets 44px, centered on the name with an 8px gap.

Source headings pair with secondary frequency text and the calendar action. Frequency and action stay together when wrapping, and the small dot separator appears only when the source and metadata share a line. The next projected payday uses a 4px related-copy gap. Source sections use 24px separation and entries retain 16px inner padding with no external card margins.

Entries lead with name, date, amount and status/Clear. Supporting owner and occurrence information, plus edit/remove actions, sit behind a labeled Details disclosure. Amount/date editing and clearing retain their existing behavior. This reduces repeated labels and competing actions at the cost of one additional disclosure step for less frequent edits; financial calculations, storage and backup formats are unchanged.

Verified owner preselection, keyboard-focus tooltip content, independent person disclosure, entry details, source editor, Settings menu paint/hit testing, multiple sources and no horizontal overflow at 1536/768/390/320px using fictional data. Visually inspected desktop and mobile. Verified person and entry disclosure animation plus Reduce Motion at 1536/390/320px, and rapid reversal of the sidebar transition. All 16 core tests pass. Changes remain local to Option F.

## Direct income actions and visible entry boundaries

Supersedes the preceding shortcut/Details arrangement following user review. The person header now contains only the name and its section disclosure. Add income for [name] uses the established labeled quiet-button pattern in the section footer, with owner preselection and explanatory tooltip. It is not an icon-only control beside the disclosure. The panel's general primary action remains available when a person's section is collapsed.

Removed per-entry Details disclosures. Edit/remove, owner and occurrence metadata remain visible alongside the compact date/amount/status presentation. Continuous entry rows use alternating pale blue/white surfaces and shared 1px horizontal boundaries, with 16px internal padding and no side margins or extra accent border. This makes repeated occurrences distinguishable without hiding information behind another click.

Verified labeled quiet styling, footer separation, owner preselection, two same-source entries with distinct surfaces, direct edit access, visible metadata/actions, section collapse/reopen and no page overflow at 1536/768/390/320px using fictional data. Visually inspected the mobile pair. Person collapse/expand and Reduced Motion checks pass at 1536/390/320px. All 16 core tests pass; this remains a local Option F change.

Latest surface refinement: income entries stay white with no row hover/focus-within fill or shadow. Removed alternating fills; retained top/bottom boundaries with a single shared line between adjacent entries and 16px inner padding. Individual control hover/focus feedback and temporary payday arrival highlighting remain separate. Checked white surfaces, row hover, borders, visible actions and responsive layout at 1536/768/390/320px.

## Person section alignment and top contextual action

Person disclosure headers now have a square, pale blue-gray band (#eaf0f8) to identify separate people. Source headings, next-payday copy, entry titles and dates share the name's 16px content inset. Source content uses a 12px gap after the person action, with 4px between related source/supporting copy. Within the sidebar, amounts/status and metadata values now align to the start rather than opposite edges. Income entries retain white backgrounds and their shared top/bottom borders.

Per latest instruction, the standard labeled quiet Add income for [name] action sits directly below the person's name, before their sources. It remains separate from the disclosure control, with owner preselection and the existing tooltip. The calendar was not moved. Checked header fill, shared left edges, source gap, action DOM order, owner preselection, direct editing, collapse/reopen and no overflow at 1536/768/390/320px; visually inspected mobile with two fictional entries.

Adjacent person sections now have no external gap, including when collapsed; header internal padding remains 12px. Payday links below the unchanged calendar use zero extra list-row padding/gap and preserve 44px tap targets. Today's date has a pale blue highlight/outline matching the calendar, aria-current=date, and an explicit today label on its link. Checked current/noncurrent dates, compact spacing, target size, overflow and working entry arrival at 1536/768/390/320px with fictional entries.

Source summary rhythm refinement: group source heading, cadence and next-payday copy in one intro with 8px top / 16px bottom and side padding. The person action has 8px outer padding; related next-payday text has an 8px gap. Removed the redundant source/list top margins so padding controls the spacing rather than accumulating gaps. Verified intro padding, shared left edges, person action, white entries, direct editing and responsive bounds at 1536/768/390/320px. Calendar placement and flush person boundaries remain unchanged.

## Plain Entries table and redundant owner removal

Removed Received by from sidebar income entries because their person header supplies that context. The owner selector remains in add/edit forms. The remaining occurrence metadata follows the status with an 8px gap and no empty definition-list row.

The Household Income toggle has no resting border or inset outline in collapsed, expanded or hover states; keyboard focus retains the shared visible focus indicator. Entries tables now use white rows, including pinned Item cells, with 1px light bottom borders instead of alternating fills. Mobile entries use the same white/bottom-rule treatment without a rounded outer card frame or inter-card margin. Navigation arrival and Today cues remain distinct.

Checked owner metadata removal, spacing, toggle styles, all table row surfaces, desktop cell bottom rules, add/edit owner selectors and overflow at 1536/768/390/320px with fictional sample data. Syntax and whitespace checks pass. Financial logic and backup schema are unchanged.

Latest table surface refinement: removed white row/footer backgrounds so the page canvas shows through. The pinned Item column paints the matching viewport canvas to avoid horizontally scrolled text bleeding through; light bottom borders remain. Income sidebar entries remain white. Verified transparent main row/nonpinned cell surfaces, retained desktop bottom borders and responsive bounds at 1536/768/390/320px.

Income card readability refinement: removed the Occurrence field and its supporting wrapper. Repeat information is now secondary text immediately below the date, with no label or empty metadata block. Cards read name/edit-remove, then aligned date/amount columns, then status/Clear. Fact columns use equal available widths and stack when the card cannot fit two 128px columns plus a 16px gap. Related text uses a 4px gap; card rows use 12px gaps, preserving the 16px content inset and white bordered surfaces. Verified consistent amount-column starts across two fictional entries, baseline alignment where two columns fit, stacked bounds on narrow screens, visible controls, owner preselection and no page overflow at 1536/768/390/320px; visually inspected the 390px layout. Syntax and whitespace checks pass.

Latest alignment correction: income amounts align to the right content edge (16px inside the card) across entries; dates and supporting text stay left-aligned. Verified matching right edges at 1536/768/390/320px, including stacked facts. The page gradient also now fades to near-white sooner (32% mid-stop / 60% near-white endpoint), with the top-left radial tint ending at 38%.

Household Income has a left structural border (not right). On desktop, a matching workspace edge extends through the full measured gutter to the bottom of the Your Budget bar. Removed the former 20px measurement cap, which left a break when page context created a larger gutter. Verified the line meets the bar and tracks the sidebar's exact left edge at 1536/1100px before and after scrolling.

Jump To proximity: reduced the first table section's top gap from 24px to 8px, preserving the shared left edge with the country heading and existing spacing between subsequent currency sections. No additional bubble or frame. Verified 8px actual toolbar/heading-group separation, aligned edges, responsive bounds and working USD arrival at 1536/768/390/320px.

## Release motion/performance audit

Removed overlapping CSS/JavaScript opacity transitions on the sidebars. Navigation now animates its in-flow height on compact layouts, rather than inserting/removing the full section abruptly. The income trigger captures its starting geometry before reflow and follows the live destination slot during movement; it no longer restores itself at a stale endpoint. Sidebar tooltips are dismissed/suppressed during movement, while rapid clicks remain enabled. Both triggers share quiet hover feedback and retain visible keyboard focus.

Sticky header copies now survive resizing rather than being recreated on every animation frame. Geometry reads are batched before style writes, with unchanged geometry variables left alone. Rapid open/close/reopen checks at 1536/981/980/390/320px observed zero sticky-header child-list rebuilds, no duplicate triggers, no moving tooltip and clean animation completion. Reduced Motion remains immediate.

All form dropdowns now use the shared regular 16px/24px field scale; toolbar action labels remain compact 14px/20px. Removed the mobile-only 14px override on the regular Plan next month action. Whole-app control-category and modal-bounds checks pass at 1536/768/390/320px. v1.6.0 assets are cache-versioned consistently; candidate preparation does not publish the app.
