Build a React client component named PixelJelly: a tall assistant card where a long jellyfish made of pixel dots leans across the card, on one surface with the heading and the composer.

Card: fills its parent, radius 22px, padding 22px, one flat background (light #fbfaff, dark #131118). theme="auto" (default) follows a dark or light class on <html>, then prefers-color-scheme.
Top: a two-line heading ("Calm / Intelligence", 26px), a small mono index ("001") on the right, and a muted subtitle. Bottom: a composer with an input, an "Auto" label, and a dark square send button. The composer is part of the surface: a thin outline and a light 3px frost, with the grid showing through.

Pixel field: one canvas behind the whole card (z-index -1).
- A grid of [pixel, default 4] px cells. Each lit cell draws one square, 1px smaller than the cell. Every cell also draws a faint dot (about 7% ink), once into an offscreen canvas, as the background grid.
- Each cell has a density 0..1. It lights up when density beats its 4 x 4 ordered-dither threshold ((2·(c&1)+3·(r&1))%4 · 4 + the same for bit 1, + 0.5, ÷ 16).
- Colour: the orchid palette #A47BFF #D366F2 #FF78C6 #8B6DF2 #C79BFF #EE5FAE #B460E6, picked by height, each cell dithered towards the next colour by a per-cell noise.
- Three opacity levels by density, batched by colour and level.

Jellyfish, on a diagonal: the bell up and to the right (centre about 64% across, a third down), the tentacles trailing down and to the left, the axis leaning about 0.55 rad. Work in its own frame (along the axis, and across it).
- Bell: a tall dome, about twice as long as it is wide, with a bright shell, nine fine ribs running down it, a crown ring, and a hem scalloped by a travelling sine.
- Nine fine strands and two frilly oral arms trail from the hem, the arms longer. A wave travels down each strand and grows with depth; the strands drift slightly behind the swim and taper and fade towards their ends.
- The bell beats (wider and shorter), and each beat pushes it a little along its own axis, so it glides. It leans and drifts slowly, leans towards the pointer, and nearby pixels glow. A few motes drift up slowly.

Smoothness: integrate every clock (phase += dt × speed) instead of t × speed, so changing speed never makes the motion jump.
Asking: sending a question calls [onAsk], clears the input, and swaps the subtitle to "Thinking it over…" with a blur-and-rise. Thinking energy eases in over 0.9 s and out over the last 1.1 s of [think, default 2.6] s: the pulse speeds up gently and three evenly spaced, soft rings breathe out from the bell and fade as they widen. The send button pulses slowly.
Entrance: the heading lines rise out of a blur, one after another.

Props: title (a line break splits the heading), subtitle, index, placeholder, palette, pixel, think, onAsk, theme, className.

Rules:
- One React client component in TypeScript, no extra dependencies. Put the CSS in a <style> tag.
- Pause the frame loop while the card is off screen. Reduced motion: draw one still frame.
- Size from the parent; never assume a fixed viewport.
Return only the component file.
