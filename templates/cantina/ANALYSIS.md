# Cantina: analysis

Source pages (structure only): `/`, `/about-us`, `/services`, `/blog`, `/hayward`, `/sacramento` on vatostacosforever.com.
All copy is placeholder text, colours and type are original, images are library placeholders. Client-First supported (audit: 0 issues).

## Section inventory

| Source section | Pages | Library block |
|---|---|---|
| Phone + social utility bar, nav with locations group, review link | all | **navbar7** (new) |
| Hero with two photos and headline | home, about | **header14** (new) |
| Intro text with row of round thumbnails | home | **layout19** (new) |
| Photo slider | home, about, services, locations | **gallery1** (new) |
| Menu with categories, prices and minimums | home | **menu1** (new) |
| Photo mosaic / gallery grids | home, services, locations | **gallery2** (new) |
| Post list with label, date, title, summary | blog | **blog7** (new) |
| Client logo strip | home, about | reuse `clearance-logo1` |
| Three review cards | home | reuse `clearance-testimonial1` |
| Service sections with feature list, image and button | services, locations | reuse `linehaul-layout12`, `altitude-layout7` |
| Text + looping video | home | reuse `clearance-layout1` |
| Full-width photo hero (location pages) | services, locations | reuse `keystone-header9` |
| Closing message band | all | reuse `dusk-cta` or `altitude-cta3` |
| Footer with contacts, quick links, newsletter | all | reuse `linehaul-footer3` |

## Interactions

| Block | Interaction | How |
|---|---|---|
| navbar7 | Dropdown, mobile drawer, Esc to close | Script in the block (nav.js) |
| header14 | Rise-in on load | CSS |
| layout19 | Thumbnails fade up on scroll, zoom on hover | Webflow interactions |
| gallery1 | Prev/next with loop, live counter; image zoom on hover | Script + Webflow interaction |
| menu1 | Groups fade up on scroll | Webflow interaction |
| gallery2 | Lightbox (prev/next, Esc, arrow keys, focus trap); image zoom on hover | Script + Webflow interaction |
| blog7 | Load more (5 at a time); arrow nudge on hover | Script + Webflow interaction |

Animations on the source site could not be observed directly, so scroll and hover effects are inferred and kept subtle. Every block stays usable if an interaction or script is missing.

## Notes

- The source location pages have no hours table, map embed or local reviews, so no location-specific block was needed.
- In Webflow CMS, bind `blog7_item` to a Collection List and keep the classes; the load-more script counts whatever items are rendered.
- Image slots to generate: `taco-platter`, `catering-spread`, `grill-cook`, `event-guests`, `salsa-bar`, `celebration-table` (prompts in `images.json`).
