# Design direction

Sprig's first version shipped with a clean but generic look: grey-white page, white cards, a violet accent, icon-in-a-circle stat tiles. It worked, but it looked like every other dashboard. This document records the three directions considered for the restyle, the one chosen, and the rules that keep it consistent.

## Direction A: Sunrise Garden (chosen)

| | |
|---|---|
| **Mood** | A cosy allotment at 7 am. Warm, unhurried, a bit playful. Kind to you on bad days. |
| **Palette** | Cream paper `#FBF5EA`, bark-brown ink `#2A2118`, fern green `#2F7A4A` (primary), marigold `#F2A541` and terracotta `#C8553D` (sun accents), pond blue, petal pink. Dark mode is a *moonlit greenhouse*: deep moss `#0F1714`, moon-mint `#8FD6A0`, firefly gold. |
| **Fonts** | **Fraunces** (soft optical-size serif, `SOFT` axis turned up) for headings and big numbers; **Plus Jakarta Sans** for UI text. |
| **Shapes** | "Leaf" cards: two opposite corners rounded generously (26 px) and two tucked in (8 px), like a leaf blade. Pill buttons. Seed-packet stat tiles with a torn-paper top edge. |
| **Motion** | Things *grow*: springy scale-ups from the bottom edge, gently swaying leaves, check marks that sprout a leaf. Quick (150–400 ms), and all of it off under `prefers-reduced-motion`. |
| **Signature element** | The **vine**: a hand-drawn wavy stem with leaves that underlines every page title, divides sections, and grows longer as the day's habits get done. Pip, the companion plant, is the vine's "owner". |

## Direction B: Field Notebook

| | |
|---|---|
| **Mood** | A naturalist's notebook: dot-grid paper, pencil annotations, pressed flowers. |
| **Palette** | Off-white grid paper, graphite, a single ink-blue, stamp red for streaks. |
| **Fonts** | Caveat (handwriting) for annotations + IBM Plex Sans for UI. |
| **Shapes** | Square cards with tape corners, hand-circled numbers. |
| **Motion** | Pencil-stroke reveals, pages flipping. |
| **Signature element** | Washi-tape strips holding cards to the page. |

## Direction C: Neo-Brutalist Greenhouse

| | |
|---|---|
| **Mood** | Loud, confident, poster-like. |
| **Palette** | Acid lime, black, hot pink, flat colours only. |
| **Fonts** | Space Grotesk + JetBrains Mono. |
| **Shapes** | Thick 2 px black borders, hard offset shadows, zero blur. |
| **Motion** | Snappy, no easing: elements jump into place. |
| **Signature element** | Hard drop-shadow cards that press down on click. |

## Why Sunrise Garden

- **It is the product's own metaphor.** The app is called Sprig and already has a companion plant that grows with XP. A garden direction makes the whole interface tell that story, rather than a plant sitting inside a SaaS template.
- **It fits the tone.** The brief says "structure without guilt" and "missed days are fresh starts". A warm, soft garden reads as encouraging. Brutalism (C) is exciting but shouty; on a bad week it would feel like being told off.
- **It stays usable.** The Field Notebook (B) relies on handwriting fonts, which hurt readability in dense lists and charts. Sunrise Garden keeps the playful character in the display face, shapes and illustrations, while UI text stays in a highly legible sans.
- **It is memorable.** Leaf-shaped cards, a cream paper background, a serif with soft curves and a growing vine are unusual in productivity apps. A recruiter will remember "the habit app with the vine".

## Rules for applying it

1. **Colour tokens only.** Every colour comes from a CSS variable in `src/styles/index.css`; no hex values in components except illustrations and fixed-colour exports.
2. **Cards are leaves.** `.card` uses `--radius-leaf`. Small controls (inputs, buttons) stay symmetrical so they read as controls.
3. **One focal point per screen.** On the dashboard it is Today's habits; the garden hero (greeting + Pip) leads into it.
4. **Fraunces for display only.** Headings, big numbers, card titles. Never for paragraphs, labels or table text.
5. **Sun colours decorate, they never carry text** unless a `-strong` tone is used (AA checked).
6. **Paper, not gradients.** Background texture is a subtle grain plus a soft horizon wash; no floating gradient blobs.
7. **Dark mode is night, not inverted day.** Moss-black surfaces, moon-mint primary, firefly-gold highlights, and a sky of faint stars instead of paper grain.
