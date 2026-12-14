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

## Round 3: the remaining screens

Changes:
- **Habits:** the empty area under the list is now **Your garden**, a bed where each active habit is a plant that grows from seed to bloom with its streak. It's meaningful rather than decorative, and every plant links to its habit.
- **Achievements:** badge colours moved from Tailwind-default hues to the garden palette (fern, moss, marigold, terracotta, petal, lavender, pond, eucalyptus). Initials avatars use AA-safe garden tones.
- **Onboarding:** the blurred gradient blobs (exactly what §2b forbids) became a garden horizon with sun or moon, hills and seedlings. A programmatically focused heading no longer shows a ring.
- **404 and splash:** a terracotta pot and a vine that grows while the app loads.
- **Design System:** a new *Signature* section shows the vine at four progress levels, a seed packet and every doodle; the garden tokens and the leaf radius are listed live.
- **Today's Habits** (the dashboard's focal card): a row of leaves fills in as habits are done, and each completed check sprouts a leaf.

Critique after re-shoot: every main screen now speaks the same language. Lighthouse is 88–91 for performance and 100 for accessibility, best practices and SEO, with the display font preloaded. axe is clean in light and dark on desktop and mobile.

## Round 4: colour leftovers and the open items (run 5)

Changes after reviewing desktop screenshots of Overview, Insights and Achievements:
- **Insights charts** still used Tailwind-default habit colours (bright violet, blue, hot pink), which clashed with the cream-paper garden. The ten habit colours are now garden hues. Every `text` tone passes AA on the cream card, every dark tone passes AA on the night surface, and every bar colour keeps at least 3:1 (Marigold is the lowest at about 3.0, and its bars always carry a % label).
- **Mood colours** (Year in pixels, journal) moved off Tailwind red/orange/yellow/lime/green to Poppy, Terracotta, Marigold, Moss and Fern.
- **Chart tooltips** are now seed notes, with a sun-dashed border, one squared corner like a tag on a stem, and a sprout by the title.
- **Achievements:** the Level card had spare height on wide screens. Pip now stands in it with the stage name and the level where it grows next, and the content is vertically centred.
- **Weekly Progress:** "Great consistency!" sat next to a *down* arrow whenever this week was a touch lower than last week, which is a mixed message. Positive notes get the up arrow and everything else gets a sprout. Down arrows are gone entirely, in line with the no-guilt tone.
- **Weekly report export:** the header gradient ended in the old violet, and in dark mode it set white text on light green. It now uses fixed fern-to-terracotta colours.

Critique after re-shoot: the Insights page finally reads as part of the garden, not a borrowed analytics template. The tooltip is a small detail that people notice on first hover.

- **Tier chips** moved from generic silver and purple to garden materials: copper pot, pebble, marigold and plum (7:1 or better in both themes).
- *Checked and left as is:* the dip to 0% on the Insights trend line is real. The demo includes two honest "off days", and Recharts' `monotone` is monotone-X, so it never overshoots the data.

## Still open (next rounds)

- ~~Mobile Insights seed packets.~~ Checked in run 5: they already share the dashboard's tilt; the completion subtitle no longer truncates.
- ~~Pip could react when a tiny version is logged.~~ Done in run 5: Pip's line changes to "loves a small step".

## Round 5 (run 6): Calendar, Journal and Challenges on a phone, dark and light

Shot at 390×844 with a tiny version logged today.

- **Calendar header:** "Take a break" and "Print monthly tracker" each took a full line on phones, pushing the month below the fold. The print button reads "Print tracker" under `sm`, so both share one row.
- **Day panel summary** said the same thing twice ("3 of 6 done" / "3 of 6 habits (50%)"). The second line now adds something: how many are left today and a reminder that a tiny version counts; perfect days and past days get their own warm line.
- **Tiny versions** now show up everywhere the day is shown: a 🌱 beside the mood in month cells (desktop; on phones it's in the cell's label to keep the 7-column grid calm), the day panel row ("Tiny version done 🌱"), and a ½ mark on the printed tracker with a matching legend.
- *Checked and left as is:* Journal on mobile reads well, with clear month groups and tags that hold AA in dark mode. Challenges' trail keeps the habit's own colour, which is intended (it ties the path to the habit).

## Round 6 (run 6): Welcome back, Settings and Habit detail on a phone

