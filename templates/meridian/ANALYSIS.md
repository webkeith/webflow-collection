# Meridian

New section patterns from sacaa.cc, SCOPE = pages, fetched 2 Dec 2026 (structure only). The source runs on WordPress with Elementor; only layout and behaviour were carried over.
- **No source content:** no copy, photos, logos or brand colours were used. The midnight, brass and ivory palette, Figtree font, icons and placeholder copy are original.
- **Images:** library keys `business-networking` and `conference-stage` (prompts in `images.json`, status pending), plus `architecture` and `meeting-conversation`.
- **Scope rule:** only sections with no equivalent in the library were built. Everything else maps to existing blocks (table below).

## Pages
| URL | Status | New sections taken |
|---|---|---|
| `/` | 200 | Navbar with utility bar, hero with numbered pills, regions, engage bento, footer |
| `/about/` | 200 | Regions (two-photo variant) |
| `/events/` | 200 | Events hero with programme index, event cards |

## Section inventory → blocks
| Section | Page(s) | Block |
|---|---|---|
| Utility bar + flat navbar | All | navbar5 |
| Hero with numbered pills | `/` | header12 |
| Regions with monogram cards + photo caption | `/`, `/about/` | layout18 |
| Engage bento (photo card + icon list) | `/` | feature18 |
| Events hero with programme index | `/events/` | header13 |
| Event cards with status, detail rows, planning notice | `/events/` | event1 |
| Footer with link cards + slogan band | All | footer5 |
| Glyph feature trio | `/` | Reuse Altitude `feature9` |
| Split with photo + checklist | `/`, `/about/` | Reuse Altitude `layout4` |
| Numbered purpose / mission cards | `/`, `/about/` | Reuse Clearance `feature6` |
| Services / values icon grid | `/`, `/about/` | Reuse Clearance `feature5` |
| Membership split with 2-column checklist | `/` | Reuse Linehaul `layout12` |
| Text CTA band | All | Reuse Lantern `cta` |
| Page hero with breadcrumb + 2 photos | `/about/` | Reuse Altitude `header6` |
| Text intro with logo | `/about/` | Reuse Tradewind `layout16` |
| Participation label tiles | `/events/` | Reuse Dusk or Lantern link pills |
| Next steps (3) | `/events/` | Reuse Altitude `process4` |
| Interest form | `/events/` | Reuse Clearance `contact2` |
| FAQ | `/events/` | Reuse Clearance `faq1` |

## Interaction report
**Native Classic interactions (verified on Webflow's IX2 runtime, 6/6):**
- layout18: region cards fade up on scroll.
- event1: cards fade up on scroll; the hovered card's arrow nudges 4px.
- feature18: on hover the photo zooms (1.04) and the arrow nudges, then both return on hover out.

**Script / CSS fallback (tested):**
- Mobile drawer: `nav.js`, `aria-expanded`, Escape closes.
- Skip link is the first Tab stop; anchor links resolve; smooth scroll is off for reduced motion.
- Hero: CSS rise-in on load (reduced-motion safe).

**Manual in Webflow:** event cards as a CMS collection if the programme changes often; form handling for the reused interest form.

## Unverified
- **Hover and scroll effects on the source:** the markup shows none; anything Elementor adds at runtime was not observed.
- **Rendered visuals:** colours, spacing and mobile layout were inferred from structure.

## Content findings (source site, not the template)
- Icons are Unicode characters, which screen readers read aloud.
- The page title tag is the tagline rather than the organisation name.
- The third event's name differs between the hero list and its card.
- FAQ answers are static, with no toggle.
- The form's consent checkbox isn't visible in the markup.
