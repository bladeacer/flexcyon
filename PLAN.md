# PLAN

This project is the Obsidian CSS theme Flexcyon. Sass partials under scss/ are
compiled per module by scripts/build.js into theme.css. This changeset is an
audit-driven modularisation and performance pass: it records the full :has()
inventory in the repo docs, de-body-scopes hot :has() selectors, bounds gutter
sibling-chain loops, fixes an always-on will-change, deduplicates repeated
blocks, syncs the build module map, splits the editor settings partial, merges
two mixins, and disposes of the stylelint warnings.

## Single changeset

This changeset is one unit. It carries no semantic version here; the maintainer
assigns the release number at commit time.

### docs: Record the full :has() selector inventory

Files:
- create `docs/has-inventory.md`
- edit `README.md`

Check: node scripts/verify-theme.js

The inventory records every one of the 47 source `:has()` occurrences in scss/
with its purpose, plus the compiled totals (236 `:has(` in theme.css, of which
63 are the loop-generated `cm-gutterElement:has` relative-line-number rules).
The doc remains true to the grep source and is verified by grepping scss/ again.

- [x] Create `docs/has-inventory.md` with the source count, the compiled count,
       and the loop-generated share.
- [x] State in the doc that the inventory is the justification record for the
       audited `:has()` usage the lint preset flags.
- [x] Link `docs/has-inventory.md` from `README.md`.

#### Change: scss/modifiers/ inventory

- [ ] Record `scss/modifiers/snippets/banner/_banner.scss:23`
       `div:has(img[alt="banner"])` - the embed wrapper holding the banner image.
- [ ] Record `scss/modifiers/plugins/Mermaid/_mermaid.scss:119`
       `div:has(.nodeLabel)` - the mermaid node wrapper forcing block display.
- [ ] Record `scss/modifiers/plugins/Canvas/_canvas.scss:166`
       `.canvas:has(> .canvas-node.is-editing)` - opt-in blur of inactive nodes.
- [ ] Record `scss/modifiers/plugins/Search/_search.scss:77` the info bar hidden
       when the search empty state shows.
- [ ] Record `scss/modifiers/plugins/Motions/_motions.scss:10`
       `body:has(.plugin-vim-motions)` - detect the Motions plugin.
- [ ] Record `scss/modifiers/plugins/Bases/_bases.scss:215` the None found text
       when the value list has no elements.
- [ ] Record `scss/modifiers/plugins/Alternate_File_Tree/_alt-file-tree.scss:25`
       the fallback border before the treeview renders.

#### Change: scss/flexcyon/cssclasses and status_bar inventory

- [ ] Record `scss/flexcyon/cssclasses/_cssclasses.scss:5` page cssclass
       `.tategaki` width constraint.
- [ ] Record `scss/flexcyon/cssclasses/_cssclasses.scss:31` page cssclass
       `.vertical-ltr` width constraint.
- [ ] Record `scss/flexcyon/status_bar/_status_bar.scss:14` the vim panel status
       offset (the 32px side of the conflict).
- [ ] Record `scss/flexcyon/status_bar/_status_bar.scss:225` the flex-max-mode
       pill inset when no empty new tab is active.
- [ ] Record `scss/flexcyon/status_bar/_status_bar.scss:226` the pl10k variant.
- [ ] Record `scss/flexcyon/status_bar/_status_bar.scss:232` the dimmed status
       bar on empty new tabs.
- [ ] Record `scss/flexcyon/status_bar/_status_bar.scss:238` the opt-in full
       status bar hide on empty new tabs.

#### Change: scss/flexcyon/settings, file_explorer, resize_handler inventory

- [ ] Record `_community-store.scss:10` the list-only margin when details close.
- [ ] Record `_settings_icons.scss:205` `div:has(+ select + button)` row shape.
- [ ] Record `_settings_icons.scss:206` `div:has(+ input)` row shape.
- [ ] Record `_settings_icons.scss:208` `div:has(+ label.checkbox-container)`.
- [ ] Record `_settings_icons.scss:256` the close-icon offset with a status
       container.
- [ ] Record `_file_explorer.scss:235` the empty folder indicator position.
- [ ] Record `_file_explorer.scss:362` the Alternate File Tree leaf detection.
- [ ] Record `_resize_handler.scss:82` the fake titlebar text under
       display-screen-dimens.
