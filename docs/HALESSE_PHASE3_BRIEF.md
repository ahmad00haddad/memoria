# Phase 3 brief: independent review (for the three reviewers)

You did not write this code. Your job is to find what is wrong with the Halesse look before it is released, not to confirm that it is fine. Code under review: `git diff halesse-before..HEAD`. Read `docs/HALESSE_MASTER_PLAN.md` sections 2 and 4, `docs/brand/halesse/README.md`, and the hard rules in `docs/HALESSE_PHASE2_BRIEF.md`.

## Rules
1. Report only. Do not edit or commit anything tracked. Temporary specs go in `tests/e2e/tmp-*.spec.ts` and are deleted at the end; leave `git status` clean.
2. Dev database only, through `tests/e2e` helpers and your own `E2E_SLOT` accounts (importing from `fixtures.ts` keeps production requests refused). Any row or role you add yourself must belong to your slot's accounts, and you remove it. Never send real email, WhatsApp or Telegram messages, never use payment pages. Test files only as receipts.
3. Never deploy, push, run `wrangler`, or print secrets. Stop only processes you started. One playwright command at a time; keep each under about 4 minutes. After dev-server runs: `git checkout -- src/routeTree.gen.ts`.
4. The name and logo are still "Memoria / ميموريا" on purpose (phase 5). Photographer pages (`/photographers/$username`) must look exactly as in `halesse-before`; anything that differs there is a serious finding.
5. For each defect, check whether it also happens at `halesse-before` (read the old code, or reproduce it), and label it NEW or OLD.
6. Look at your screenshots with your own eyes. A class name in the code is not evidence of what is on the screen.

## Severity
P1 blocks release: something cannot be done or read, or a wrong amount or state is shown. P2 fix before release: clearly weak, broken or off-brand. P3 polish.

## Report (under 60 lines)
Findings, most severe first: severity, NEW/OLD, page, state (device, light/dark, language), what happens, file:line, evidence (measured value or screenshot path), suggested smallest fix. Then: what you walked through and passed, and what you could not check. Separate what you saw from what you infer. If you find little, say so; do not pad the list.

## Parts
**1. Functions** (folder a, slot a). Walk each journey end to end in the browser. Bride: search, filters, photographer page, booking, deposit, contract, cancel, delivery, receipt, review, recover, offer, ask. Photographer: join, onboarding, profile, pricing, calendar and block day, manual booking, approve and decline, production, settings, contracts, templates, reports, subscription (no payment). Admin: every admin page. Also read the full diff for changed behaviour: handlers, conditions, disabled, links, text, elements now hidden, covered or not clickable. Known old bugs to confirm with evidence and give the smallest fix for: the bride gallery's two "أكملي الدفع النهائي" buttons with an empty `onClick`; the mobile tab bar covering the sticky payment bar; `/search?maxPrice=` seemingly ignored.

**2. Look** (folder b, slot b). Compare every page with the brand guide: calm, minimal, no exaggeration. Consistency between pages (buttons, corners, cards, spacing, heading sizes, icon and state colours, empty states), leftover old gold or hard-coded colours, decoration that remains, headings that wrap or clip in the new font, dialogs, sheets, toasts, menus, loading and error states, emails excluded. Confirm photographer pages are unchanged in all ten themes.

**3. Access and devices** (folder c, slot c). Measured contrast in light and dark (4.5 text, 3 large text and control edges), including hover, focus, selected, error and placeholder states; keyboard only use with visible focus, focus trapped and returned in dialogs; 320, 360, 390, 768 and 1280 px, no sideways scroll, no covered or cut controls, touch targets at least 24 px (44 preferred for main actions); text at 200%; English (left to right) and Arabic; reduced motion; dark mode native controls (date, select, checkbox).