- **Welcome back card:** on phones, the content layer covered the × button, so it couldn't be tapped (found by the new E2E test). The button now sits above the content. After "Count them as rest", the card no longer vanishes; it turns into a short "Streaks saved 🌴" note that keeps the restart tip.
- **Settings tabs** scroll sideways on phones, but "Habits & days" was simply cut off at the edge, with no hint there was more. The row now fades out on the right, with end padding so the last tab can scroll clear of the fade.
- **Monthly Progress:** the latest-point label sat on top of the line whenever the last day dipped. It's now a small pill on the side away from the incoming line.
- *Checked and left as is:* Habit detail on mobile dark has clear hierarchy (identity card → streak → rates) and readable rate labels; Settings sections read well.

## Round 7 (run 7): Insights and Achievements at 1680px, onboarding on a 360px phone

- **Onboarding on a 360px phone:** the sun (and the dark-mode moon) was pinned to the top right, which on narrow screens landed right on the step headings ("call you?", "feel like yours") and the subtitle on the habit picker. On phones it now sits small, centred in the gap between the logo and the step dots; from `sm` up it keeps its place in the sky. Checked at 360 and 768px, light and dark.
- *Checked and left as is:* Insights at 1680px keeps a clear left-to-right reading order (KPI packets → trend → breakdowns → cards) with no stretched charts. Achievements at 1680px gives the gallery four columns beside the "Recently unlocked" timeline; the level card and Pip read as one focal point in dark mode.

## Round 8 (run 8): Habit editor on a 360px phone, coach panel in dark mode

- **Habit editor, step 1 at 360px:** all 48 icons filled the screen, so Colour, Category and the Next button were below the fold and a new user had to scroll to find out how to move on. Phones now show three rows of icons plus "More icons…" (the chosen icon always stays visible), and the footer sticks to the bottom of the dialog on every step.
- **Habit editor, Schedule step:** the time-of-day picker is emoji-only on phones (🌅 ☀️ 🌙 🕐), which is a guessing game. The chosen option is now named underneath.
- **Coach panel:** the generic robot avatar was the only off-brand icon left; the coach now has the sprout doodle as its face. With only the greeting showing, the panel was a large empty column; a sprout and hills now sit in that space until the first question is asked (they leave once the conversation starts).
- *Checked and left as is:* the coach in dark mode keeps AA contrast on bubbles, chips and the privacy line; the desktop sheet keeps the dashboard readable behind it.

## Round 9 (run 9): Habits grid and Habit detail at 768px, Settings on a 360px phone

- **Habit detail at 768px:** "Best day of the week" sat alone in half of a two-column row, leaving a blank hole beside it. On tablets it now spans the row (it rejoins the four-across row at `xl`).
- **Notes & moods:** twenty rows of "Mood logged" read like a server log. Mood-only rows now say how it felt ("Felt great"), the header sums it up ("31 reflections · mostly 😄 great") and the list shows six with "Show all".
- **Resting a single habit (new):** the rest dialog reads "Give Read a rest" with A few days / A week / Two weeks presets; a resting habit gets a 🌴 "resting" badge in the list and grid and a calm "Resting until…" note with "Back early" on its page.
- **Overview at 768px:** Pip, the dashboard's signature, only joined the hero from `lg`, so tablets saw it at the very bottom, under the year heatmap. The hero now has Pip's window beside the seed packets from `md` up (phones still meet Pip at the end, after the checklist).
- *Checked and left as is:* the Habits grid at 768px keeps two even columns with the garden bed below; the Settings "Habits-left badge" row on a 360px phone wraps cleanly beside its switch in both themes.

## Round 10 (run 10): Overview at 1024px, Calendar and Journal at 768px

- **Overview at 1024px:** between `lg` and `xl`, Today's Habits shared a row with Weekly Progress, so every row truncated ("22/…", "Practise Sp…") and the steppers crowded the streak column, the one card people actually use every day. Today's Habits now takes the full row until `xl`, with Weekly Progress and Habit Streaks side by side beneath it. Full progress labels and if-then cues are visible again, and the two charts line up at equal height.
- **Rest one habit on the dashboard:** a habit resting for several days used to say only "Rest day" on its row. It now reads "🌴 Resting until Dec 20" (a single rest day keeps the short label).
- *Checked and left as is:* Calendar at 768px keeps seven readable day cells with rings and mood emoji and no horizontal overflow. The Journal at 768px keeps its three-column weekly-review cards in dark mode. Pip's window at 1024px has some spare height under the XP bar. That's acceptable for now; a candidate for a tip or a "next stage" preview later.

## Round 11 (run 11): Insights and Habit detail at 1024px, Achievements on a 360px phone

