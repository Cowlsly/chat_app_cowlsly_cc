<!-- cowlsly-labs-animated-banner -->
<p align="center"><img src="https://raw.githubusercontent.com/Cowlsly-Labs/cowlsly-labs-public-repository-template/02a22cec35154fa4c033c3008b0e090cea65b01c/assets/branding/animations/cowlsly-labs-beach-trio.gif" width="540" alt="Cowlsly Labs: Marla, Ussylia and Sascha on the beach" /></p>
<!-- /cowlsly-labs-animated-banner -->

<p align="center">
  <img src="brand/logos/full/circle.png" width="180" alt="Cowlsly Labs">
</p>

# Cowlsly Chat

The responsive messenger surface for Cowlsly.cc, built as a static demo shell.

**Status:** beta · **Version:** 0.1.0 · **Updated:** 2026-12-08

## What it is

A single-page messenger demo: conversation list and message view, phone/Fold single-pane behaviour below 720px, search, new-chat, send/reply/edit/delete/save/copy, mute/block/report demo controls, keyboard navigation and reduced-motion support. Messages persist in browser `localStorage` only.

It is **not** a messaging service. There is no account backend, no network delivery, no uploads, no payment flow and no encryption claim — do not claim end-to-end encryption until a reviewed threat model is implemented and tested.

## Quick start

**Prerequisites**

- Node.js 20+

```bash
git clone https://github.com/Cowlsly/chat_app_cowlsly_cc.git
cd chat_app_cowlsly_cc
npm install
npm test
npm run lint
npm run build
```

Open `index.html` for the local demo, or serve the generated `dist/` with any static server. `staticwebapp.config.json` carries the SPA fallback and baseline security headers for Azure Static Web Apps.

## Project structure

```text
chat_app_cowlsly_cc/
  index.html, app.js     the demo shell
  scripts/               build.mjs and lint.mjs
  tests/                 state, message-flow, brand, a11y and build tests
  assets/                existing logo artwork
  brand/logos/           21 canonical Cowlsly Labs logo files (see BRAND-NOTES.md)
```

## Security and permissions

- **Data:** Demo messages in the current browser only; nothing is transmitted or stored server-side.
- **Permissions:** None; no network calls, camera, microphone or notification permissions are requested.
- **Secrets:** Never committed. No keys, credentials or private-message exports belong in this repository.
- **Reporting a vulnerability:** Open a private security advisory on this repository.

## Licence

Apache License 2.0 — see [LICENSE](LICENSE).

---

©2026 Cowlsly Labs.
