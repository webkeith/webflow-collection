# Vessel

Product landing page with a scroll-driven Three.js hero. Original design: placeholder copy, a clearly labelled placeholder 3D model, Bricolage Grotesque, cream / forest / clay palette.

## Blocks
| Key | Category | What it is |
|---|---|---|
| navbar6 | Navbar | Shop bar: four links, cart with count, shop button, drawer under 992px |
| product1 | Hero Header | Hero + detail sections in one wrapper with the 3D tumbler (paste as one block) |
| feature19 | Feature | Three proof-point stat cards (fade up on scroll) |
| cta5 | CTA | Buy band with price, add to cart and reassurance notes |
| footer6 | Footer | Brand, three link columns, legal row |

## Client-First structure
Every block follows Finsweet Client-First (audit: `npm run audit:client-first -- vessel`, 0 issues).
- Sections: `section_[name]` > `padding-global` > `container-large` > `padding-section-*` > component. The 3D hero uses `section_product1-hero` and `section_product1-detail`, each with this full chain.
- `product1_component` wraps both sections because one canvas has to span them. It is the component root of the block; paste it as one piece.
- Custom classes use folder naming (`product1_slot`, `feature19_card`), variants are combo classes (`button is-large`, `product1_swatch-dot is-clay`), and utilities are never stacked on custom classes.
- Utilities: `padding-global`, `container-large`, `padding-section-small/medium/large`, `margin-bottom` + `margin-*`, `max-width-*`, `align-center`, `text-align-center`, `heading-style-h*`, `text-size-*`, `text-style-*`, `button`, `button-group`, `icon-embed-*`, `hide`.
- Sizes in rem; breakpoints at 991, 767 and 479px only.

## How the 3D hero works
- **Structure:** `product1_component` wraps both sections. A sticky full-viewport `product1_canvas` sits behind the text layer, so headings and buttons always stay above the model.
- **Slots:** two measuring boxes mark where the tumbler sits, `[data-slot="start"]` (hero, right column) and `[data-slot="end"]` (detail, left column). Each frame, the script places the model between them according to scroll progress, so it follows any layout you build in Webflow, including the stacked mobile layout.
- **Progress:** goes from 0 at the top of the wrapper to 1 when the end slot is centred in the viewport.
  - It's smoothed with a damped lerp and an ease-in-out curve.
  - Rotation is 2.25 turns over the journey, with a tilt that peaks mid-way.
  - The current value is exposed as the `--product1-progress` CSS variable.
- **Performance:**
  - one mesh group and a baked environment map; no shadow maps
  - pixel ratio capped at 2 (1.5 on small screens)
  - the render loop stops whenever the wrapper is off-screen
- **Fallbacks:** the Webflow Designer (scripts don't run there), `prefers-reduced-motion`, no WebGL, or the CDN being unreachable all show the static `tumbler-placeholder` image in both slots.
- **Colour swatches:** buttons with `data-product-color="#hex"` inside the wrapper recolour the model's body and set `aria-pressed`.
- **Loading:** Three.js 0.187.0 is loaded as an ES module from cdn.jsdelivr.net inside the block's embed (about 7,000 characters; Webflow's limit is 50,000).

## Replacing the placeholder model
1. Export your tumbler as `.glb` (Draco off, centred, Y up) and upload it to Webflow Assets.
2. In the `product1_script` embed, replace the `tumbler(...)` call with a GLTF load:
   ```js
   import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/loaders/GLTFLoader.js/+esm';
   ```
   Also change the core import to `https://cdn.jsdelivr.net/npm/three@0.187.0/+esm`, so the loader and core share one copy of Three.js. Then run the rest of `init` inside the loader's callback with `gltf.scene` as the model.
3. Replace `tumbler-placeholder` in the Images panel with a product render, and remove the "3D placeholder model" labels.

The GLB path above was not tested here: only the built-in placeholder model was verified.

## Verified
- **Position tracking:** the tumbler rendered within ~15px of each slot centre (the offset is the base shadow) at 0, 50% and 100% progress, at 1440px and 390px. The result was the same from the source page and from the paste data running alongside Webflow's IX2 runtime.
- **Interactions and scripts:**
  - swatches recolour the model
  - the render loop stops off-screen and resumes on return
  - fallbacks work for reduced motion and a blocked CDN
  - feature19's reveal runs on Webflow's runtime
- **Layout:** paste data matches the source at 1440px and 390px for all 5 blocks; no horizontal scroll at 1440, 820 or 390px; one H1.

## Unverified
- Real-GPU frame rate. Tests ran on a software renderer at about 22 fps; real GPUs run at the display rate.
- Safari and iOS rendering.
- The GLB replacement path.
