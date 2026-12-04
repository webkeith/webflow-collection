# Block library: Client-First sections for Webflow

A copy-paste section library for Webflow, built with Next.js, Tailwind CSS and shadcn/ui. Open a template to copy it as a complete page, or pick single sections from its dropdown, preview them at desktop, tablet and mobile widths, and paste them into the Webflow Designer.

**Client-First supported.** Every block follows [Finsweet Client-First](https://finsweet.com/client-first) naming and structure (`section_[name]` > `padding-global` > `container` > `padding-section` > `[name]_component`, utility classes, combo classes for variants).

## Quick start

Requires Node.js 20 or newer.

```
npm install
npm run dev
```

Open http://localhost:3000. `npm run dev` first builds the library data from `templates/`, then starts Next.js.

| Command | What it does |
|---|---|
| `npm run dev` | Build the library data, start the dev server |
| `npm run build` | Build the library data and a static site in `out/` |
| `npm run start` | Serve `out/` locally |
| `npm run library` | Rebuild only the library data (after editing a template while the dev server runs) |
| `npm run audit:client-first -- cantina` | Client-First audit for one template |
| `npm run typecheck` | TypeScript check |

## Using the app

- **Blocks** (home): a gallery of every block. The sidebar lists the categories; the toolbar filters by style and search. Click a block to open its full preview, where you can try it, switch between interactive and static, change the preview width, and use **Copy to Webflow**, **Add to page**, **Copy HTML** and **Download JSON**. The arrows step through the filtered list, and Ctrl/Cmd + C copies the open block. Each preview has its own link, for example `/?block=cantina-menu1`.
- **Paste from clipboard**: copy a component for Webflow in another component library or in the Designer, then press Ctrl/Cmd + V in the app. It is added to the Page builder with its elements, text, classes and styles, and its text can be edited in place. Use Chrome, Edge or Firefox.
- **Interactions with GSAP**: blocks that animate also offer definitions for Webflow's newer interactions, applied through the Webflow MCP. See `WEBFLOW_MCP_INTERACTIONS.md`.
- **Templates**: each template is one complete page, in the order listed in `page` in its `meta.json`. Open it to preview the whole page, **Copy full page** in one paste, or pick a single section from the dropdown. **Edit in Page builder** loads all its sections for reordering.
- **Page builder**: paste blocks (Ctrl/Cmd + V), reorder, duplicate, switch each between interactive and static, then **Copy page to Webflow**. Every paste gets new element and interaction ids. Pages are saved in the browser and can be downloaded and imported as JSON.
- **Images**: paste the Webflow asset URL for each image so copied blocks point at your hosted files.
- **Paste checks**: clipboard inspector, twelve small paste tests, and calibration against a block copied from the Designer.

Each block belongs to a style (Clearance, Altitude and so on, one folder in `templates/`). Paste that style's **Global styles** block once per project before its other blocks. Use Chrome or Edge.

### Interactive or Static

| | Interactive (default) | Static |
|---|---|---|
| Webflow interactions (hover, click, scroll) | Included | Removed |
| Scripts (navbar, tabs, sliders, lightbox, filters, accordion and marquee helpers) | Included | Removed |
| CSS animation, transitions, hover motion | As designed | Off |
| Interactive-only controls (arrows, tab lists, menu button, pause button, +/- icons) | Shown | Removed |
| Link and button hover colours, focus rings, forms | Kept | Kept |

Both versions use the same classes. A static block carries one small style embed scoped to `[data-interactions="off"]`.

## Project layout

```
app/                  Next.js routes (blocks at /, templates, page-builder, images, checks)
components/           App components; components/ui holds the shadcn/ui components
lib/                  Client logic: clipboard, page merging, saved state
engine/               Converts template HTML + CSS into Webflow clipboard data
  webflow.ts          Class, breakpoint, interaction and static-version generation
  images.ts           Which placeholder image each slot uses
  behaviors/          Scripts added to interactive blocks (accordion, marquee)
scripts/              build-library.ts (data build), client-first-audit.ts
templates/<slug>/     index.html, style.css, meta.json, nav.js: the source of each template
images/ + images.json Placeholder images and their registry
```

`npm run library` writes generated files to `public/data`, `public/preview`, `public/images` and `lib/generated`. They are ignored by Git and rebuilt on every build.

## Editing templates

Each template is plain files: edit `templates/<slug>/index.html` and `style.css`, and list blocks in `meta.json` (`key`, `selector`, `name`, `category`, `desc`, optional `ix`, `behaviors`, `static`, `nav`). Run `npm run library` and refresh.

- A block appears in Blocks as soon as it is in `meta.json`. The `page` list in `meta.json` is the ordered set of block keys that make up the template's full page.
- Motion is declared in `ix` in `meta.json` and pasted as native Webflow interactions: `hover`, `hover-zoom`, `click`, `scroll-into-view` and `marquee` (looping), with steps `opacity`, `move`, `scale`, `rotate`, `size` and `display`. Scripts in `engine/behaviors` and `nav.js` run only in the library preview and Copy HTML; they are not part of what is pasted into Webflow.
- Previews are generated as `.htm` files on purpose: Vercel serves every `.html` file of a static export without its extension, so `.html` preview addresses return 404 there.
- `ix` entries generate classic Webflow interactions: `hover`, `hover-zoom`, `click`, `scroll-into-view`.
- `behaviors` adds scripts, for example `{"type": "marquee", "host": ".x_marquee", "track": ".x_track"}`. Accordion behaviour is added automatically to blocks with a `click` interaction.
- `static` tunes the static version: `{"remove": ["class"], "css": ["& .class { ... }"]}` (`&` is the block root).
- Images use `src="lib-image:<key>"`; `engine/images.ts` assigns the shared placeholders.

**Styles in this version** (one folder each in `templates/`)

| Template | Blocks | Source |
|---|---|---|
| Clearance (`clearance`), SaaS / B2B services | Global + 47 | Section patterns from 3rddegreescreening.com (homepage and Small Business page), rebuilt as a neutral wireframe with placeholder copy and library images. See `templates/clearance/ANALYSIS.md`. |
| Altitude (`altitude`), medical & emergency services | Global + 24 | Section patterns from angelmedflight.com, rebuilt with original colours, placeholder copy and library images. See `templates/altitude/ANALYSIS.md`. |
| Linehaul (`linehaul`), logistics & freight | Global + 11 | Section patterns from three chartertransport.com pages (home, coast-to-coast, service areas), rebuilt with original colours and placeholder copy. See `templates/linehaul/ANALYSIS.md`. |
| Keystone (`keystone`), mortgage & lending | Global + 12 | Section patterns from two ascendlending.net pages (home, loan-officer directory), rebuilt with original colours and placeholder copy. Uses Linehaul's consent1. See `templates/keystone/ANALYSIS.md`. |
| Tradewind (`tradewind`), freight forwarding | Global + 7 | New patterns only from two seaairglobal.com pages: video hero, text intro, value marquee, service cards, quote slider, offering cards, terms tabs. Pair with library navbar/footer/stats/blog/FAQ blocks. See `templates/tradewind/ANALYSIS.md`. |
| Meridian (`meridian`), chambers, associations & events | Global + 7 | New patterns only from three sacaa.cc pages: utility-bar navbar, hero with numbered pills, regions, engage bento, events hero, event cards, footer with link cards. Pair with library feature, CTA, form and FAQ blocks. See `templates/meridian/ANALYSIS.md`. |
| Vessel (`vessel`), product landing page | Global + 5 | Scroll-driven Three.js product hero (tumbler travels from hero to detail section, colour swatches), stat cards, buy band, shop navbar and footer. See `templates/vessel/NOTES.md`. |
| Cantina (`cantina`), food, catering & events | Global + 7 | New patterns only from six vatostacosforever.com pages: phone and social navbar with locations dropdown, hero between two tilted photos, intro with round photo strip, photo slider, catering menu price list, photo mosaic with lightbox, dated blog index. Pair with library logo, review, service and footer blocks. See `templates/cantina/ANALYSIS.md`. |
| Dusk (`dusk`), editorial nonprofit / community | Global + 11 | Cinematic hero, sticky-header path list, link pills, topic cards, statement, spotlight, interlude, blog and CTA. Placeholder copy and library images. |
| Lantern (`lantern`), warm community homepage | Global + 11 | Split hero, photo path cards, link pills, spotlight, square topic cards, interlude, statement, blog and CTA. Placeholder copy and library images. |


## Deployment

Vercel detects Next.js; no settings are needed. See `VERCEL_GUIDE.md`. The site is a static export, so `out/` can be hosted anywhere that serves it from the domain root.

## How the engine was checked

The TypeScript engine replaced an earlier Python one. Before the Python code was removed, both were run over every block and compared: block data (interactive and static), preview HTML, global styles and the paste tests matched on all 732 comparisons. Pasting into the real Webflow Designer is still the final check; use the Paste checks page if something does not appear.
