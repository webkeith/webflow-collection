# Changelog

## v2.4.0 (2026-12-04)
- **Webflow Interactions with GSAP (IX3).** Every block that animates now also has interaction definitions for the Webflow MCP `data_interactions_tool`, built to Webflow's authoring guide: 69 definitions across 54 blocks (hover, click toggles, scroll reveals).
  - Block preview: **1. Copy block without classic** and **2. Copy interaction definitions**. Template page: **Copy GSAP interactions**.
  - Targets are class names scoped to the trigger, so the definitions work on any site the block is pasted into.
  - The build checks every definition against the guide's rules.
  - The five marquees stay classic: the guide documents no repeat setting for a timeline.
- Classic interactions in **Copy to Webflow** are unchanged. See `WEBFLOW_MCP_INTERACTIONS.md`.

## v2.3.0 (2026-12-04)
- **Paste from clipboard.** Ctrl/Cmd + V now accepts a component copied in Webflow format outside this library (another component library, or the Webflow Designer). It reads the `application/json` clipboard type, or the same JSON carried as plain text.
  - In the Page builder it lands after the selected block, or at the end. On any other screen it is added to the end of the page, with a link to the Page builder.
  - The component is drawn from its own payload: element hierarchy, text, classes, combo classes, breakpoint and hover styles. Click any text to edit it; edits are saved and go out with **Copy page to Webflow**.
  - Webflow widgets (navbar, tabs, slider, forms) are drawn without their behaviour and paste back into Webflow unchanged. Interactions are kept in the payload but do not play in the preview. Scripts inside pasted embeds never run here.
  - Clear messages when the clipboard holds text, other JSON, a file, an empty component, or nothing the browser will pass on. Safari does not pass component data between sites; use Chrome, Edge or Firefox.
- Pasting library blocks works as before.

## v2.2.0 (2026-12-03)
- **Motion now pastes as native Webflow interactions instead of scripts and CSS animations.** After pasting, these appear in the Designer's Interactions panel as element triggers and can be edited there:
  - Marquees and the announcement ticker (5 blocks): a looping scroll-into-view interaction replaces the CSS keyframe animation and the pause-button script.
  - Navbars (9 blocks): the mobile menu button and every dropdown are click interactions (Hide/Show, plus a chevron rotation). The navbar script is no longer pasted.
  - Hero entrances (6 blocks): a scroll-into-view interaction replaces the CSS entrance animation.
  - Accordions: already interactions; their helper script is no longer pasted.
- The matching CSS (keyframes, `animation` rules, `.is-open` and `[aria-expanded]` rules) is left out of Global styles so nothing runs twice. Paste Global styles again in projects that already have it.
- New interaction step `display` and spec type `marquee` in `meta.json`; targets can use `"scope": "SIBLINGS"` or `"ALL"`.
- Paste checks 13 and 14 cover Hide/Show on a sibling and the looping move.
- Not converted, because they are widgets with logic rather than animation: tabs, sliders, the lightbox, load more, filters, search, the consent dialog and the 3D viewer keep their embed. Lantern's shadow-on-scroll needs a page trigger, which Webflow does not paste between sites, so it is not included.
- Library previews and Copy HTML still use the small scripts, since Webflow's interaction engine only runs inside Webflow.

## v2.1.1 (2026-12-03)
- **Fixed previews showing the app with a 404 on Vercel.** Vercel serves every `.html` file of a static export without its extension, so the preview iframes requested addresses that did not exist and got the 404 page. Previews are now generated as `.htm`, which is served the same way by Vercel, `npm run dev` and `npm run start`.
- **Templates are back** as complete pages: cards preview the composed page, each template opens at `/templates/<slug>` with **Copy full page**, **Edit in Page builder**, the Interactive / Static switch and the section dropdown. Blocks stays the home page; a block's preview links to its template.

## v2.1.0 (2026-12-03)
- **Blocks is the home page and shows only blocks**: a gallery of block thumbnails, with categories in the sidebar and style and search filters. Clicking a block opens its full, live preview with the copy actions, the Interactive / Static switch, preview widths and previous/next.
- **Templates** now shows "Coming soon". Template pages, Copy full page and the sections dropdown are removed; the `page` lists in `meta.json` are kept for when it returns.

## v2.0.1 (2026-12-03)
- A template's full page is now a composed page (navigation, hero, sections, footer) listed in `page` in its `meta.json`, not every block in the template. The preview, **Copy full page** and **Edit in Page builder** use exactly those sections. Extra blocks stay in the dropdown under "More blocks in this template" and on the Blocks page.
- Fixed script paths on Windows and in folders with spaces.

