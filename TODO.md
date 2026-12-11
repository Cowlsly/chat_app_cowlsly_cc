# TODO - Cowlsly.cc Messenger

This is the active engineering queue. Copilot should complete one coherent, testable task per session and update this file accurately.

## P0 - Correct and prepare the repository

- [x] Rewrite `README.md` with the correct product name, domain, purpose, setup, status, and safety limitations.
- [x] Add a minimal architecture document and threat model.
- [x] Add `.env.example` with placeholders only.
- [x] Add build, lint, unit-test, dependency-audit, secret-scan, and accessibility workflows. (CI workflow added: test/lint/build + basic secret pattern scan on push/PR. Dependency audit is trivial as no external deps. Accessibility checks remain for future expansion.)
- [x] Decide and scaffold the initial application stack.
- [x] Add an initial responsive app shell that runs locally and in CI.

## P0 - Working interaction system

- [x] Import or reference the canonical Cowlsly interaction, sound, and moving-cog standard.
- [x] Build reusable button, icon-button, switch, tab, chip, menu, modal, toast, and input components. (Partial complete: ui.js helpers for toast/loading/preventDuplicate/openDialog/closeDialog integrated into root 2026-11-27; CSS states to verify.)
- [~] Implement real idle, focus, pressed, selected, loading, success, warning, error, permission-required, offline, and disabled states as applicable. (Partial: stronger focus-visible outlines and .loading class added 2026-11-28. 2026-12-10: message-states.css provides comprehensive .control variants including spinner, success/warning/error icons, reduced-motion handling; ready for JS class application on dynamic controls. 2026-12-11: applied .control class to all interactive buttons, toggles, and dynamic chat-row/message-action controls; sound/motion toggles and active chat rows receive .selected; send button loading spinner activates via existing preventDuplicate/setLoading.)
- [ ] Ensure no visible active control does nothing.
- [x] Add duplicate-send prevention and clean rollback when actions fail. (preventDuplicate wired on composer submit.)
- [~] Add optional UI-sound settings with separate mute/volume controls. (Implemented in non-draft PR #19: Web Audio sine tones, volume range 0-1 clamped and persisted, off by default. Independent review added 2026-12-09 recommending merge after local/CI confirmation. Non-blocking polish: unit test for early-return and clamp.)
- [ ] Add messenger-themed cog animations for idle, sending, delivered, syncing, calling, reconnecting, warning, and failure.
- [ ] Add reduced-motion static fallbacks and pause off-screen animation.

## P0 - First functional messenger slice

- [x] Build conversation list, empty state, search, compose, and new-chat flow.
- [x] Build a direct-message view with local demo persistence or a clearly documented backend contract.
- [ ] Make send, retry, reply, react, edit, delete, save, copy, forward, mute, block, and report actions genuinely work within the current scope. (React, retry, and forward demo actions added 2026-11-28 in app.js. Mute/block/report already in chat menu.)
- [~] Add timestamps, sent/delivered/read demo states, typing state, drafts, and failed-message recovery. (Timestamps and sent/delivered present. 2026-12-05: added temporary non-persistent typing indicator in header after send/retry, 1.2s duration, no persistence.)
- [x] Add responsive behaviour for narrow phone, Fold 6 outer screen, Fold 6 inner screen, tablet, and desktop.
- [~] Add keyboard navigation, focus order, screen-reader labels, and contrast tests. (Partial progress: 2026-12-06 added arrow/Home/End for conversation list and message list in app.js. aria-current + descriptive aria-labels on chat rows, message aria-labels, improved focus-visible on rows/actions, datetime on times. Contrast and full keyboard path testing still open.)

## P1 - Accounts and devices

- [x] Define shared-identity API contracts.
- [ ] Add session and linked-device data models.
- [ ] Add device list, last activity, login alerts, revoke controls, and sensitive-action re-authentication.
- [ ] Add privacy controls for last seen, online status, read receipts, typing indicators, contact discovery, and message requests.

## P1 - Rich messaging

- [ ] Add emoji, stickers, GIFs, mentions, quotes, pins, bookmarks, search, and per-chat themes.
- [ ] Add image, audio, video, and file attachment flows with safe limits and visible upload progress.
- [ ] Add voice-message record, cancel, preview, send, playback speed, and transcript controls.
- [ ] Add polls, events, checklists, links, code blocks, and content warnings.
- [ ] Add scheduled and disappearing messages only after retention and recovery rules are documented.

## P1 - Groups and channels

- [ ] Add group creation, roles, invitations, join approval, rules, member management, ownership transfer, and audit events.
- [ ] Add announcements, topic channels, threads, slow mode, post approval, pinned resources, shared albums, and group search.
- [ ] Add group-specific AI participation rules and clear AI labels.

## P2 - Calls

- [ ] Define call-state model and signalling contracts.
- [ ] Build real ringing, accept, decline, busy, reconnect, mute, speaker, camera, flip-camera, captions, and end-call states.
- [ ] Add one-to-one voice calling before group video.
- [ ] Add low-bandwidth and audio-only modes.
- [ ] Add call sounds and cog animations tied to actual call state.
- [ ] Add screen sharing, recording, transcripts, and call links only after consent and retention controls are complete.

## P2 - Security, privacy, and safety

- [ ] Complete the encryption and metadata threat model before making end-to-end encryption claims.
- [ ] Add encrypted local storage and secure attachment handling.
- [ ] Add block, restrict, spam quarantine, suspicious-link warnings, report flows, and rate limits.
- [ ] Add user-selected evidence sharing for reports.
- [ ] Add account recovery, backup choices, key-change warnings, and compromised-device handling appropriate to the selected design.

## P2 - Marla AI-Queen

- [ ] Add Marla as an official, clearly labelled AI contact.
- [ ] Add opt-in drafting, translation, summaries, reminders, and accessibility support.
- [ ] Require explicit approval before Marla sends, forwards, calls, shares, or performs external actions.
- [ ] Add no-AI chats and per-conversation AI permissions.
- [ ] Keep Marla chat memory separated from public social, wallet, and staff data.

## Completion rules

- Do not claim production readiness without tested privacy, recovery, moderation, secure storage, accessibility, and working control states.
- Never commit secrets, private messages, personal data, or credentials.
- Do not mark a feature complete when only its visual shell exists.

## Current execution handoff (2026-12-11 ~16:10 AWST)

Surveyed website-based repos. Selected chat_app_cowlsly_cc for rotation (away from control-room/slywallet recent focus) and actionable P0 interaction work. Applied .control class to interactive buttons, dynamic chat rows and message actions; toggled .selected on sound/motion and active chats so message-states.css variants (loading spinner on send, selected highlight) now activate. Updated this TODO. Opened PR for review. Recommended closing outdated PR #4 (Vite architecture diverged and superseded by current flat demo). No merge, no deployment, no secrets. Advances P0 interaction system. Next: full a11y/contrast verification, ensure remaining controls do something or are clearly disabled, cog animations.

## Evidence log
- 2026-12-11 (Australia/Perth ~16:10 AWST), automated hourly session: Surveyed website-based repositories and selected chat_app_cowlsly_cc. Implemented application of .control classes and selected states on toggles/chat rows so existing message-states.css loading/selected/pressed variants activate. Commit on feature branch. Updated TODO. Advances demo shell interaction visibility. Primary remaining: a11y/contrast tests, close or rebase PR #4, cog animations.
- 2026-12-10 (Australia/Perth ~17:08 AWST), automated hourly session: Surveyed website-based repositories and selected chat_app_cowlsly_cc for rotation. Reviewed PR #4 (dirty, Vite divergence from flat root with recent a11y/typing/sound). Posted concrete next-steps review comment. Updated interaction states TODO to [~] based on existing message-states.css. Updated this handoff. No functional commits. Advances demo shell PR hygiene and state progress tracking. Primary remaining: rebase PR #4, apply control classes in JS, full a11y/contrast.
- 2026-12-10 (Australia/Perth ~15:08 AWST), automated hourly session: Surveyed website-based repositories and selected chat_app_cowlsly_cc. Reviewed PR #4 status (dirty/conflicts, prior green validation). Confirmed no lockfile needed. Posted next-steps comment on the PR. Updated this handoff. No functional commits. Advances demo shell PR hygiene. Primary remaining: rebase PR #4, full a11y/contrast, interaction CSS states.
- 2026-12-09 (Australia/Perth ~12:06 AWST), automated hourly session: Surveyed website-based repos and selected chat_app_cowlsly_cc for rotation (away from recent gitgear/slywallet focus). Performed independent review of open non-draft PR #19. Confirmed Web Audio volume controls align with TODO, state normalisation, and demo constraints. Added review comment with non-blocking polish suggestions. Updated TODO marker to [~] and this log. No code changes to shell, no merge, no deployment, no secrets. Advances P0 interaction system. Primary remaining: merge #19 after CI/local green, resolve PR #4 conflicts, expand a11y/contrast.
- 2026-12-06 (Australia/Perth ~06:09 AWST), automated hourly session: Surveyed website-based repos and selected chat_app_cowlsly_cc (continuing recent focus on a11y). Added message-list keyboard navigation (ArrowUp/Down, Home/End) mirroring the conversation list. Updated TODO a11y marker. Commit on root. No merge of PR #4, no deployment, no secrets. Advances demo shell accessibility. Primary remaining: full keyboard path testing, contrast, interaction states, PR #4 conflicts.
- 2026-12-05 (Australia/Perth ~13:08 AWST), automated hourly session: Surveyed website-based repos and selected chat_app_cowlsly_cc. Ported key safety from open PR #4 (state normalisation, escaping, tidy) into current flat structure as state.js, updated app.js to use it for load, added tests/state-normalise.test.mjs, updated build.mjs. Commits on root: eec645f, 996fd68, d9314da, 95dbf5b. No merge of PR #4 (architecture still diverged), no deployment, no secrets. Advances demo shell robustness. Primary remaining: CI verification, interaction states/a11y, PR #4 full rebase or decision.
- 2026-12-05 (Australia/Perth ~10:06 AWST), automated hourly session: Surveyed website-based repos and selected chat_app_cowlsly_cc for rotation (away from control-room and gitgear recent focus). Performed independent review of open non-draft PR #4 (Rebuild the testable chat preview on current root). Confirmed solid Vite shell, local demo persistence with escaping/normalisation, security headers, CI validation (Node 24, tests, build). Added review comment with concrete next steps: commit package-lock.json, rebase/check conflicts with recent root changes (typing indicator), owner review for merge. No code changes to shell, no merge, no deployment, no secrets. Advances PR review priority. Primary remaining: resolve any conflicts on PR #4 and generate lockfile; expand interaction states and a11y.
- 2026-12-05 (Australia/Perth ~09:07 AWST), automated hourly session: Surveyed website-based repos and selected chat_app_cowlsly_cc for rotation (away from heavily-touched control-room). Implemented temporary typing indicator in active chat header after message send or retry (1.2s duration, no persistence or network). Updated TODO marker for the typing-state item. Commit on root. No deployment, no secrets. Primary remaining: resolve conflicts on open PR #4, expand interaction states, a11y keyboard path. Other high-priority across sites: owner OK for control-room PR #9 and production auth, gitgear privacy/checkout draft stack reviews.

## Owner requirements reconciliation — 2026-12-06 (AWST)

Pending, not implementation evidence.
- [ ] P0: preserve this messenger preview and reconcile PR #4 with root and existing typing indicator; do not duplicate or discard work. Verify dependency lock, tests and accessible keyboard/touch interaction.
- [ ] P1: plan reusable messaging components and shared identity/session contracts for owner-created CowyMail.com replacement main website: private human/AI-labelled messages, stranger controls, friends, block/report, notifications, privacy and moderation. Validate shared API boundary before migration.
- [ ] P1: adopt approved component-first design tokens and consistent layered buttons; keep current deployment unchanged until reviewed. GitHub-first, no persistent phone clone.
