# Brand notes — chat_app_cowlsly_cc

Sweep 2 applied the canonical kit (`branding-cowlsly-labs` @ `459596f`).

## Changed

- Added `brand/logos/` — 21 canonical logo files, byte-identical (blob SHAs match the kit).
- Rewrote `README.md` to `docs/REPOSITORY-README-SCHEMA.md` v1.0.0.
- Added this file.

## Not changed

- The app's existing brand stylesheet and `assets/cowlsly-labs-logo.png` are untouched; `tests/brand.test.mjs` therefore keeps passing unchanged. No deletions, no build or app code changes.

## Palette

Ivory `#F5F1E8` · Light ivory `#FFFCF7` · Marble `#EDE8DF` · Gold `#C9A96E` · Deep gold `#94713E` · Emerald `#008F65` · Deep emerald `#006B4C` · Charcoal `#252321` · Ruby `#B3202C`. Wordmark: Playfair Display 700 as outlines. Footer: `©2026 Cowlsly Labs.`

## Follow-up

- The app's own `brand.css` still holds local colour definitions; switch its variables to the canonical values (`--cl-*`) in a follow-up that also updates `tests/brand.test.mjs`.