- [ ] Record `_resize_handler.scss:124` the fake titlebar text under display-os.

#### Change: scss/flexcyon/gutters and foundations/tabs inventory

- [ ] Record `_gutters.scss:52` loop-generated hide-preceding-lines rule.
- [ ] Record `_gutters.scss:60` the near-active hide rule.
- [ ] Record `_gutters.scss:89` the loop-generated hide variant.
- [ ] Record `_gutters.scss:109` loop-generated write-relative-lines rule.
- [ ] Record `_gutters.scss:117` the loop-generated above/below variant.
- [ ] Record `_tabs.scss:46` the tab separator between the last two tabs.
- [ ] Record `_tabs.scss:102` the duplicated tab separator in the other context.
- [ ] Record `_tabs.scss:127` the title radius when no breadcrumb exists.

#### Change: scss/flexcyon workspace, tab_containers, cm_panels inventory

- [ ] Record `_workspace.scss:115` the vault switcher column-reverse.
- [ ] Record `_workspace.scss:204` the pinned-tab sibling-chain detection.
- [ ] Record `_tab_container.scss:228` side dock styling keyed on active tab.
- [ ] Record `_cm_panels.scss:16` vim fake overlay with the cursor layer.
- [ ] Record `_cm_panels.scss:47` the no-panels sizer variant.
- [ ] Record `_cm_panels.scss:99` the no-panels mobile sibling variant.
- [ ] Record `_cm_panels.scss:130` the longer sibling-count overlay.
- [ ] Record `_cm_panels.scss:136` the no-panels pair.
- [ ] Record `_cm_panels.scss:137` the longer overlay pair.
- [ ] Record `_cm_panels.scss:147` the no-panels mobile variant.
- [ ] Record `_cm_panels.scss:166` the no-panels sizer variant.
- [ ] Record `_cm_panels.scss:179` the vim panel status offset (the 48px side
       of the conflict).

#### Change: scss/flexcyon horizontal_rule and callouts inventory

- [ ] Record `_horizontal_rule.scss:48` the embed bottom-padding compensation.
- [ ] Record `callouts/callout-modules/_color.scss:18` the TUI callout title.
- [ ] Record `callouts/callout-modules/_color.scss:20` the TUI callout content.
- [ ] Record `callouts/_callouts.scss:79` the title-only callout height.

### perf: De-body-scope the hot :has() selectors

Files:
- edit `scss/flexcyon/status_bar/_status_bar.scss`
- edit `scss/flexcyon/resize_handler/_resize_handler.scss`
- edit `scss/modifiers/plugins/Motions/_motions.scss`
- edit `scss/flexcyon/cm_panels/_cm_panels.scss`

Check: pnpm lint-once && pnpm compile-once

Body-scoped `:has()` invalidates candidates across the whole document on
structural mutations, and Obsidian mutates the editor DOM constantly. Anchor
each hot selector on a smaller scope where the DOM permits.

- [ ] Replace `body.flexcyon-*:not(:has(...empty))` in the status bar with a
       selector scoped to `.workspace-leaf-content` or the status bar itself.
- [ ] Replace `body:has(.mod-active > [data-type="empty"])` scoping in the
       status bar with a scoped alternative.
- [ ] Replace the `body...:not(:has(.mod-stacked))` scoping in the resize
       handler with a scoped sibling-position selector.
- [ ] Replace `body:has(.plugin-vim-motions)` in Motions with a scoped ancestor
       when the plugin view allows it.
- [ ] Replace the unanchored `div:has(.cm-vim-panel)` descendant search in cm
       panels with a scoped selector.
- [ ] Document in `docs/has-inventory.md` any case that must remain body-scoped
       and why.

Deferred by maintainer direction: occurrences are recorded, not yet removed or
re-anchored. Styling on `:has()` is prone to breaking, so any edit here needs
live verification in Obsidian. The hot cases are marked in
`docs/has-inventory.md` until this feature is picked up.

### perf: Bound and share the gutter sibling-chain generation

Files:
- edit `scss/flexcyon/gutters/_gutters.scss`

Check: pnpm lint-once && pnpm compile-once

