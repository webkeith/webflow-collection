# Tradewind

New section patterns from seaairglobal.com, SCOPE = pages, fetched 30 Nov 2026 (structure only).
- **No source content:** no copy, photos, icons, logos or brand colours were used. The harbor navy and coral palette, Outfit font, icons and placeholder copy are original.
- **Images:** library keys `container-ship`, `port-containers` and `air-cargo` (prompts in `images.json`, status pending), plus `truck-highway`, `freight-loading` and `warehouse-dock`.
- **Scope rule:** only sections with no equivalent in the library were built. No footer. Navbar, page hero, stats, benefits, blog and FAQ reuse existing blocks (table below).

## Pages
| URL | Status | Sections taken |
|---|---|---|
| `/` | 200 | Video hero, about intro, value marquee, service cards, testimonials |
| `/services/ocean-services` | 200 | Service intro, offering cards, terms & definitions |

## Section inventory → blocks
| Section | Page | Block |
|---|---|---|
| Video hero (photo slot) | `/` | header11 |
| About / service intro (text + link or button) | Both | layout16 |
| Value marquee (icons + labels) | `/` | feature14 |
| Service cards with hover reveal | `/` | feature15 |
| Long-quote testimonials | `/` | testimonial5 |
| Service image cards + contact button | Ocean | feature17 |
| Terms & definitions | Ocean | layout17 |
| Navbar with dropdown + quote button | Both | Reuse Linehaul `navbar3` |
| Page hero with overlapping photos | Ocean | Reuse Altitude `header6` |
| Stats (3) | `/` | Reuse Altitude `stats3` / Clearance `stats2` |
| Icon benefits (3) | Ocean | Reuse Altitude `feature9` / Clearance `feature5` |
| Blog (3 cards) | `/` | Reuse Keystone `blog6` |
| FAQ | Ocean | Reuse Linehaul `faq5` |
| Footer | Both | Excluded by request |

## Interaction report
**Native Classic interactions (verified on Webflow's IX2 runtime, 4/4):**
- feature15:
  - cards fade up on scroll
  - the hovered card's arrow nudges 4px and its image zooms (1.04)
- feature17: image zooms on hover.

**Script / CSS fallback (tested):**
- **feature14 marquee:** CSS, pauses on hover, static and scrollable for reduced motion.
- **testimonial5 slider:**
  - prev/next arrows wrap around; dot tabs support arrow keys
  - without the script, all quotes show and the controls are hidden
- **layout17 tabs:**
  - ARIA tabs with arrow keys; horizontal tab strip on tablet
  - without the script, every definition shows
- **Hero:** CSS rise-in (reduced-motion safe).

**Manual in Webflow:** background video for header11 (Webflow's Background Video element includes a pause control); count-up numbers if you want them on the reused stats block.

## Unverified
- **Hover behaviour on the source service cards:** inferred from duplicated titles.
- **Testimonial layout:** slider vs list.
- **Terms & definitions:** tabs vs accordion (all content was present in the markup).
- **Stats:** whether they count up.

## Content findings (source site, not the template)
- Raw Figma design links are visible in the Solutions dropdown and in each service card.
- FAQ heading reads "FEQ'S", and one FAQ question is duplicated.
- The H1 is ungrammatical.
- Blog cards show the literal text "Category", and "Read more" links go to `#`.
- Typos: "Read All Post", "All Right Reserved", and "shiping" in the service page's meta description.
- Service card titles aren't headings.