## v2.0.0 (2026-12-03)
- **Rebuilt as a Next.js app** (App Router, static export) with Tailwind CSS and shadcn/ui. Python, `build.py`, `requirements.txt` and the single-file dashboard are gone; setup is `npm install` and `npm run dev`.
- **Engine ported to TypeScript** (`engine/webflow.ts`, `engine/images.ts`). Checked against the Python engine before it was removed: all 732 comparisons matched (every block in both versions, preview HTML, global styles, paste tests).
- **Templates are plain files.** The `generate.py` scripts are retired; edit `templates/<slug>/index.html`, `style.css` and `meta.json` directly.
- **Template pages**: each template can be previewed and copied as a complete page, and its sections are available in a dropdown on the same page, with previous/next stepping and a link per section (`/templates/<slug>?block=<key>`).
- **Blocks page** with template, category and search filters in the URL.
- New navigation (sidebar on desktop, sheet on mobile), dark theme, and the Page view renamed **Page builder**.
- Kept: Interactive / Static switch, Page builder (paste, reorder, duplicate, merge, download, import), Images, Paste checks, Copy HTML, Download JSON, Ctrl/Cmd + C and V. Saved browser state from the old dashboard carries over.
- Removed: the GitHub Pages workflow (the app expects to be served from the domain root; deploy with Vercel).

## v1.14.0 (2026-12-03)
- The library is organised into **Full pages** and **All blocks**. Full pages has one card per template with a scrollable page preview, **Copy full page** (every section in page order as one paste, classes de-duplicated, fresh ids), the Interactive / Static switch, **Copy Global styles**, **Edit in Page view** and **Browse its blocks**. Templates without their own navbar or footer are labelled "Section set".
- Sidebar: Library (Full pages, All blocks), Blocks by category, Tools.

## v1.13.0 (2026-12-03)
- All template images now use the shared placeholders in `images/`: `blog-1` to `blog-6` for blog blocks, `featured-image-1` to `featured-image-3` for every other photo and avatar, `dark-background` for full-bleed backgrounds under an overlay and `light-background` for the rest. Logos and the 3D tumbler fallback are unchanged.
- `engine/images.py` assigns them centrally when a template loads, so generators and future templates need no changes. Alt text that described an old photo is replaced with the new image's alt.
- Image registry reduced to the 11 placeholders plus `placeholder`, logos and `tumbler-placeholder`. The eight older `.jpg` photos and the pending photo slots are no longer referenced.

## v1.12.1 (2026-12-03)
- Dashboard design pass: selected blocks use an accent rail instead of an oversized outline; the Interactions switch reads **Interactive / Static** with a note that describes the current choice; Page instances use the same switch and group their actions; the Page intro is one line with collapsible steps; clipboard line, empty state and mobile layout of block actions tidied. Global blocks no longer offer Add to page.

## v1.12.0 (2026-12-03)
- **Interactions: On / Static** switch on every block card and every Page instance. It drives the preview, Copy to Webflow, Copy HTML, Download JSON and Add to page, and replaces "Copy without interactions". The choice is saved per block in the browser and stored on each Page instance (reload, duplicate, copy/paste, download/import).
- **Static version** of every block, generated by the engine: no Webflow interaction data, no scripts, no animation, transition or hover motion, interactive-only controls and widget ARIA removed. Class names and styles are the same as the interactive version; a small scoped style embed (`[data-interactions="off"]`) carries the differences. Per-block tweaks live in `meta.json` under `static` (`remove`, `css`).
- **Accordions** (faq1-5, feature11): the question is now a keyboard-operable button inside its heading with `aria-expanded` and `aria-controls`; Enter and Space toggle; clicks inside an open answer no longer collapse it; if Webflow's interaction is missing the script opens and closes the panels itself. Generated from the block's click interaction by `engine/behaviors/accordion.js`.
- **Marquees** (logo1, feature14, testimonial3, header5, navbar2 ticker): pause/play button for keyboard and touch, pause while focus is inside, nothing added under reduced motion. `engine/behaviors/marquee.js`, enabled with `behaviors` in `meta.json`.
- **Navbars**: current-page link style (`w--current` and `aria-current="page"`) in each template's Global styles.

## v1.11.0 (2026-12-03)
- **Page view** (Tools sidebar): select a block, copy it (button or Ctrl/Cmd + C) and paste it onto an ordered page (Ctrl/Cmd + V or Paste block). Each paste gets new element and interaction ids; classes, breakpoint styles and interactions are kept. Move, duplicate, copy and remove instances; the page is saved in the browser and can be downloaded and imported as JSON.
- **Copy page to Webflow** merges every instance into one paste: classes de-duplicated by name, repeated class interactions merged, name clashes between templates reported.
- Interaction parts that point outside a pasted block (missing class, missing element, page triggers) are skipped and listed on the instance instead of breaking the paste.
- Block cards are selectable (click or focus) and have an **Add to page** action.

## v1.10.0 (2026-12-03)
- New template **Cantina** (`cantina`): 7 new blocks from six vatostacosforever.com pages (navbar7, header14, layout19, gallery1, menu1, gallery2, blog7). Photo slider, lightbox and load-more scripts; scroll reveals, hover zoom and arrow nudge verified on the Webflow runtime. Client-First audit: 0 issues. New **Gallery** and **Menu** categories.
- Image registry: `taco-platter`, `catering-spread`, `grill-cook`, `event-guests`, `salsa-bar`, `celebration-table` slots with prompts.
- `vercel.json` and the Pages workflow build the Cantina generator.

