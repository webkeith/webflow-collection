# Webflow Interactions with GSAP (IX3) through the Webflow MCP

Webflow has two interaction systems:

| | Classic interactions | Interactions with GSAP (IX3) |
|---|---|---|
| Where they live | Inside the copied block | On the Webflow site |
| How they get there | Paste | Webflow MCP `data_interactions_tool`, or by hand in the Designer |
| In this library | Included in **Copy to Webflow** | Generated as definitions you hand to an AI agent |

Use one system per block. If both animate the same element they fight.

## Apply the new interactions to a block

1. Open the block and press **1. Copy block without classic**. Paste it in the Webflow Designer. Global styles must already be pasted on the site.
2. Press **2. Copy interaction definitions**.
3. In an AI agent that is connected to the Webflow MCP, paste the text and name the site and page. The text is a ready `data_interactions_tool` request with one `create_interaction` per interaction.
4. Open Preview in Webflow and check that each interaction plays. Webflow's own guide says a successful save is not proof that an interaction animates.

For a whole template, open it and press **Copy GSAP interactions**.

## How the definitions are built

They follow Webflow's authoring guide (MCP resource `webflow://guides/interactions`):

- Triggers: `wf:hover` (played on enter, reversed on leave), `wf:click` with `togglePlayReverse`, and `wf:scroll` starting at `top 85%`.
- Targets are class names (`wf:class`). A target inside the trigger is limited to that trigger with `filterContext` `within` / `wf:trigger-only`, the shape the Designer writes, so hovering one card does not animate every card.
- Values are `[from, to]` tuples. Opacity is under `wf:transform`. Durations are seconds. `ease` is a preset index. A step delay becomes `timing.position`.
- Reveals and toggles carry both ends (`tt: 2`), so they rest in the closed or hidden state.
- Every definition has `prefers-reduced-motion: skip-to-end`. Interactions limited to some breakpoints use a `breakpoint` rule with `dont-animate`.
- The build checks every definition against the guide's rules and fails if one breaks them.

## Limits

- **Marquees stay classic.** The guide documents no repeat setting for a timeline, so a continuous loop cannot be expressed. Use **Copy to Webflow** for those blocks.
- **Check menus and dropdowns first.** Show and hide uses a `display` Set plus an `autoAlpha` fade. The guide does not say how a Set behaves when the timeline reverses.
- **Check accordions.** The answer animates `height` from `0px` to `auto`.
- The definitions were generated from the guide and from interactions read back from a real site. They have not been created on a site by this project.
