# Altitude: Medical & emergency services

Section patterns analysed from angelmedflight.com on 30 Nov 2026 (structure only).
- **No source content:** no copy, photos, icons or brand colours were used. Palette, icons and placeholder text are original.
- **Font:** Manrope.
- **Images:** library keys `medical-crew`, `aircraft-exterior`, `patient-care` and `city-skyline` (prompts in `images.json`, status pending). Until each photo exists, its slot shows the placeholder.

## Crawl
- **Fetched (9):** home, medical-flights (service), cardiac (condition), healthcare-professionals, patient-stories, faq, areas-we-cover, Texas state page, contact.
- **Families sampled:** services 1/6, conditions 1/9, states 1/50; city pages (38+) not sampled.
- **Not fetched:** what-we-do and conditions indexes, remaining services and conditions, reviews, blog and posts, about, team, careers, press releases, insurance process, book-a-flight, patient-story details, legal.
- **Design generations:** the site mixes a NEW system (home, new nav) with LEGACY pages (services, conditions, contact). The template follows the new system; legacy patterns are mapped onto it.

## Section inventory → blocks
| Source section | Pages | Block |
|---|---|---|
| Announcement bar, phone-first nav, mobile call pair | All | navbar2 |
| Phone-first hero, review marquee, rating, 3-image collage | Home | header5 |
| Split hero with overlapping images | Services, conditions, HCP, areas, states | header6 |
| "Call now" strip (×3 on home) | Home | cta2 |
| Trust/feature icon tiles | Home | feature9 |
| 3 steps with arrows | Home | process4 |
| "One call" service cards + actions | Home | feature10 |
| Image + reassurance checklist | Home | layout4 |
| Stats band | Home | stats3 |
| Insurance split with overlay checklist card | Home | layout5 |
| Review marquee + rating + stories link | Home; legacy review lists | testimonial3 |
| Conditions tabs (9 panes) | Home | layout6 |
| FAQ accordion | Home, FAQ, areas | faq4 |
| Final CTA + request form | Home | contact4 |
| Social feed | Home | blog4 |
| Alternating content rows | Services, conditions, HCP | layout7 |
| Certification badges | Services, conditions, HCP | logo3 |
| Contact details + form | Contact, services, conditions | contact5 |
| Story features | Patient stories | blog5 |
| Coverage map + city directory | Areas | layout8 |
| Airport/hospital directory cards | State pages | layout9 |
| CTA band with image | HCP, FAQ | cta3 |
| "Request a call" popup | Home (global) | contact6 |
| Footer with legal disclaimer | All | footer2 |

## Interaction report
**Native Classic interactions (verified on Webflow's IX2 runtime, 9/9):**
- **faq4:** accordion.
  - Collapsed on load by the interaction.
  - Click opens the answer and rotates the icon 45°.
  - Second click closes it.
- **feature9, process4, stats3:** fade-up on scroll (24px, 700ms).
- **layout5:** arrow nudges 4px on button hover.
- **blog4, blog5:** image zooms on card hover (1.04).

**CSS / script fallback (tested):**
- **CSS:**
  - Announcement ticker and review marquees, paused on hover and static for reduced motion.
  - Map tile and link hovers.
  - Sticky mobile call bar.
- **Scripts:**
  - Dropdowns and mobile menu (nav.js: `aria-expanded`, Escape).
  - Accessible tabs (arrow keys; every pane shows if the script is missing).
  - Callback popup (focus trap, Escape and backdrop close, focus returns; shows inline if the script is missing).

**Manual in Webflow:**
- Third-party form embed (use the native forms included instead).
- Count-up numbers.
- Review feed from a reviews provider (CMS or integration).
- A real SVG state map (replace the tile map).
- CMS binding for conditions, stories, locations and directory cards.

## Unverified
- **Behavior not observed:** the browser check was not available, so these are inferred, not seen:
  - announcement scrolling and marquee speed
  - count-up animations
  - scroll reveals and card hovers
  - whether the mobile call pair is sticky
  - how the coverage map renders (inferred from 50 unlabeled links)
- **Observed in markup:** dropdown toggles, "+" accordion toggles, tab links and panes, popup triggers and close link, form success/error states.

## Content findings (source site, not the template)
- Lorem ipsum reviews and "Customer name" on the live home page.
- "testing" text in the legacy nav.
- Wrong phone number in some call buttons.
- Empty CMS list ("No items found"); its heading mentions Cancer on the Cardiac page.
- "Fictional company logo" images on the healthcare professionals page.
- State URL with a leading space.
- City typos (Baton Rogue, Lousiville).
- "•" characters used instead of real lists.