## v1.9.0 (2026-12-02)
- New template **Vessel** (`vessel`): product landing page with a scroll-driven Three.js hero (product1) where a placeholder tumbler rotates in 3D and travels from the hero into the detail section. Plus navbar6, feature19, cta5 and footer6. Placeholder image `tumbler-placeholder` for the Designer and fallbacks. Client-First structure audited (0 issues).
- `tools/client_first_audit.py`: checks a template's section structure, naming, utility stacking and utility CSS.

## v1.8.0 (2026-12-02)
- New template **Meridian** (`meridian`): 7 new blocks from three sacaa.cc pages (navbar5, header12, header13, layout18, feature18, event1, footer5). Scroll reveals, hover zoom and arrow nudges verified on the Webflow runtime. New **Events** category.
- Image registry: `business-networking`, `conference-stage` slots with prompts.

## v1.7.0 (2026-11-30)
- New template **Tradewind** (`tradewind`): 7 new blocks from seaairglobal.com home and ocean-services pages (header11, layout16, feature14, feature15, testimonial5, feature17, layout17). Footer and patterns already in the library were not rebuilt. Hover nudge, hover zoom and scroll reveal verified on the Webflow runtime; slider and terms-tabs scripts.
- Image registry: `container-ship`, `port-containers`, `air-cargo` slots with prompts.

## v1.6.0 (2026-11-30)
- The two client templates are now generic: `csw-redesign` → **Dusk** (`dusk`), `csw-client-first` → **Lantern** (`lantern`). All copy replaced with placeholders, all client images replaced with library images, client links pointed to `#`, and topic-specific classes and keys renamed (hope → topics, truth → cards, jesus → statement, lumen → spotlight, testimonies → interlude).
- Image registry: `logo-dark` and `logo-light` placeholder wordmarks (SVG, ready).

## v1.5.0 (2026-11-30)
- New template **Keystone** (`keystone`): 12 blocks from ascendlending.net home and loan-officer directory (navbar4, header9–10, layout14–15, feature12–13, testimonial4, cta4, blog6, team1, footer4). Hover zoom, scroll reveal, arrow nudge and text-roll button verified on the Webflow runtime; directory filter and carousel scripts.
- Image registry: `home-exterior`, `family-home` slots with prompts.
- `vercel.json` and the Pages workflow build the Keystone generator.
- Template names shortened to one word: Clearance, Altitude, Linehaul. Slug `saas-b2b` renamed to `clearance`, so copied JSON files are now `clearance-*.json`.

## v1.4.0 (2026-11-30)
- New template **Linehaul, Logistics & freight** (`linehaul`): 11 blocks from three chartertransport.com pages (navbar3, header7–8, feature11, layout10–13, faq5, consent1, footer3). +/− expand interactions, hover zoom and scroll reveal verified on the Webflow runtime. Accessible pager script and cookie-consent UI. New **Utility** category.
- Image registry: `truck-highway`, `warehouse-dock`, `freight-loading` slots with prompts.
- `vercel.json` builds the Linehaul generator.

## v1.3.0 (2026-11-30)
- New template **Altitude, Medical & emergency services** (`altitude`): 24 blocks from an angelmedflight.com structure audit (navbar2, header5–6, cta2–3, feature9–10, process4, layout4–9, stats3, testimonial3, faq4, logo3, contact4–6, blog4–5, footer2). Accordion, scroll reveals, hover nudge and hover zoom verified on the Webflow runtime. Accessible tabs and callback popup scripts.
- Image registry: four new slots (`medical-crew`, `aircraft-exterior`, `patient-care`, `city-skyline`) with generation prompts.
- Added `vercel.json` and `VERCEL_GUIDE.md`.

## v1.2.0 (2026-11-27)
- `saas-b2b` renamed **Clearance** (slug unchanged). Added 26 blocks from a full-site audit: header3–4, process3, feature5–8, stats2, testimonial2, logo2, pricing2–5, faq1–3, contact2–3, cta1, blog2–3, signup3, table1, compare1, directory1. New **FAQ** category. Accordion, scroll-reveal and hover-zoom interactions verified on the Webflow runtime.
- Engine: an icon span whose only text is inside its SVG now pastes as an icon embed.

## v1.1.0 (2026-11-27)
- Added six SaaS / B2B blocks from the Small Business page: `header2`, `feature4`, `stats1`, `process2` (with scroll reveal), `layout3`, `signup2`. Added a new **Stats** category.
- The default placeholder is now `placeholder.svg`; PNG and WebP copies are kept.
- Combo classes now paste as proper chains (base class, then each combo nested under the previous one), so every class shows in the Style Selector.
- Classic interactions use Webflow's id format (`e-N`, `a-N`) and full class chains, and are validated at build time.
- Paste checks: added T10 (click), T11 (scroll into view) and T12 (multi-class combos), plus an interaction calibration step.
- Redesigned the dashboard: calm botanical UI, separate views, true-width scaled previews.
- Added `GIT_GUIDE.md`, `.gitignore`, `requirements.txt` and a GitHub Pages workflow.

## v1.0.0
- Block library engine, three templates (saas-b2b, csw-redesign, csw-client-first), image registry with Figma-generated photos, Images panel.