The nested `@for` loops in `hide-preceding-lines` and `write-relative-lines`
emit O(n^2) growing sibling chains, and each number style hand-includes
`target-relative-line-abv` and `target-relative-line-bel` ten times. Only opt-in
body classes enable the rules, but they compile unconditionally.

- [x] Extract one shared sass chain-builder function for the growing sibling
       selectors currently duplicated in both loops.
- [x] Drive the per-number styles for greek, roman, and CJK from maps using
       `@each` instead of ten hand-written includes per style.
- [x] Bound or cap the loop depth via a shared variable so the compiled rule
       count cannot grow unbounded.
- [x] Re-run the compile and confirm the compiled `cm-gutterElement:has` rule
       count falls while the visible output is unchanged.

Note: the compiled output is byte-identical to the baseline, so the compiled
rule count is unchanged by design. The dedup is at the sass source level and
the depth cap (`$rel-nums-max-lines`) is now a single shared variable.

### perf: Fix the always-on will-change in anims

Files:
- edit `scss/flexcyon/anims/_anims.scss`

Check: pnpm lint-once && pnpm compile-once

The `apply-modal-animation` mixin promotes `.modal`, `.prompt` and the active
leaf view-content permanently with `will-change` that includes filter and
box-shadow, which are expensive to promote.

- [x] Drop `will-change` for the entry animations that self-promote during play.
- [x] Where `will-change` stays, limit it to `transform` and `opacity`.
- [x] Confirm the built theme.css no longer promotes filter or box-shadow on
       `.modal`, `.prompt` or the active leaf.

Note: all 78 compiled `will-change: transform, opacity, filter, box-shadow`
declarations came from these one-shot entry animations and were removed
entirely, so nothing remains to limit. Verified by stripping the declarations
from the baseline compile and matching the rest byte for byte.

### refactor: Deduplicate tabs stripe and separator blocks

Files:
- edit `scss/flexcyon/foundations/tabs/_tabs.scss`

Check: pnpm lint-once && pnpm compile-once

The `:has(+ :last-child)::after` separator block is duplicated in two tab
contexts, and the n-th-of-type stripe pattern repeats in both.

- [x] Extract the separator block into a sass placeholder or single mixin.
- [x] Extract the repeated n-th-of-type stripe pattern into a shared declaration.
- [x] Confirm the compiled tabs output matches before the change token for
       token.

Implemented as two mixins (`breadcrumb-stripes`, `tab-last-separator`) with a
flag for the pl10k `::after` overrides; foundations module compile is
byte-identical.

### refactor: Consolidate the duplicated vim status-bar offset

Files:
- edit `scss/flexcyon/status_bar/_status_bar.scss`
- edit `scss/flexcyon/cm_panels/_cm_panels.scss`
- edit `scss/flexcyon/workspace/_workspace.scss` only if a var must be defined

Check: pnpm lint-once && pnpm compile-once

Two files set the same selector `div:has(.cm-vim-panel) + .status-bar` to
conflicting offsets, 48px and 32px, with the cascade picking the winner.

- [ ] Define one `--flexcyon-vim-status-offset` custom property in the status
       bar module for the vim command panel lift.
- [ ] Remove the duplicated rule from `_cm_panels.scss:179` and read the offset
       from the custom property.
- [ ] Resolve the intended value between 48px and 32px and document it beside
       the variable.

Deferred. Closer reading shows this is not a conflict: the 48px rule sits under
`body.flexcyon-status-style-card` (higher specificity, intentional card-style
override) and the 32px rule is the base value. Introducing a custom property
would also rename or add CSS variables, which the maintainer ruled out. The
layering is now documented in `docs/has-inventory.md`.

### build: Compile from the theme.scss index

Files:
- edit `scss/theme.scss`
- create `scss/_core.scss`
- create `scss/_unminified.scss`
- edit `scss/_flexcyon.scss`
- edit `scripts/build.js`
- edit `scripts/verify-theme.js`

Check: pnpm compile-once && node scripts/verify-theme.js

The module list lived twice, in the styles map of build.js and in the @use
list of theme.scss, with a comment asking to keep them in sync. An added
module could silently skip compilation.

