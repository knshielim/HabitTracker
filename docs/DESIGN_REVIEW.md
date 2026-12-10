# Design review log

Senior-designer critiques of the main screens, written from the screenshots in `docs/screenshots/` (desktop 1440×900 and mobile 390×844, light and dark). Each round lists what was wrong, what changed and what's still open.

## Round 0: the starting point (before the Sunrise Garden restyle)

**Overview:** Clean and well organised, but forgettable. Grey-white page, white cards with 16 px corners, a violet accent and four icon-in-a-circle stat tiles: the default SaaS dashboard the brief warns against. Pip, the most original thing in the app, was hidden at the bottom of the page. Headings in a grotesque looked like every other dashboard. **Verdict: works, not memorable.**

## Round 1: tokens, type and the signature

Changes:
- New palette: cream paper, bark-brown ink, fern-green primary, marigold and terracotta accents. Dark mode is a moonlit greenhouse (moss-black, moon-mint, firefly gold, faint stars) instead of an inverted day.
- Fraunces (SOFT axis) for display; Plus Jakarta Sans stays for UI text.
- Cards became leaves (`26px 10px 26px 10px`), buttons became pills, the active nav item became a filled leaf.
- New logomark: the leaf-shaped tile with a sun-gold sprout on the check.

Critique after re-shoot: much warmer and already distinctive, but the **layout still read as a template**: four equal tiles in a row, a greeting with no focal point, and Pip still at the bottom. The weekly chart was plain rounded bars. The insight banner still had a lightbulb in a circle.

## Round 2: layout with rhythm

Changes:
- **Asymmetric garden hero:** a large Fraunces greeting with the name in italic fern green, the **vine** underneath (it sprouts one leaf per sixth of today's habits done), a dashed "seed note" for today's tip, and Pip's sunrise window on the right with hills and a smiling sun (a moon at night).
- **Seed-packet stat tiles:** tinted tiles (leaf, flame, sun, pond), big display numbers and an original doodle peeking in from the corner, replacing the icon chips. The same `SeedPacket` is used for the Insights KPIs.
- **Stem bars:** weekly bars are narrow stems that sprout a leaf pair on days of 50% or more.
- **Sunny insight note** with the sun doodle and a strip of hills.
- **Every page title** gets the vine underline.
- **Check-ins sprout a leaf** when completed.

Critique after re-shoot (desktop and mobile, light and dark):
- ✅ Memorable: the hero, vine and seed packets are what people will remember. The one focal point is the greeting, which leads into Today's Habits.
- ✅ Hierarchy: the eyebrow date, then the greeting, then the packets, then the habits. Card titles in Fraunces separate sections clearly.
- ✅ Cohesive: the same doodle language appears in the sidebar motto card, the insight note, the packets and Pip's window.
- ⚠️ Calendar: upcoming and out-of-month days were faded with opacity, which axe flagged on the cream background (contrast 4.2:1). **Fixed:** muted text colour and a dashed outline instead of opacity.
- ⚠️ Pip's window: the hill band ended in a hard edge under the pot. **Fixed** with a masked fade.
- ⚠️ Mobile greeting wrapped the wave emoji onto its own line. **Fixed:** a smaller mobile size.
- ⚠️ Unchecked habit rings used the border token (below 3:1 against the card). **Fixed:** they now use `fg-subtle` at 60%.

## Still open (next rounds)

- The Habits list at desktop leaves a large empty area under six habits; a "garden bed" illustration or the template suggestions could fill it.
- Hex achievement badges keep their original jewel colours; they could pick up the garden palette (seed → sprout → bloom).
- The Design System page could show the doodles and the vine as components.
