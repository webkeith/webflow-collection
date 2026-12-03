# Linehaul: Logistics & freight

Section patterns from chartertransport.com, SCOPE = pages, fetched 30 Nov 2026 (structure only).
- **No source content:** no copy, photos, icons or brand colours were used. The asphalt and signal-amber palette, Archivo font, icons and placeholder copy are original.
- **Images:** library keys `truck-highway`, `warehouse-dock`, `freight-loading` (prompts in `images.json`, status pending) and `feature-laptop`.

## Pages
| URL | Status | Sections taken | Skipped |
|---|---|---|---|
| `/` | 200 | Hero, solutions + expandable cards, services slider, transit zones, FAQ | None |
| `/coast-to-coast` | 200 | Page header, service split | None |
| `/services-areas` | 200 | Page header; map (inferred) | Main content not in the fetched text |

Shared: cookie banner + preference center, skip link, navbar, footer with newsletter.
Out-of-scope pages seen in the nav (not fetched): services, transportation management, solutions, about, our people, values, 3PL integration, tracking, contact, join us, privacy.

## Section inventory → blocks
| Section | Page(s) | Block | Notes |
|---|---|---|---|
| Navbar: dropdowns, login link, quote button | All | navbar3 | Pattern of navbar1, rebuilt |
| Text-heavy hero | `/` | header7 | Background media unverified |
| Intro + expandable image cards (−/+) | `/` | feature11 | |
| Numbered services slider | `/` | layout10 | |
| Transit-time zones with numbered pager | `/` | layout11 | `is-grid` option shows all zones |
| FAQ (−/+) | `/` | faq5 | Pattern of faq1/faq4, rebuilt |
| Page header (label + title + notice) | `/coast-to-coast`, `/services-areas` | header8 | Pattern of header3, rebuilt |
| Split content + bullets + quote button + photo | `/coast-to-coast` | layout12 | Pattern of layout7, rebuilt |
| Service-area map + legend | `/services-areas` | layout13 | Inferred: content not observed |
| Cookie banner + preference center | All | consent1 | New Utility category |
| Footer + newsletter | All | footer3 | |

## Interaction report
**Native Classic interactions (verified on Webflow's IX2 runtime, 8/8):**
- feature11 and faq5:
  - collapsed on load, with the "+" icon shown
  - click opens one item and swaps the icon to "−" (350ms)
  - second click closes it
- feature11 image zooms on hover (1.04).
- layout11 zones fade up on scroll.

**Script / CSS fallback (tested):**
- **Dropdowns and mobile menu:** `nav.js` (Escape closes, focus returns).
- **Pagers:** the layout10 and layout11 pagers share one script.
  - ARIA tabs with arrow keys; prev/next buttons wrap around.
  - Every slide shows if the script is missing.
- **Cookie consent (`consent1`):**
  - banner and dialog with focus trap; Escape closes
  - choice saved in localStorage and remembered on reload
  - fires a `consentchange` event; the footer link reopens it
  - shows inline if the script is missing
- **Hero:** CSS rise-in on load (reduced-motion safe).
- **Map tiles:** CSS hover.

**Manual in Webflow:**
- Real consent compliance: blocking scripts until consent, regional rules. Use Finsweet Cookie Consent or a CMP; `consent1` provides the UI and the event.
- Background video, if the hero uses one.
- An SVG map in place of the tile map.
- The external quote and login links.

## Unverified
- **Interactions:** no browser check, so these weren't observed:
  - hero background (image or video)
  - whether the services slider autoplays
  - the default open/closed state of the solution cards
  - hover and scroll animations
- **Service-area page:** its main content (presumed map) wasn't in the fetched text.

## Content findings (source site, not the template)
- On `/coast-to-coast` the H1 is a category label ("SERVICES") and the real title is the H2.
- FAQ: "transmit time" (should be "transit") and an "ex ample" typo.
- North Carolina and North Dakota each appear twice in the zone lists.
- Content images have empty alt text.
- The X/Twitter link uses the white logo image as its icon.
