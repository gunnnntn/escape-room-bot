# The Clockmaker's Last Hour — Escape Room
[![make.fun](https://make.fun/badge.svg)](https://make.fun) [![make.fun](https://make.fun/badge.svg)](https://make.fun) [![make.fun](https://make.fun/badge.svg)](https://make.fun)

One room, three chained locks, ten minutes. A 2.5D perspective room leaning
toward 3D: parallax depth layers with gentle camera sway, volumetric
furniture with grounded shadows, wood/stone/steel/glass materials, examine
closeups, hover tooltips, candle flicker, dust motes, a sleeping cat, and
WebAudio bells/SFX. Offline static game, no assets.

## Puzzles (layered, fair, no guessing)
1. **Observation** — a four-symbol dial whose sentence is scattered across
   the window, three paintings, and the ledger.
2. **Logic + item use** — the brass key must power the safe's keypad before
   the code (stopped hour + ledger margin) can be entered.
3. **Memory** — the clock chimes a four-note bell sequence; repeat it on the
   desk bells (pitch = size), then wind the clock to midnight.

Context-gated tiered hints (gentle nudge first, explicit second, never
spoiling the next lock), inventory, timer, NPC subtitles from Mara,
win/lose endings, restart, mute.

## v3 refine
Critique-driven polish: safe status plate sized to its text (no clipping),
keypad gains ⌫/0/✓ row, paintings gain impasto/craquelure/iris detail,
plant and cat gain texture/fur/paws/whiskers, door escutcheon gains patina
and screws, desk gains lived-in clutter, material grain and light pools.
New optional chain: cat guards a brass gear → blank book hides spectacles
→ spectacles reveal a pencil note on the ledger. Clue journal button,
Mara voice (speech synthesis, toggleable), touch ripples with generous
nearest-hotspot tapping, animated door/closeups/toasts, and new safe/cat/
plant/desk closeups. Playtested repeatedly headless: full solve, wrong
dial/code/bell, optional chain, journal, voice toggle, hints, closeups,
mobile viewport — 24/24 pass, 0 page errors.

## v4 refine
Typography and layout pass: clear title/HUD hierarchy, pill timer and lock
status, consistent 44px buttons, panelled inventory and Mara dialogue with a
separate speaker label, aligned spacing, and responsive desktop/mobile grids
with no horizontal overflow or section overlap. Canvas text plates were
re-centred and padded (paintings, symbol dial with symbol names, ledger, safe
status/keypad, closeups, ending, toast and tooltip). Room composition was
rebalanced: the final door no longer clips at the canvas edge, bells are
larger and easier to tap, desk clutter no longer covers the ledger, parallax
seams were softened, and the cat/globe/hourglass read more clearly. The
sound toggle's `aria-pressed` state was corrected. Mobile/coarse-pointer
screens gain large DOM touch controls for dials, bells and keypad. Keyboard
safe activation, partial-code safe clicks, overlapping chime playback, bell
sequence reset, hint counting and win-pose HUD consistency were fixed.
Playtested headless: full solve, wrong dial/code/bells, ledger closeup,
journal, hint, sound and voice toggles, touch controls, desktop, 412px and
360px mobile layouts — 23/23 pass,
0 page errors.

## v4.2 geometry alignment audit
Clock, desk and room geometry re-checked for crooked/misaligned elements and
fixed: pendulum swing contained inside the glass (fixed rod length, clipped
to the door, weights raised clear of the bob arc, centred pivot mount),
finials seated on the arch, winding socket clear of the VI numeral, numerals
on a middle baseline, plinth aligned with the case side. Desk: symbol-dial
wheels re-centred on the panel (were 8px right), side drawers and dial panel
share one top/bottom grid, legs visible and symmetric, ledger untilted on a
stand ledge, candle/magnifier/spectacles/ruler/gears/coins resting on the
desk surface, books edge-aligned, lamp stem vertical with a level shade,
bells spaced without overlap with bottoms on one line and posts clear.
Wall panels and wainscot centred on the back wall, door studs centred on the
door, clock/desk closeups re-centred. Hotspots moved with the new geometry.
Playtested headless full solve (dial -> key -> safe code -> chime bells ->
wind clock): 6/6 pass.

## Controls
Click objects to examine them (closeup), click dials/bells/keypad to use
them, select an inventory item then click where to use it. Keyboard digits
work on the powered keypad; Esc steps back from a closeup.

Built to gun-game-builder standards. **Not submitted — awaiting Gun review.**
