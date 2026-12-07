# Implementation report: 006

One section per phase: what was done, how it was checked, what is left.

## Phase 1: Setup (2026-11-26)

### T001 – `pnpm run verify` on the untouched tree

**Green** (exit 0), 2026-11-26, on the working tree as it stood (including the uncommitted changes from before 006):

| Step | Result |
|---|---|
| `astro check` | 105 files, 0 errors, 0 warnings, 0 hints |
| `eslint .` | no findings |
| Vitest | 16 files, 109 tests passed |
| Playwright | 707 passed, 1 skipped, 3.3 min |

- The skipped test is `path-card-touch.spec.ts` in the desktop `chromium` project; the test skips itself where there is no touch screen, and it ran in `mobile-chrome`.
- One warning in the log: `No items found in src/content/ranches/ranches.json` (empty on purpose since spec 002; the collection goes in Phase 2).

### T002 – Design guidance and shells

- Loaded: `web-design-guidelines` (Vercel Web Interface Guidelines, fetched 2026-11-26) and CLAUDE.md Design Taste.
- No mockup exists for 006, so `image-to-code` does not apply (Constitution X).
- Shell per section: the table in `contracts/pages-ui.md` ("Components and their shells") stands. Heroes `PhotoHero`; Story and the plain text sections `Edit`; closings `CtaCollage`; Capital "problem" a plain section on `--forest-deep`; About chapters with photos `Split`. New components (`StackBox`, `StepList`, `Disclosure`, `Figure`, `PartnerBand`, `ActionBtn`) use the same tokens, square edges and hairlines.

Points from the guidelines that touch decisions already made. **Nothing was changed**; listed so Vaz can decide whether any matters:

| Guideline | Where it meets 006 | Note |
|---|---|---|
| "Title Case for headings/buttons", "placeholders end with …" | deck copy | Deck copy is used verbatim (Governing Rule 1); not applied |
| "`autoFocus` sparingly … avoid on mobile" | panel focus on Name (fix 1, approved) | On phones the keyboard opens with the panel. Kept as approved |
| "Native `<select>`: explicit background and colour" | time-zone list | Implementation detail, will be done |
| "`scroll-margin-top` on anchors" | `#prefer-land`, `#projects`, `#project-<id>` | Already planned (links land below the nav) |
| "Warn before navigation with unsaved changes" | panels keep values only while the page stays | Not in the spec; not added |

### T003 – Modern Web Guidance, second run

- Retrieved on 2026-11-26 with code examples: dialog, accordion, forms, motion, optimize-image-priority, performance, prevent-page-scroll-under-modal-dialog, required-field-feedback, validate-input-after-interaction, accessible-error-announcement. Dialog, accordion, motion and scroll guides are identical to the copies read while planning.
- **No advice contradicts a requirement**, so no delta is proposed. Implementation details taken from it:
  - hints (phone, counter) go between label and control, so keyboards and autofill popups don't cover them;
  - every form keeps an accessible name; `aria-invalid` and `aria-describedby` only while an error stands (005 behaviour, kept);
  - one image with `fetchpriority="high"` per page, never with `loading="lazy"`; no `fetchpriority="low"` on lazy images.
- Two observations for Vaz, not changes:
  - The guides mark required fields; the deck marks only the optional one ("(optional)"). The plan follows the deck.
  - With the gate closed, pressing Send on a valid form gives no message at all (FR-GATE6-001). A screen-reader user hears nothing. That is what the spec asks for while the site is only for seeing the design; worth revisiting before the public launch (OQ-006-P1).

## Phase 2: Foundational (2026-11-27)

### What was built