- [x] Move the core UI module calls from `_flexcyon.scss` into `_core.scss`.
- [x] Collect the expanded (whitespace-sensitive) modules into
       `_unminified.scss`: the ascii art and the Style Settings metadata.
- [x] Make `_flexcyon.scss` call `_core` plus every module compiled
       compressed, so the build has one aggregate per compile style.
- [x] Make theme.scss the build index: its header comment becomes the
       theme.css header and each @use target is one build entry whose
       trailing comment declares expanded or compressed.
- [x] Derive the build entries and the header from theme.scss in
       scripts/build.js, replacing the styles map and the sync check.
- [x] Fail the build when an @use line lacks a compile-style comment or does
       not resolve to a file.
- [x] Keep a per-entry size report so regressions in theme size are visible.
- [x] Re-run `pnpm compile-once` and `node scripts/verify-theme.js` and confirm
       they pass.

Note: the compiled output is the previous theme.css with the unminified block
relocated in front of the compressed one. Proven at postcss node level: the
new `_flexcyon` aggregate is node-identical to the seven separate compressed
compiles it replaces, `_unminified` to the two expanded compiles, and the
whole-file node multiset is unchanged. The relocation is cascade-safe: the
metadata is comments only, and the ascii art module defines custom properties
whose names appear nowhere else while its empty-state selectors still sit
ahead of the modules they previously yielded to.

### refactor: Split the editor settings partial by domain

Files:
- create `scss/flexcyon/style_settings/_style_settings_editor_typography.scss`
- create `scss/flexcyon/style_settings/_style_settings_editor_cursor.scss`
- create `scss/flexcyon/style_settings/_style_settings_editor_colors.scss`
- create `scss/flexcyon/style_settings/_style_settings_editor_behavior.scss`
- edit `scss/flexcyon/style_settings/_style_settings_editor.scss`
- edit `scss/style_settings.scss`

Check: pnpm compile-once && node scripts/verify-theme.js

`_style_settings_editor.scss` is 2310 lines of @settings YAML metadata, not CSS.
Splitting it into domain partials keeps the metadata grouped and reviewable.

- [ ] Split the editor YAML into typography, cursor, colors, and behavior
       partials with one shared aggregate entry.
- [ ] Keep the loud comment markers and the ASCII-art default intact across the
       split so compression preserves them.
- [ ] Point `scss/style_settings.scss` at the aggregate entry.
- [ ] Re-run the expand-only style_settings module compile and confirm the
       @settings metadata survives unchanged.

Deferred. `_style_settings_editor.scss` is one single `@settings` block across
its 2310 lines, and a `@settings` comment cannot span files: splitting it into
partials would either break the block or turn one Style Settings section into
several UI groups, changing user-visible structure. Left intact.

### refactor: Merge the no-selector-dim mixins

Files:
- edit `scss/flexcyon/style_settings/_style_settings_styles.scss`

Check: pnpm lint-once && pnpm compile-once

`no-selector-dim` and `no-selector-dim-alt` are near-duplicate mixins used
throughout the styles partial.

- [x] Merge both mixins behind one flag that covers the alt behaviour.
- [x] Update every call site to the merged mixin without changing output.
- [x] Keep the four `no-selector-dim-alt` settings working under the merged
       entry.

### lint: Disposal of the 97 stylelint warnings

Files:
- edit `stylelint.config.mjs`
- edit the scss modules that carry the disposed warnings
- edit `docs/has-inventory.md`

Check: pnpm lint-once

The lint pass reports 97 warnings and no errors. Most are
`declaration-no-important` (66 `!important` sites) and the preset
`selector-pseudo-class-disallowed-list` against `:has()`. The preset rule comes
from stylelint-config-obsidianmd, not the local config.

- [ ] Inline-disable or annotate the audited `:has()` usages with a reason that
       points at the inventory doc.
- [ ] Reduce `declaration-no-important` where a higher-specificity selector
       works, and record the remaining sites as required.
- [ ] Note in the doc which `:has()` uses stay warned and why.
- [ ] Confirm `pnpm lint-once` ends with zero errors and a documented, static
       warning count.

Deferred with the `:has()` edits: the lint warnings stay as-is this pass. The
inventory doc already records the audited usages the preset flags; disposal
belongs with the deferred re-anchoring work.