- **Insights KPI row at 1024px:** four seed packets across a narrow content column cut "Thursday" to "Thurs…" and broke the check-ins label at its hyphen ("CHECK-/INS"). Between `lg` and `xl` the tile now shows the short weekday (full name in its tooltip), and the label is simply "Check-ins".
- **By time of day:** "🌅 Morning ☀️ Afternoon 🌙 Evening 🕐 Anytime" ran into each other under the bars. The ticks now stack the emoji over the word, which reads like a little legend and fits at any width.
- **Connections:** as the third card in a two-column row it sat alone with a blank half beside it. From `md` to `xl` it now spans the row and lays its correlation cards side by side.
- **Habit detail at 1024px:** streak, rates and best day each took a full-width row, so the page was a stack of thin bands. Streak and best day now share a row, with the 7/30/90/365 rates under them, and the trend and weekday charts sit side by side from `lg`.
- **Achievements at 360px:** a single column of tall badge cards ran to about 8,800px. Two compact columns bring it to about 5,500px, with badges, tiers and progress still legible in both themes.
- *Checked and left as is:* the Shift key badges on Today's Habits sit on the check circle's corner without hiding its state, and read clearly in dark mode.

## Round 12 (run 12): Challenges and Settings at 1024px, the coach on a 360px phone

- **Challenges at 1024px:** the four length tiles shared a row with the intro text and cut their names to "Moment…" and "Transfor…". They now sit two by two between `md` and `xl`, and four across when there's room.
- **Settings → Your data at 1024px:** with the in-page nav beside the content, each row's buttons took the width and squeezed the label to one word per line ("Calendar / & / print"). Rows now wrap: the label keeps at least ~16rem and the buttons drop underneath.
- **Coach on a 360px phone:** long answers wrap cleanly with no horizontal overflow. But on review day the "It's weekly review day" toast sat right on top of the message box. Toasts now move to the top while the coach is open (and beside the sheet on desktop); an E2E test checks they never overlap the input.
- **Habit detail:** the By weekday chart highlighted Tuesday while the tile above said Monday. The highlight colours weren't rotated with the bars. Fixed, and the page gains two small sections: *When you check it off* and *Often done with*.
- *Checked and left as is:* the coach's quick-reply chips wrap to two lines at 360px without crowding the input; Settings on a phone was already stacked.


## Round 13 (run 13): Overview at 1280px and 1680px, Journal/Calendar/editor at 1024px, the day panel on a phone

- **Overview at 1680px:** Today's Habits (six rows plus routine chips) ran about 200px taller than Weekly Progress and Habit Streaks beside it, leaving a blank band across two thirds of the page before Monthly Progress. Weekly and Streaks now stretch to the row: the stem chart grows into the space and the streak rows spread out evenly.
- **Overview at 1280px:** the reverse problem. Today's Habits spans two rows beside Weekly + Streaks and was the shorter column, and Monthly Progress was shorter than Achievements next to it. Every card now fills its row. The Monthly chart grows, and Today's Habits gets a strip of the garden hills along its bottom edge, so the spare space looks like ground and not a gap.
- **Today's Habits footer:** at 1680px "Add habit" and "Ask coach" each broke onto two lines around the number-key tip. Both are now `nowrap`, and the tip wraps between them instead.
- **Calendar day panel on a phone:** the undo toast for a check-off sat on the mood row and note box, and tapping *Undo* counted as a click outside the dialog, which closed the panel. Toasts now step aside for any side sheet (top on phones, left of the sheet on desktop), and tapping a toast no longer dismisses the dialog under it. The E2E test checks both.
- *Checked and left as is:* the Journal at 1024px keeps its weekly-review cards three across without crowding. The habit editor at 1024px fits the live preview beside the form. The Calendar in dark mode keeps clear rings and AA day numbers.

## Round 14 (run 13): Insights and Achievements at 1280px, Settings and Challenges on a 360px phone in dark mode

- **Achievements at 1280px:** the badge gallery runs about 2,000px, but the *Recently unlocked* timeline beside it ends after 400px, leaving an empty column for most of the scroll. The timeline is now sticky from `xl`, so it stays beside the badges as you scroll.
- *Checked and left as is:* Insights at 1280px keeps its KPI packets, charts and the three insight columns aligned, and the leaderboard's "at risk" chips read clearly. Settings at 360px dark wraps every data row and keeps the AI key warning legible. On a 360px phone the Challenges trail and its legend fit without overflow, and the two-by-two length tiles read well in dark mode.
- Separately, a sweep of the demo over 14 dates showed that the insight rules the tour relies on fire every day, and a unit test now guards that.
