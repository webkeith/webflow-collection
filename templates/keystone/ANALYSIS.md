# Keystone

Section patterns from ascendlending.net, SCOPE = pages, fetched 30 Nov 2026 (structure only).
- **No source content:** no copy, photos, logos, seals or brand colours were used. The evergreen and clay palette, Plus Jakarta Sans font, icons and placeholder copy are original.
- **Images:** library keys `home-exterior` and `family-home` (prompts in `images.json`, status pending), plus `meeting-conversation`, `mobile-hand`, `portrait-support` and `workspace-flatlay`.
- **Cookie consent:** reuse `consent1` from Linehaul (same structure on both sites). The footer's "Cookie preferences" link opens it.

## Pages
| URL | Status | Sections taken |
|---|---|---|
| `/` | 200 | Hero, about split, framed features, loan options, testimonials, careers CTA, blog teaser |
| `/loan-officer-directory` | 200 | Page header, officer directory with filters, founders/about |

Shared: navbar, footer with newsletter, trust badges and licensing disclaimer, cookie consent.
Out of scope (not fetched): loan-type pages, officer profiles, careers, resources, FAQs, calculators, contact, blogs, legal.

## Section inventory → blocks
| Section | Page | Block | Notes |
|---|---|---|---|
| Navbar: 3 dropdowns, two buttons | Both | navbar4 | Pattern of navbar1, rebuilt |
| Video hero | `/` | header9 | Photo slot; add a Background Video in Webflow |
| About split + decorative shapes | `/` | layout14 | |
| Framed feature cards | `/` | feature12 | |
| Loan options grid + "Schedule a call" | `/` | feature13 | Doubled labels in the source suggest hover reveal / text roll |
| Testimonials (10) | `/` | testimonial4 | Carousel (source layout unverified) |
| Careers CTA + decorative bar | `/` | cta4 | |
| Blog teaser | `/` | blog6 | Source CMS lists were empty |
| Page header + decorative bar | Directory | header10 | |
| Officer directory with location/name filters | Directory | team1 | |
| Founders / company story | Directory | layout15 | Heading order fixed (H2 → H3) |
| Footer: 3 columns, newsletter, badges, disclaimer | Both | footer4 | |
| Cookie consent | Both | None | Reuse Linehaul `consent1` |

## Interaction report
**Native Classic interactions (verified on Webflow's IX2 runtime, 7/7):**
- **Image zoom on hover (1.04):** feature12, blog6, team1.
- **feature12:** cards fade up on scroll.
- **feature13:**
  - the hovered card's arrow nudges 4px
  - the "Schedule a call" label rolls up one line on hover (y −100%) and returns on hover out.

**Script / CSS fallback (tested):**
- **Dropdowns and mobile menu:** `nav.js`.
- **Testimonial carousel:** scroll-snap with prev/next buttons. Swipe and scroll still work without the script; smooth scrolling is turned off for reduced motion.
- **team1 filter:**
  - location select and name search, with a live count announced by screen readers
  - the empty state appears only when filtering returns nothing
  - all cards show if the script is missing
- **Hero:** CSS rise-in on load (reduced-motion safe).

**Manual in Webflow:**
- Hero background video.
- CMS binding for officers, testimonials and posts. For large directories, use Finsweet List Filter in place of the built-in script.
- External application links.
- Real trust seals and licensing text.

## Unverified
- **Hero:** whether the duplicated hero is a slider or a separate mobile version.
- **Loan cards:** the hover behaviour, inferred from the doubled labels.
- **Testimonials:** the layout (slider vs grid).
- **Directory filters:** the behaviour (markup shows a form with "Location" and "Name").
- **Animations:** any scroll or load animation.

## Content findings (source site, not the template)
- The home page has two H1s (duplicated hero).
- The directory repeats its H1 text as an H2, and skips from H2 to H4.
- "Apply now" and "Learn more about us" both go to the directory.
- The blog lists are empty ("No items found").
- Phone numbers aren't tappable links.
- "Get started" and the footer social links go nowhere (`#`).
- Images have no alt text.
- The newsletter consent line reads "agree to with our".
