# Cowlsly.cc Messenger: next steps

Updated 2026-12-07 (AWST). Canonical default branch: `root`. This is the runnable queue, not a release certification.

## Baseline and dependencies
README describes functional local demo. Open PRs #4–#7 observed. Existing ROADMAP says main, but GitHub default is root; use root. CI on root was failing due to secret-scan shell quoting; fixed in commit 001e586.

## Inspection evidence (2026-11-25 / 2026-11-26 / 2026-11-27 / 2026-11-28 / 2026-12-02 / 2026-12-04 / 2026-12-05 / 2026-12-06 / 2026-12-07)
- Branch `feat/reusable-ui-components` exists at SHA `d4cf8254f8bf4ff4702e5eb4b9cb4b30056b8751`.
- `ui.js` helpers integrated into root on 2026-11-27: commits c811370 and d433691. `app.js` now imports showToast, preventDuplicate, openDialog, closeDialog. preventDuplicate wired on composer submit.
- styles.css interaction states partially advanced: stronger focus-visible and .loading class added 2026-11-28 (commits 40712ec, 98296ce). 2026-12-07: pressed (:active scale), disabled, success/warning/error/offline classes added on branch a11y/interaction-states-2026-12-07.
- Related open PRs remain #4 (consolidated preview), #5 (docs audit), #6 (palette), #7 (naming).
- CI secret-scan step quoting fixed; verify latest run after these commits.
- **PR #4 review (2026-11-28):** non-draft but `mergeable_state=dirty`. August head validated green at the time; base has since diverged (current flat app.js + ui.js vs Vite src/ in PR). Useful carry-overs: state normalisation/escaping/tests, staticwebapp.config.json security headers + SPA fallback, explicit Node 24 CI verification. Comment posted with ordered next steps (rebase/port, lockfile, re-CI). Architecture decision still required before merge.
- **2026-12-02:** Selectively ported `staticwebapp.config.json` (SPA fallback + security headers) from PR #4 into root flat structure. Updated `scripts/build.mjs` to copy it into `dist/` and documented in README. Advances queue item 06 without full architecture migration. Commits 036d5fc, 791c19b, 7a6d767.
- **2026-11-28:** Demo react action added to message actions in app.js (commit a3f4d63). Toggles 👍 reaction locally. Retry and forward added in same session.
- **2026-11-30 send/retry/forward fix (Sitewright):** new messages are `sending` for the 550ms window with no Retry button, then `delivered` (each timer tracks its own message id). Retry shows only for stalled `sent`/`failed` messages; a `sending` message left by a reload becomes `sent`. Forward copies the text once (no "Fwd:" prefix or repeated quote), labels it "↪ Forwarded", and re-renders so the target chat's preview updates. Covered by tests/message-flow.test.mjs.
- **2026-12-01 forward-target picker (Sitewright):** Forward (→) now opens a picker (forward-picker.js + forward-picker.css, loaded by app.js so index.html/styles.css stay untouched for #4/#6) instead of always sending to the first other chat. It is a modal with a search box (focused on open), a live count, 44px+ chat buttons (arrow/Home/End keys, Enter in search picks the first match), blocked chats shown disabled, an empty state, and Escape/Cancel/backdrop to cancel. Focus returns to the message's Forward button, and renderMessages now keeps focus on the same message action when a delivery re-renders the list. Covered by tests/forward-picker.test.mjs and new cases in tests/message-flow.test.mjs.
- **2026-12-01 [hidden] bars and Forwarded label (Sitewright):** `.reply-banner{display:flex}` and `.message-search-bar{display:flex}` overrode the `hidden` attribute, so both bars showed on load (390px and up). New message-states.css (linked from index.html right after styles.css, kept out of styles.css for palette PR #6) adds `[hidden]{display:none!important}` and a "Forwarded" label style. Forwarded messages now open with a muted italic "↪ Forwarded" label (icon aria-hidden) instead of an unstyled span in the meta row. Covered by tests/hidden-and-forwarded.test.mjs.
- **2026-11-28 a11y slice:** aria-current on active conversation rows, descriptive aria-labels on chats and messages, improved focus-visible outlines for rows and action buttons, datetime attributes on times. Contrast testing and full keyboard-path verification still open.
- **2026-12-04 a11y touch targets:** Increased `.icon-btn` from 40px to 44px and added min 44px to message-actions buttons in styles.css (commit 8a3ddf0). Improves mobile touch accessibility for primary controls. Message-actions on touch already handled in message-states.css.
- **2026-12-05 PR #4 update attempt:** Tried `update_pull_request_branch` on #4 (expected head 1b3b31f4...). Failed with merge conflict (architecture divergence confirmed). Posted detailed comment with three concrete next-step paths (selective port recommended, full rebase, or explicit architecture decision). Item 06 remains PARTIAL; demo shell on root continues to improve independently.
- **2026-12-06 a11y keyboard nav:** Added ArrowUp/Down/Home/End key handlers on the conversation list in app.js so focused chat rows can be navigated without a mouse. Advances queue item 02. Commit 5a06a920.
- **2026-12-07 interaction states:** Expanded styles.css with :active pressed feedback, disabled states, and utility classes for success/warning/error/offline. On branch a11y/interaction-states-2026-12-07. Advances queue item for interaction system.

## Ordered execution queue
| ID | Priority | Next action | Acceptance evidence |
|---|---|---|---|
| 01 | P0 | DONE: Integrate `ui.js` helpers into root; wire preventDuplicate on send. | Commits c811370 (ui.js) + d433691 (app.js). Local demo persistence unchanged. CI to confirm. |
| 02 | P0 | Advance keyboard/focus/screen-reader paths (partial done). Remaining: contrast checks, full tab-order verification, ensure unsupported controls stay clearly labelled. | Browser keyboard navigation and screen-reader spot-check pass; no silent controls. |
| 03 | P1 | Connect pinned canonical cog/assets and sound preferences; add off-screen pause and reduced-motion fallbacks. | Mute/volume and motion tests, no forced audio. |
| 04 | P1 | Design backend/session, contact privacy and encrypted-message threat model before real messaging. | Cross-user isolation and protocol review; no encryption claims until proven. |
| 05 | P2 | PARTIAL (2026-12-05 Sitewright): Cowlsly Labs logo + branding-cowlsly-labs palette shipped as brand.css (loaded last; styles.css untouched). Remaining: fold brand.css into styles.css when PR #6 is reconciled or closed (#6 avoids emerald, which the 5 Dec brand rule now requires); naming PR #7. | Colour inventory and asset references verified. |
| 06 | P0 | PARTIAL: Resolve PR #4 architecture: selectively ported staticwebapp config + headers into current root. Remaining: full rebase/port of state normalisation/tests or architecture decision. (2026-12-05: update branch failed on conflicts; comment with ordered paths posted.) | Security headers present in dist/; demo still persists locally; CI green on updated head. |


## Execution and evidence rules
- Read README.md, ROADMAP.md, TODO.md and any repository-specific authority/lease files before changes. Check active branches, issues and PRs; claim one coherent task and avoid duplicate work.
- P0 = release/security blocker or immediately runnable foundation; P1 = core feature; P2 = polish/extension. BLOCKED = dependency or approval missing. All entries below are proposed/queued, not claims of completion.
- Prefer highest-priority unblocked task. Use review branches for code; inspect exact-head CI and required reviews; no forced merges, spending, real customer data or live privileged actions without authorization.
- On completion record commit/PR, tests (including failures/skips), deployment evidence if relevant, remaining blockers, and next three runnable actions. Update TODO.md and this file in the same work shift; never mark a task complete on a report alone.
- Keep plans outside public deployment output. Check CI/deployment status separately; docs commits are not product release evidence.

## Sources
Repository README, existing planning documents, open PR metadata, branch inspection of `feat/reusable-ui-components@d4cf8254` performed 2026-11-25, CI fix on 2026-11-26, and integration commits on 2026-11-27. PR #4 review comment added 2026-11-28. Demo react + retry + forward added 2026-11-28. A11y focus/labels advances on root 2026-11-28. No live infrastructure verification or deployment performed.

**2026-12-07 (hourly session):** Expanded interaction CSS states (pressed, disabled, success/warning/error/offline) in styles.css on dedicated branch. Advances P0 interaction system. Updated this file and TODO.md. No PR merges; #4 remains conflicted.

**2026-12-06 (hourly session):** Added keyboard arrow/Home/End navigation for the conversation list in app.js. Advances P0 a11y queue item 02. Updated this file. No PR merges; #4 remains conflicted.

**2026-12-05 17:10 AWST (Sitewright):** Root CI had failed since 996fd68: state.js escapeHtml mapped & < > " to themselves (message text went into innerHTML unescaped) and the fake-DOM tests crashed on the stripped state.js import. Fixed escaping, raised the reload truncation (500/200) to the composer's 4000, tests inline state.js (tests/helpers/app-source.mjs). Added the Cowlsly Labs logo (assets/cowlsly-labs-logo.png, recorded in ui_asset_dependencies.json) and brand.css (charcoal/pearl/emerald/ruby), favicon on charcoal. npm test 50/50, lint, build.

**2026-12-05 (hourly session):** Confirmed PR #4 still conflicted; posted concrete next-step comment (selective port / full rebase / architecture decision). Updated this file. Advances tracking for item 06.

**2026-12-04 (hourly session):** Increased primary icon button touch targets to 44px in styles.css for better mobile a11y. Commit 8a3ddf0. Advances queue item 02.

**2026-12-02 (hourly session):** Ported staticwebapp.config.json from PR #4 into root, updated build to include it in dist/, and documented. Advances P0 reconciliation without forcing architecture change.

**2026-12-01 09:08 AWST (Sitewright):** On touch/coarse pointers and widths up to 720px, .message-actions now shows as an in-bubble row (no longer hover/focus-only) with 44×44 buttons. This is in message-states.css, so styles.css and #6 are untouched. tests/message-actions-touch.test.mjs adds 3 tests.

**2026-12-01 08:10 AWST (Sitewright):** Added favicon.svg (emerald crystal on the #07111f app background), linked from index.html and copied by the build, so the favicon 404 is gone. tests/favicon.test.mjs (3 tests).