- **Content layer**: 12 new collections (`home`, `capital`, `markets`, `opportunities`, `media`, `site`, `forms`, `choices`, `faq`, `partners`, `team`, `projects`), `about` and `notFound` rewritten, `pageMeta` with the deck's exact titles, `settings` with `interestThreshold: 10` and without `contractingEntityName`, `legal` accepts `imprint` (no entry created). Each has a Zod schema and one repository. The JSON was generated from the deck by script (copy pasted mechanically, not retyped) and then checked by the new copy test.
- **Photos**: the 12 kept photos used by 006 copied byte-identically into `src/assets/photos/` (hashes tested). The six used as heroes also got a 2:3 portrait crop of the same photo (`<name>-tall.jpg`, recorded in `.specify/references/new-design/_IMAGES.md`), so phones don't download the wide frame. Every photo is now delivered as AVIF/WebP/JPEG in several widths; a photo whose width falls between two size steps gets its own width as the top step.
- **Frame**: new menu (four links, Request a call link, no Home link, no ES while no Spanish page exists), new footer (line, company, "Footer" links, "Legal" group only when a legal document is approved, copyright line), titles and descriptions from `pageMeta`, hreflang only for bilingual pages, sitemap from `pageMeta` plus approved legal pages.
- **Pages**: `/capital`, `/markets`, `/opportunities`, `/about`, `/media` show their heroes; Home shows hero and the three choice cards (spec 001 flip kept); the 404 page is complete with the deck's copy. `/contact` keeps the 005 form in English until Phase 4.
- **Removed**: the old Invest, Beef and Land pages, components and content; `ranches`, `paths`; `src/i18n/ui.ts`; the Home word strip and "Find your path"; the hero scroll cue; the empty `src/pages/[locale]/` and `src/content/blogPosts/`. `metrics` and `MetricValue` stay unused (OQ-006-G3).
- **Redirects**: one list in `src/lib/site/redirects.ts`, used by `astro.config.mjs`.

### Tests removed (FR-TEST6-004)

| File | Retired rule |
|---|---|
| `tests/e2e/as-is-freeze.spec.ts` | pinned page titles and h1s (spec 003 SC-001) |
| `tests/e2e/content-compliance.spec.ts`, `tests/e2e/approved-exceptions.ts` | banned-word list, "never regenerative" (brief §B2.6, 002 FR-GEN-003, FR-BEEF-010) |
| `tests/e2e/invest-page.spec.ts`, `beef-page.spec.ts`, `land-page.spec.ts` | the old Invest, Beef and Land pages |
| `tests/e2e/hidden-sections-config-driven.spec.ts` | 002's "hide the whole section" for the pipeline and roadmap (both removed) |
| `tests/unit/invest-`, `beef-`, `land-`, `ranches-`, `path-repository.test.ts` | the removed collections |

Spanish cases were removed from the six contact-form tests and `contact-gate-production.spec.ts` (FR-GEN6-006: old Spanish copy not migrated); those files are rewritten in Phase 4.

### Tests added or rewritten

- Unit: `deck-parser`, `deck-fidelity` (every deck string outside the contact form, the 25 headings, menu, titles; I checked that it fails when one character changes), `content-collections`, `published-locales`, `redirects`; `page-meta`, `settings`, `not-found`, `about`, `i18n`, `kept-photos`, `legal`, `contact-repository` updated.
- E2E: `nav-bar`, `footer-and-legal`, `home-page`, `language-switch`, `seo-meta`, `crawler-files`, `not-found-page`, `responsive-qa` (overflow now fails on every page; the as-is reporting mode is gone), `photo-slots`; new `locales-production`; `choice-card-*` renamed from `path-card-*`; photo, analytics, alt-text and reduced-motion tests moved to the new routes.

### Verification

- `pnpm run verify` on the final tree (2026-11-27): **green**, exit 0. `astro check` 103 files, 0 errors, 0 warnings, 0 hints; `eslint` clean; Vitest 16 files, 259 tests passed; Playwright 449 passed, 1 skipped (the touch-only card test in the desktop project), 0 failed. One earlier run had 3 contact-form failures caused by a dev-server reload after I edited a file during the run; the same tests passed 27/27 when repeated, and the final full run passed.
- Browser (Playwright MCP): Home at 1440 px (hero, cards, footer) and Capital at 390 px; no console errors (one Plausible notice that it ignores localhost); no horizontal overflow at 1440 px. Screenshots in `.playwright-mcp/`.

### Findings and decisions to know

