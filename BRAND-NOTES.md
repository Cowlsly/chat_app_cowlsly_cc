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

## Logo artwork

The README header uses `brand/logos/full/circle.png` (detailed circle logo) at 180 px wide.
This repository carries all six real logo files under `brand/logos/`:

- `brand/logos/full/square.png` — detailed logo, square frame, black marble
- `brand/logos/full/circle.png` — detailed logo, circle frame, black marble
- `brand/logos/full/ivory-square.png` — detailed logo, square frame, ivory marble
- `brand/logos/simple/square.png` — single-weight gold line art, square, black marble
- `brand/logos/simple/circle.png` — single-weight gold line art, circle, black marble
- `brand/logos/simple/bar.png` — single-weight gold line art, wide bar lockup

The canonical set is `assets/logos/` in `Cowlsly-Labs/branding-cowlsly-labs`, same layout.
These are the owner's real artwork; the earlier redrawn SVGs were wrong and have been deleted, so do not recreate them.
