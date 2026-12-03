# clearance: source analysis (3rddegreescreening.com homepage)

Read on 26 Nov 2026 from the live page's content and structure. I couldn't inspect the rendered visuals (colours, type, spacing): browser access needed a permission click that timed out. So this template reproduces **section patterns only**, in a neutral wireframe with placeholder copy and placeholder media. It carries none of 3rd Degree's copy, logos, images or brand styling.

## Page anatomy → blocks

| # | Source section | Pattern | Block |
|---|---|---|---|
| 1 | Header with 7 dropdowns (two very long: 20 services, 21 industries), Login / Pricing / Contact Us | Navbar with simple and mega dropdowns plus utility links | `navbar1` |
| 2 | Hero: headline, sub, Start Now / Schedule a Call, background video, 4 accreditation badges | Dark media hero + trust row | `header1` |
| 3 | How it works: 4 steps + demo link | Numbered vertical steps + media | `process1` |
| 4 | Adjudication intelligence: 3 features with links, stats panel over laptop mockup, demo link | Feature list + floating stats card | `feature1` |
| 5 | Identity verification lead magnet: email + button, "No spam" note | Inline signup card | `signup1` |
| 6 | Customer experience: video + copy | Media + text | `layout1` |
| 7 | "Every check you need": 3 checkmarks + state map + "View all locations" | Checklist + map | `feature2` |
| 8 | "Not your typical background check": image + 3 features + link | Centered header, image + icon list | `layout2` |
| 9 | 3 testimonials with title, quote, initial avatar, name, role | Three testimonial cards | `testimonial1` |
| 10 | Pricing: 3 packages, middle "Most Popular", per-unit price, turnaround, feature lists, footnotes | Three-plan pricing | `pricing1` |
| 11 | ATS partners: 8 logos repeated 4× (marquee) | Infinite logo marquee | `logo1` |
| 12 | Compliance: 4 features, 4 stats, dashboard image + caption | 2×2 features + stat row + wide image | `feature3` |
| 13 | Blog: 3 cards with tag, category, read time, author, date, Read link, View all | Three blog cards | `blog1` |
| 14 | Contact: 4 benefit checks + form (name, company, email, phone, 2 selects, message) | Benefits + form card | `contact1` |
| 15 | Footer: brand, description, 2 links, 4 socials, badge, 5 link columns, legal row | Brand + five columns | `footer1` |

## Observations worth carrying into the system

- **The CTAs compete.** The navbar has Login, Pricing and Contact Us; the hero has Start Now and Schedule a Call; there are two separate demo links. The template keeps one primary and one secondary action per block.
- **Mega menus with 20+ items** need columns and a mobile accordion. `navbar1` handles both.
- **The marquee duplicates its logo list in the DOM four times.** `logo1` uses two tracks, with the second marked `aria-hidden`, so screen readers hear the list once. The animation pauses on hover and stops under reduced motion.
- **Forms carry a security check** (likely Turnstile or reCAPTCHA) that disables the submit button. Webflow's native Form Block plus its spam protection is the equivalent; see the README.

## Small Business solution page (/solution/background-checks-for-small-business)

Read on 27 Nov 2026. Sections already covered by existing blocks were not duplicated:
- the testimonials match `testimonial1`
- the contact form matches `contact1`
- the footer matches `footer1`

| Source section | Pattern | Block | Image key |
|---|---|---|---|
| Hero: tagline, H1, two buttons, image anchored to the section bottom, floating "check complete" card, four accreditation badges | Split hero, status card, trust band | `header2` | `feature-laptop` |
| "Why choose": five benefits around a central illustration | Benefits around a central image | `feature4` | `workspace-flatlay` |
| Four stats with value, label and detail | Big-number band | `stats1` | None |
| "How it works": four horizontal steps | Horizontal numbered steps (scroll reveal) | `process2` | None |
| "What you get": three alternating rows with highlighted takeaways | Alternating image rows | `layout3` | `architecture`, `portrait-support`, `meeting-conversation` |
| Newsletter: image, heading, email signup | Newsletter with image | `signup2` | `landscape-dusk` |

All copy is placeholder text. The source's accreditation logos and the US flag are replaced with neutral icons.

## Clearance expansion: full-site audit (27 Nov 2026)

The template is renamed **Clearance, SaaS / B2B services** (slug unchanged: `clearance`, so existing block ids and copied JSON keep working). 26 blocks were added from a full-site audit (32 pages fetched; families sampled: services 2/21, industries 2/21, state guides 1/51, articles 1/71+, case studies 1/4). The full section catalog, page assembly map and build spec are in the "3rd Degree Screening, Webflow template audit & build spec" doc.

### Page → block map (new blocks)
| Source page(s) | Blocks |
|---|---|
| FAQ, testimonials, partner pricing, legal, locations | header3 |
| Contact, state guides | header4, contact3 |
| Victims of human trafficking | process3, contact3 |
| Industries, integrations, partners, careers | feature5, feature8, pricing2, faq2 |
| Consumer report, platform | feature6, stats2, blog2, compare1 |
| About, careers | feature7 |
| Testimonials | testimonial2 |
| Integrations | logo2 |
| Check yourself | pricing3, faq1 |
| Pricing | pricing4 |
| Partner pricing | pricing5 |
| FAQ hub | faq3 |
| Enterprise, consumer report | contact2 |
| Platform, blog, case studies, legal | cta1 |
| Blog articles | blog3 |
| Case study detail | signup3 |
| Pass-through fees | table1 |
| Locations, HTML sitemap, home map | directory1 |

### Interaction report
**Native Classic interactions (verified on Webflow's IX2 runtime, 12/12 checks):**
- **Accordions** on faq1, faq2 and faq3: answers collapse on load; first click opens the answer and rotates the icon 45°; second click closes it.
- **Scroll reveals** on stats2 and process3: 24px fade-up over 700ms.
- **Hover zoom** on feature7 image cards: scale 1.04.

**CSS / script fallback:**
- Button, link, chip and tile hovers (CSS).
- table1 filter, sort and live count (embedded script, ARIA live region; cards on mobile).
- directory1 live search and count (embedded script).
- faq3 category chips as anchor links.

**Manual in Webflow:**
- Hero background video (Background Video element).
- Testimonial load-more (CMS pagination).
- Category filtering on the FAQ hub, and the full 962-row fee table (Finsweet List Filter/Sort with a CMS collection).
- Form spam protection (project settings).
- Map state hover on a real SVG map.
- Page-load entrance animations (CSS keyframes in the global embed if wanted).

### Unverified
- **Interactions on the live site.** The browser permission prompt timed out twice, so they could not be observed. Card hovers, scroll reveals and the hero/status-card entrance animations are **inferred**; accordions, marquee, load more, filters, search and the bot-check gate are observed in the markup.
- **Unfetched pages:** Videos, Sign up, Paylocity, Minnesota cannabis proposal, Privacy, Cookie, New-client terms.
- **Blog post list:** loaded by JavaScript; its layout is not observed.
- **Accordion accessibility:** the accordions use Classic interactions, which can't set `aria-expanded`. For strict accessibility, swap in a Finsweet accordion or a small script.