1. **Redirect status in dev**: `astro dev` answers 301 for every redirect, including the Spanish ones listed as 302. A static build writes forwarding pages instead of status codes (research R4). The real codes come from the host rules, written from the same list.
2. **Logo target**: the logo link was 31–40 px tall; it is now 44 px (my new menu test found it).
3. **Menu on phones**: at 390 px the menu takes three rows (logo; Capital, Markets, Opportunities; About us, Request a call), because five items fit no single row and the project forbids a hamburger. Worth a look in the design review.
4. **Card script race**: a click before the card script has loaded does nothing (the card's link still works). Tests now wait for a `data-choice-card-ready` marker.
5. **Test setup**: `scripts/warm-content-store.mjs` times out if the cached content store is deleted while a dev server or an old production preview is still running (it needs port 4322 and stops the dev daemon). I stopped those processes and reran; the script itself is unchanged.
6. **Formatting**: the repo was not fully Prettier-formatted before (e.g. `motion.ts`, `Btn.astro`). I formatted only files I created or rewrote, to keep the diff to this phase.
7. **Quiet legal lookup**: `getLegalDocument` now reads the collection instead of `getEntry`, which logged a warning on every page build for the missing Imprint entry. Behaviour unchanged.
8. **Data model**: `opportunities.steps` is `{heading, items}` and the cards carry a library `photo` instead of a path; `data-model.md` updated to match.

## Phase 3: Home (US2, 2026-11-27)

### What was built

Home in deck order: hero, story ("Make the best farm the norm", four paragraphs with three photos between them), "Capital and nature" (paragraph and the seven labels as text, no icons), the three cards under the hidden heading "Your part in it", "Come and see it" (two photos; no map or El Tapir logo yet), the moving partner band, the closing ("Every good project starts with a conversation." with its Request a call button and collage), and the FAQ (four groups, 15 questions, native disclosures that open independently) with matching FAQPage structured data.

New components: `ui/Figure`, `ui/Disclosure`, `home/Story`, `home/CapitalNature`, `home/Visit`, `home/Faq`, `shared/PartnerBand`, `shared/Closing`; `lib/faq/faq-jsonld.ts`. The old word-strip styles were replaced by the partner band's; its keyframes are reused. The band's script is in `motion.ts` (`initPartnerBand`).

**Partner band behaviour**: still by default. It moves only when the visitor allows motion and the script has run; then a visible button reads "Pause"/"Play" (no `aria-pressed`). Hover or focus inside also stops it. Each partner is in the list once; the aria-hidden copy for the loop shows only while it moves.

### Tests

New: `tests/e2e/routes.spec.ts` (old URLs end at the new pages, no broken internal link, in-page anchors exist), `faq.spec.ts`, `partner-band.spec.ts` (motion allowed, reduced motion, no JavaScript), `copy-fidelity.spec.ts` (Home, menu, footer: every content string in the page's text), `tests/unit/faq-jsonld.test.ts`. `home-page.spec.ts` now checks the section order, the story's paragraph/photo rhythm, the labels, the visit photos and that working labels never show.

**Follow-up for Phase 6**: the anchor check in `routes.spec.ts` leaves out `/opportunities` for now, because its hero links to `#projects`, which only exists once the projects section is built (T068 should add it back).

### Verification

- `pnpm run verify` on the final tree (2026-11-27): **green**, exit 0. `astro check` 113 files, 0 errors, 0 warnings, 0 hints; `eslint` clean; Vitest 17 files, 261 tests passed; Playwright 491 passed, 1 skipped (touch-only card test in the desktop project), 0 failed.
- Browser at 1440 px and 390 px (full-page screenshots in `.playwright-mcp/p3-*`): sections in order, band moving with its button, no horizontal overflow (scrollWidth = clientWidth at both widths), no console errors.

### Notes

- A command of mine briefly ran Prettier over `motion.ts`, which had never been Prettier-formatted, and reformatted 128 lines. I restored the original file and re-applied only the band code (28 added lines), then reran the suite.
- Design for review: the closing line is the closing's heading (the label "Closing" is never shown); on phones the band shows one name at a time as it moves.

## Phase 4: Capital and Request a call (US1, 2026-12-01)

### What was built

- **Capital** in deck order: hero, the problem (on `--forest-deep`, no heading), the offer box (seven items, effort line in a lime bar), "Why you can trust it" with two photos, the promise, "Prefer land?" (`#prefer-land`, lands below the menu), three risk cards, "Why now", closing. New: `ui/StackBox`, `components/capital/*`.
- **Form engine** (replaces 005's contact form): `lib/forms/rules.ts` (fields, limits and codes for all five forms), `gate.ts` (`{ sends }`), `preselection.ts`, `time-zones.ts`; components `forms/FormShell`, `Field`, `ChoiceGroup`, `TimeZone`, `ContactForm`; script `scripts/forms.ts` (several forms per page, checkbox groups, conditional phone, detected time zone, in-place success).
- **Contact form** per FR-CON-001: Name, Email, interest (7), best times (days + parts of the day + time zone), "How you’d like to talk", phone (only with Phone/WhatsApp; CSS shows it even without JavaScript), notes with a counter. Content in `contact.json` (deck + approved wording).
- **Panel**: native `<dialog>` in every page's layout except `/contact` (`forms/Panel`, `forms/CallPanel`, `scripts/panels.ts`). Opens on Name, preselects per data-model §5, Esc and Close close it, focus returns to the button, smooth scrolling stops while it is open and the page doesn't shift sideways; full screen on phones. On `/contact` the buttons move focus to the form; `?interest=` preselects with JavaScript only.
- **Gate**: forms always shown. Closed (production today): `method="dialog"` without action, so a valid Send sends nothing anywhere, with or without JavaScript. Thanks and error pages are built only when the forms send.
- **Local dev** (research R6): `.env.development` removed; `scripts/ensure-dev-server.mjs` alone sets the test endpoint and preview flag. A plain `pnpm run dev` now behaves like the live site; a dev server running without the flag is restarted for the tests.

### Tests

- Removed (rewritten for the new form, FR-TEST6-004): `tests/e2e/contact-form{,-errors,-failure,-no-js,-privacy,-a11y}.spec.ts`, `contact-gate-production.spec.ts`, `tests/unit/contact-gate.test.ts`, `contact-validation.test.ts`; `support/contact-endpoint.ts` became `support/forms-endpoint.ts`.
- New: `forms-contact`, `forms-errors`, `forms-failure`, `forms-no-js`, `forms-privacy`, `forms-a11y`, `panels`, `forms-closed-production`, `capital-page`; unit `form-rules`, `form-gate`, `preselection`, `time-zones`; `contact-repository` rewritten; `deck-fidelity` now covers `contact.*` with the one approved exception (field 5's title); `copy-fidelity` covers Capital, `/contact` and the panel.

### Verification

- `pnpm run verify` (2026-12-01): **green**, exit 0. `astro check` 131 files, 0 errors, 0 warnings, 0 hints; `eslint` clean; Vitest 19 files, 269 tests passed; Playwright 550 passed, 1 skipped (touch-only card test in the desktop project), 0 failed.
- Browser: Capital at 1440 px (full page, reduced motion), the panel at 1440 px and 390 px (opens on Name, Remote Rancher preselected from Capital, zone detected, phone field with WhatsApp, no sideways shift, no console errors).

### Notes for review

- Without JavaScript the phone field is not required by the browser (HTML can't make a field conditionally required); the server checks it, as planned.
- Chromium reports some zones by older names (Asia/Calcutta); the list accepts both, and a zone missing from the list is added on the page.
- Tabbing past the panel's last control moves focus to the browser's own toolbar, never to the page behind (native modal behaviour).
- Radio buttons keep 005's square style (CLAUDE.md: square edges everywhere).

## Phase 5: Markets (US3, 2026-12-01)

### What was built

Markets in deck order: hero (headline and subline; no button), "What we supply" (five text tiles, none a link, no photos), "Already possible", "Why buy through us" (no team photo yet), "How ordering works" (four steps as an ordered list drawn as a timeline), closing ("Send us your specification. We’ll take it from there." and "Want to own the herd behind the beef?" with a Capital button). Both "Request a quote" buttons render nothing until the order page exists (FR-ORD-003, OQ-006-M3); `/markets/order` answers 404 and is not in the sitemap.

New: `ui/StepList` (timeline and side-by-side variants; Opportunities uses the second), `markets/Products`, `markets/Ordering`; `shared/Closing` takes an optional "next" line; the Capital text-section component is reused.

### Tests

New: `tests/e2e/markets-page.spec.ts`, `tests/unit/order.test.ts`; Markets added to `copy-fidelity.spec.ts`.

### Verification

- `pnpm run verify` (2026-12-01): **green**, exit 0. `astro check` 135 files, 0 errors, 0 warnings, 0 hints; `eslint` clean; Vitest 20 files, 271 tests passed; Playwright 566 passed, 1 skipped (touch-only card test in the desktop project), 0 failed.
- Browser: Markets at 1440 px, full page; no console errors.

### Notes for review

- With no button, the hero shows headline and subline only, and the closing shows its line and the Capital link.
- The hero's empty button row is still in the markup (an empty `div`); harmless, tidied in Phase 9 if wanted.

## Phase 6: Opportunities and "I'm in" (US4, 2026-12-07)

### What was built

- **Opportunities**, first part, in deck order: hero ("See the projects ↓" to `#projects`; the arrow is hidden from screen readers), "How it works" (three steps side by side, stacked on phones), "The projects" (five text cards with stable ids `project-<id>`, each with "I’m in", "No money, no commitment." and the counter line; "More ideas" as a closed fold with four ideas, no buttons, no donation link), "What early supporters get" (stacked box), "Why it’s more than an idea" (paragraph and photo). Gatherings, "Bring something" and the closing come in Phase 7.
- **"I'm in" panel**: one shared `<dialog>` (`forms/InterestPanel`, `forms/InterestForm`); each card's button sets the panel's title (the project name) and the hidden `projectId`. Opening another project after a registration shows the form again. Each button's accessible name is "I’m in – {project}" (content: `roadmap.button.name`, approved wording). Without JavaScript the buttons are hidden and each card holds its own form inside `<noscript>`.
- **Counter**: `lib/projects/counter.ts` (pure: threshold, parsing, URL) and `scripts/counter.ts` (one GET to `{endpoint}/counts` at page load, only when the forms send, 5 s limit, no credentials). "{n} people are in." from 10; "Be one of the first." below 10, on error, on timeout, without JavaScript, and while the gate is closed (no request at all).

### Fixes found on the way

1. **Form script inside `<noscript>`**: in dev, Astro places a component's script tag where that component first appears. On Opportunities the first form is a card's no-JS form, so the script landed inside `<noscript>` and never ran. The layout now loads `scripts/forms.ts`; the form shell no longer does.
2. **In-page links stopped short**: Astro's router jumped to the anchor natively before the smooth-scroll handler ran, which then measured from the moved position and scrolled back (to 83 px). The handler in `motion.ts` now runs in the capture phase, before the router, and passes the target's `scroll-margin-top` to Lenis, so "See the projects" and About's cycle links land just below the menu. Error-summary links are excluded, so they still move focus at once.
3. **Stale dev server**: after a content schema change the running dev server served the old shape (Opportunities stopped rendering at the first card). Restarting it fixed it; nothing in the code changed. Worth knowing when editing schemas locally.
4. The test mock now answers the counter's GET separately, so it isn't counted as a submission.

### Tests

New: `tests/e2e/opportunities-page.spec.ts`, `counter.spec.ts`, `interest-panel.spec.ts`, `tests/unit/counter.test.ts`; Opportunities added to `copy-fidelity.spec.ts` and back in the anchor check of `routes.spec.ts`; `forms-closed-production.spec.ts` checks that Opportunities requests no counts and that a registration sends nothing.

### Verification

- `pnpm run verify` on the final tree (2026-12-07): **green**, exit 0. `astro check` 143 files, 0 errors, 0 warnings, 0 hints; `eslint` clean; Vitest 21 files, 276 tests passed; Playwright 612 passed, 1 skipped (touch-only card test in the desktop project), 0 failed. One earlier full run had one failure in my new production test (it compared hosts before the page had a URL); fixed, then the full run above.
- Browser: Opportunities at 1440 px (full page, reduced motion); "See the projects" checked to land on the section.

## Phase 7: Gatherings, ideas, partnering (US5, 2026-12-07)

### What was built

The rest of Opportunities, in deck order after "Why it’s more than an idea":
- **Gatherings**: the paragraph (its "[TO COME: format and ticket price]" note not shown), no Villa Weiss photo yet, and "Apply for a seat", which opens its own panel (`forms/GatheringPanel`, `forms/GatheringForm`): Name, Email, "Which gathering" (Villa Weiss, April 2027 / Paraguay, October 2027), "What would you bring to the table? (one or two lines)" (required, up to 300 characters), "Apply", and the deck's thanks. Without JavaScript the form sits in the section instead.
- **Bring something**: four lines. "Let’s talk" (Partnering), "Offer your skills" (Something else) and the introducer's "Let’s talk" (Introducing someone) open the call panel with that interest preselected; the two "Let’s talk" buttons are named "Let’s talk – Partnering" and "Let’s talk – Introducing someone" for screen readers (content: `join.*.name`, approved wording). The idea line holds the idea box (`forms/IdeaForm`): one field with the visible label "Your idea", the deck's placeholder, "Send", and "Thanks! Every idea gets read." in place; no name or email.
- **Closing**: "Pick one. Click once. We’ll keep you posted." with "See the projects ↑". A closing without a photo collage no longer leaves a tall gap before its button.

### Tests

New: `tests/e2e/gathering-and-idea.spec.ts`. Extended: `panels.spec.ts` (the three preselections, the two distinct names), `opportunities-page.spec.ts` (full section order, closing, the six section titles), `copy-fidelity.spec.ts` (every remaining Opportunities string and the gathering and idea form text). The rules for these forms were already covered in `form-rules.test.ts` (Phase 4).

### Verification

- `pnpm run verify` on the final tree (2026-12-07): **green**, exit 0. `astro check` 148 files, 0 errors, 0 warnings, 0 hints; `eslint` clean; Vitest 21 files, 276 tests passed; Playwright 634 passed, 1 skipped (touch-only card test in the desktop project), 0 failed.
- Browser: the lower half of Opportunities at 1440 px (reduced motion). The page's one console error in dev is the counter's request to the reserved `.test` host the tests use; with the gate closed (production) no request is made (`forms-closed-production.spec.ts`).

### Notes for review

- The consent line "We use your details only to reply to you." also shows under the idea box, which asks for no details, because the spec puts it under every form (FR-FORM-003). It belongs to the open wording question for counsel (OQ-006-L1).

## Phase 8: About, Media kit, newsletter (US6, 2026-12-07)

### What was built

- **About**, in deck order: hero; the four chapters, each beside its photo (`about/Chapter`), with the founder's quote in chapter 2 as a `<figure>` with `<blockquote>` and `<figcaption>` in the script face (`about/Quote`), and the Amazon paragraph in chapter 3; "How it fits together" (`about/Cycle`): an ordered list of four links in reading order (Capital, Production → `/capital#prefer-land`, Markets, Education → `/opportunities#project-education`), drawn as a ring with Education in the middle from 992 px and a plain list below; "How we work" (reuses `capital/TextSection` instead of a new `about/Principles`, same markup); Team (the five names only: no roles or photos exist); "Who we work with" (the paragraph; the logo row stays hidden until logo files exist); "Words we use" (a fold, closed at load, six terms as a `<dl>`); closing with "Request a call".
- **Media kit**: headline, the paragraph ("contact form" is a text link that opens the call panel with Press preselected, `ui/ActionLink`), and the 50-word introduction in a box labelled "Short introduction". No download links: no files exist yet.
- **Newsletter** (`forms/NewsletterForm`) in the footer of every page, under "News from the ranch, a few times a year.": a visible "Email" label, "Subscribe", and the deck's thanks in place. Named "Newsletter" for assistive technology.
- **Landing at an anchor from another page**: `motion.ts` now applies the target's `scroll-margin-top` when a page opens at `#…`, so the cycle's Production and Education links land below the menu.

### Fixes found on the way

1. Every page now has a second form (the newsletter), so a few older tests that looked up "the" summary, failure or success message are scoped to the contact form. No assertion changed.
2. The Media kit's "Short introduction" label first sat in the side column, above the paragraph; it now heads the introduction box it names.

### Tests

New: `tests/e2e/about-page.spec.ts`, `media-page.spec.ts`, `newsletter.spec.ts`. Extended: `copy-fidelity.spec.ts` (About, Media kit, 404, footer newsletter), `forms-closed-production.spec.ts` (the newsletter sends nothing while the gate is closed). The newsletter rule was already in `form-rules.test.ts`.

### Verification

- `pnpm run verify` on the final tree (2026-12-07): **green**, exit 0. `astro check` 156 files, 0 errors, 0 warnings, 0 hints; `eslint` clean; Vitest 21 files, 276 tests passed; Playwright 677 passed, 1 skipped (touch-only card test in the desktop project), 0 failed.
- Browser: About at 1440 px (full page; all four chapter photos load when scrolled to) and at 390 px (the cycle is a plain list in order; no horizontal overflow); the Media kit at 1440 and 390 px.

## Phase 9: Polish and cross-cutting (2026-12-07)

### Tests (T086–T088)

- `photo-slots.spec.ts`: every page shows exactly the photos of the approved table (research R13), by section and in order, and no page shows two copies of one picture. `photo-delivery` (AVIF/WebP, sizes, identical layout without photos) and `photo-forced-colors` now cover every page.
- New `absent-assets.spec.ts`: no image without a source, empty figure, empty list, link without a target, download link, map or logo row, and none of the deck's bracket notes, on every page. (The hidden error summaries are skipped; About's "Education, coming soon," is deck copy.)
- New `axe-pages.spec.ts`: axe (WCAG 2.2 AA) finds nothing on all ten pages at 390 and 1440 px, nor with each of the three panels open, nor on a form showing its errors.
- `reduced-motion`: the hero doesn't drift on any page, and no animation runs once a page has settled. `analytics`: on every page no cookie, no storage, and no host other than the site and Plausible (the dev preview's reserved `.test` endpoint excepted).
- `seo-meta`, `crawler-files`, `responsive-qa` and `image-alt-text` already covered every new page (Phase 2).

### Removed code (T089)

Styles nothing uses any more: the old list rows (`.rows*`), the cross-link band (`.xlink*`), `.h1--xl`, `.serif`, `.cards--2`, `.card__tag`, `.card--glass`. Kept, although a text search looks unused: `.steps--timeline` / `.steps--line`, `.btn--paper`, `.cycle__part--N` and `.c1`–`.c3` (class names built in code), the `strip` keyframes (partner band) and `MetricValue.astro` (AGENTS.md rule, OQ-006-G3). `public/images/` untouched.

### Design audit (T090, web-design-guidelines)

Pass: no `transition: all` (the extractor's "all" is the zero-length default), outlines always replaced (one global 2px lime `:focus-visible`), spellcheck off and `autocomplete` set on email fields, labels on every control, panels contain scroll, `touch-action: manipulation` on cards and choices, balanced heading wrap, explicit image sizes, theme-color matches the forest.
Fixed: `color-scheme: dark` on `:root`, so native scrollbars, the time-zone dropdown list and autofill stay dark.
Not applied, needs copy or a decision: Title Case headings and buttons, and placeholders ending in "…" (the deck's wording wins); unsaved-changes warning when a panel closes (the panel keeps what was typed instead).

### Taste pass (T091)

`/taste` on `/`, `/capital` and `/about`: every value is within the CLAUDE.md tokens; nothing to fix. Proposed, not applied:
- `orbolo-localhost.md` regenerated: `/private/tmp/claude-501/-Users-vsmbatyan-Repositories-claude-webs-orbolo/490d1142-628b-4d54-862b-06dac9e9aef8/scratchpad/taste/orbolo-localhost.md` (diff: `/private/tmp/claude-501/-Users-vsmbatyan-Repositories-claude-webs-orbolo/490d1142-628b-4d54-862b-06dac9e9aef8/scratchpad/taste/orbolo-localhost.md.diff`). New type roles (step numbers, project names, the founder quote, the cycle), `h1--xl` and the word strip gone, and a fourth principle, "An empty slot stays text", in place of "Big signposts, small print".
- `CLAUDE.md`: `/private/tmp/claude-501/-Users-vsmbatyan-Repositories-claude-webs-orbolo/490d1142-628b-4d54-862b-06dac9e9aef8/scratchpad/taste/CLAUDE.md.diff`. New date, `color-scheme: dark`, the "no stock filler" directive, the new shells.

### Walkthrough (T092, quickstart 1–14)

| # | Result |
|---|---|
| 1 | Covered by `copy-fidelity` (e2e) and `deck-fidelity` (unit, the 25 titles) |
| 2 | `nav-bar`, `choice-card-navigation`, `footer-and-legal`, `about-page` (cycle links land below the menu) |
| 3 | `routes`, `locales-production` |
| 4–7 | `panels`, `forms-contact`, `forms-errors`, `forms-a11y` |
| 8 | `interest-panel`, `gathering-and-idea`, `newsletter`, `forms-closed-production` |
| 9 | `faq` (independent folds; closed answers are in the page). Finding a word inside a closed answer with the browser's own search can't be automated: Chromium opens the fold; Safari and Firefox are to check by hand. |
| 10 | `partner-band`, `reduced-motion` |
| 11 | `forms-no-js`, `opportunities-page`, `gathering-and-idea`, `counter` (no JavaScript) |
| 12 | `analytics`, `forms-privacy`, `forms-closed-production` |
| 13 | Lighthouse 13.7, mobile, on the production build: Home, Capital, Markets, Opportunities, About each **100** for performance, accessibility, best practices and SEO (LCP 0.8–0.9 s, CLS 0, TBT 0–10 ms). Measured on localhost, so the network is simulated. |
| 14 | By keyboard only, the Capital panel is filled and validated in 53 keystrokes (24 typed characters, 16 tab stops). The 2-minute target (SC-003) needs a person with a stopwatch: left for Vaz. |

### README and AGENTS.md (T093)

Proposed as diffs, not applied: `/private/tmp/claude-501/-Users-vsmbatyan-Repositories-claude-webs-orbolo/490d1142-628b-4d54-862b-06dac9e9aef8/scratchpad/proposals/README.md.diff`, `/private/tmp/claude-501/-Users-vsmbatyan-Repositories-claude-webs-orbolo/490d1142-628b-4d54-862b-06dac9e9aef8/scratchpad/proposals/AGENTS.md.diff` (routes and map, `ui.ts` gone, English first with the Spanish slot, "show text, hide only assets", retired wording rules, the form gate and its flag).

### Tests removed or rewritten in 006 (FR-TEST6-004), all phases

- Removed: `as-is-freeze`, `content-compliance` + `approved-exceptions.ts`, `invest-page`, `beef-page`, `land-page`, `hidden-sections-config-driven` (e2e); `invest-`, `beef-`, `land-`, `ranches-`, `path-repository` (unit). See Phase 2.
- Rewritten for the new forms: `contact-form{,-errors,-failure,-no-js,-privacy,-a11y}` → `forms-{contact,errors,failure,no-js,privacy,a11y}`; `contact-gate-production` → `forms-closed-production`; unit `contact-gate`, `contact-validation` → `form-gate`, `form-rules`; `support/contact-endpoint.ts` → `support/forms-endpoint.ts`. See Phase 4.
- Renamed: `path-card-*` → `choice-card-*`, `path-grid-responsive` → `choice-grid-responsive`, `home-hero-cards` → `home-page`.
- Narrowed in Phase 8, no assertion changed: four lookups now name the contact form, since every page also has the newsletter form.

### Verification (T094)

`pnpm run verify` on the final tree (2026-12-07): **green**, exit 0. `astro check` 156 files, 0 errors, 0 warnings, 0 hints; `eslint` clean; Vitest 21 files, 276 tests passed; Playwright 807 passed, 1 skipped (touch-only card test in the desktop project), 0 failed.

### Left undone

- Hand checks for Vaz: the 2-minute keyboard run (quickstart 14), browser search inside closed FAQ answers in Safari and Firefox (9), and reading the site beside the deck (SC-011).
- Waiting, as listed in tasks.md: order form, host 301 rules, Spanish pages, legal texts, opening the gate, no-JS result pages for the small forms, unsubscribe, server.
- For review: the consent line under the idea box (OQ-006-L1); "How we work" reuses `capital/TextSection` (Phase 8); the proposals above.
