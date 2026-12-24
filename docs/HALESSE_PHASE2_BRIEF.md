# Phase 2 brief: pages (for the three agents)

Goal: every page looks like Halesse: soft, calm, minimal, no exaggeration. **Look changes, behaviour does not.** Phase 1 (tokens in `src/styles.css`, fonts, shared controls) is done and approved by the owner; build on it. Read `docs/HALESSE_MASTER_PLAN.md` sections 2, 4 and the technical appendix, and `docs/brand/halesse/README.md`, before editing.

## Hard rules
1. Edit only files you own (below). Need a change elsewhere? Do not make it: list it in your report under "Requests".
2. Only class names, inline style values, decorative markup and decorative motion may change. Never touch: handlers, conditions, `disabled`/`aria-*`, ids, `data-*`, names, form fields, queries, server functions, links, order of sections, or any text (Arabic text is also the translation key). Frozen strings are listed in the plan's appendix.
3. No new dependencies, fonts, images or components. No name or logo change (that is phase 5). Colours of Google and WhatsApp, the bride game and the first-visit intro stay.
4. Photographer pages (`photographers/$username`) must render exactly as before. Do not edit that file or `src/lib/page-settings.ts`. Shared components it uses must keep their look there.
5. Dev database only, through the test suite. Never deploy, never run `wrangler`, never touch `main`, never push. Never print secrets. Kill only processes you started.
6. If a check fails, stop and fix it before the next page. Do not weaken a test, a guard or a baseline to make it pass. If you believe the check is wrong, report it.

## What to fix on each page
- Hard-coded colours (hex, rgb, oklch, `amber-*` gold look-alikes used as decoration) become tokens.
- Booking states keep their meaning: amber = waiting, emerald = confirmed, red = cancelled or error, always with a word. Darken weak ones only. Light: `text-amber-800` / `text-emerald-800` / `text-red-800`; dark: the `-300` step. Contrast 4.5 for text, 3 for large text.
- White or ivory text on `bg-gold` (champagne) is not allowed: use `text-charcoal`. Champagne is never text on a light ground: use `text-gold` (it resolves to clay or champagne by ground). Opacity on small text (`/50`, `/60`, `/70`) often fails contrast: check it.
- Calm: remove decorative shimmer, sheen, glow, pulsing and extra flourishes; at most one door or light motif per page; soft shadow or a border, not both heavy; one filled primary button per view, the rest quiet.
- Consistency: cards `rounded-xl`, inputs and small controls `rounded-md`, pills `rounded-full`. No letter-spacing on Arabic text. Do not change sizes or spacing unless something is broken by the new font: headings that wrap badly, clip or overlap.
- Check light, dark, 390 px, 1280 px, Arabic and English. Look at your screenshots with your own eyes.

## Checks
After each edit: `npx tsc --noEmit`, `node scripts/guards/i18n.mjs halesse-before`, `node scripts/guards/logic.mjs halesse-phase1` (must show no differences; decorative elements removed or class strings kept in variables can show up: list each one in your report with the reason).
After each page: the browser test that covers it. At the end: `npx vitest run`, `npx vite build`, and the runs named in your section. Prefix every playwright command with your `E2E_SLOT`. After any dev-server run: `git checkout -- src/routeTree.gen.ts`. Run one playwright command at a time in your folder.
Pages the suite does not cover: write a temporary spec, look at the screenshots, delete it. Import `test`, `open`, `watch` from `tests/e2e/fixtures.ts` so production requests are still refused.
Commit per page or small group on your own branch, message `style(halesse): <page>`, ending with the line `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Report (under 40 lines)
Commits; pages done and not done; guard differences with reasons; test results as run; anything not verified; requests for shared files; old bugs noticed and not fixed.

## Ownership
**A, public site** (branch `halesse-a`, slot a): `src/routes/` index, search, pricing, for-photographers, for-clients, about, blog.index, blog.$slug, faq, contact, guide, app, login, forgot-password, reset-password, terms, privacy, refund-policy, occasion.$type, wedding-photographer.$city, photographers/join, photographers/index if present; `src/components/search/*`, `auth/GoogleSignIn.tsx`, `site/SeoLanding.tsx`, `site/MobileMore.tsx`, `site/PromoPrice.tsx`, `ScrollReveal.tsx`. Final runs: `--project=visual -g "main pages"`, `--project=flows`.

**B, bride's journey** (branch `halesse-b`, slot b), highest risk, one page at a time: `src/routes/` track.$token, contracts.$token, review.$token, recover, offer.$token, ask.$token; `src/components/` BookingExtras, ChatReport, PaymentMethods, StepUpBox, WeddingCountdown, VerifyBookingPanel, Lightbox, PackageFacts, Term, UploadZone. Before editing, record your photographer reference: `E2E_BASELINE=1 E2E_SLOT=b npx playwright test --project=visual -g "photographer theme"`. Final runs: `--project=flows`, `--project=visual` (all).

**C, dashboard** (branch `halesse-c`, slot c): everything in `src/routes/_authenticated/`, `src/components/dashboard/*`, `ShotList.tsx`, `WhatsAppQuickSend.tsx`, `NotificationPermission.tsx`. Final runs: `--project=visual -g "main pages"`, `--project=flows`.

**Lead only:** `styles.css`, `__root.tsx`, `components/ui/*`, `liquid-glass/*`, i18n, tests, guards, `lib/*`, Header, Footer, tab bars, Reveal, tours, CommandPalette, VerifiedBadge, PwaInstallPrompt.
