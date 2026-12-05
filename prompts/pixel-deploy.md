Build one React client component, PixelDeploy: a deploy card where pressing the button sends a coloured pixel wave across the card and the next screen appears inside the wave.

Card
- 344px wide; height = 158px + 36px per panel row (1 to 3 rows). Radius 22px, light theme #f4f4f4 card, #e8e8e8 inset panel, ink #111.
- Top row: title 13px weight 500, meta 12px at 45% ink on the right. A finished screen shows a small green pixel check before the title.
- Figure: the version in a 5 x 7 dot font (3.4px cells, 2.6px dots), with a muted note after it, centred together.
- Inset panel at y 88, 316 wide, radius 12: label (45% ink) and value (weight 500, right) per 36px row, hairlines between rows.
- Button: 312 x 40, radius 20, 16px from the bottom. Black with white text; a finished screen gets a quiet grey button.

How it is drawn
- Paint every screen into a 2D canvas, plus a copy blurred about 4.5px. Upload both copies of the screen you leave and the screen you go to as WebGL textures.
- One fragment shader draws the card. A real transparent <button> sits on top for clicks and focus.

The wave (one fragment shader)
- The wave is a capsule the size of the button. Distance to its front: d = length(vec2(max(|x−cx|−halfStraight, 0)/1.4, y−cy)) − radius, with the front swaying by about 13px along two sines of x.
- Hold to fill: pointer down (or Enter/Space down) starts a fill that sweeps the button from left to right at a steady rate, reaching the right end after [1.2 s]. The fill is pixel cells in the palette, picked by position along the button and inset about 2px from its rim, with a ragged front a few cells wide whose newest cells glow towards white, and a slow shimmer. Gaps between cells are a deep shade of the cell, so the label never shows through.
- Squash: while held, a spring (k 420, damping 34) presses the button towards 0.45 + 0.55·fill. Scale it about its centre by (1 − 2.2%·depth, 1 − 11%·depth): redraw the button in the shader as a squashed capsule, read its pixels from the unsquashed position, antialias its edge, and fill the strip it gives up with the plain card colour, so nothing round it stretches.
- Releasing before the fill is full deploys nothing: the fill drains back to the left about three times faster, the button springs back, and no wave plays.
- Full and still held: the button trembles by at most 0.35px (0.2px vertically), re-picked 30 times a second. No dots round it.
- Releasing a full hold deploys: move to the next screen, let the button pop back on a loose spring (k 620, damping 12) that overshoots, dissolve the fill cell by cell over 0.45 s, and kick a card spring (k 300, damping 8.5) that wobbles the card like jelly, width against height.
- The wave launches on that release. Its sway and push are multiplied by a struck-spring ring e^(−2.6t)·sin(11t).
- Then the radius grows well past the farthest corner over 2.3 s on 1−(1−t)^4.6.
- Smoothness: every effect is a weight, never an on/off switch. Blend the sharp read and the cell read by weight, fade the pull across the front, and scale all wave effects by a settle factor that eases in over 0.12 s and out between 0.95 s and 1.45 s after launch (colour and the edge rim a little earlier), so the end is quick and clean but never a cut. At settle 0 the frame must equal the card at rest, so the end never jumps. Draw the first frame before the loop starts.
- Grid cells of [pixel, default 3.2]px. Near the front (a Gaussian about 54px ahead, 144px behind) each cell reads the screen once at its centre, so the screen becomes pixels. It is pushed along the front by up to 20px, softened with the blurred copy, ghosted a little, and quantised to 7 levels with a 4 x 4 ordered dither. The card shows between the squares.
- Inside the front (dithered per cell) show the next screen; outside, the old one.
- Coloured pixels from [palette, default orchid purples and pinks] cover a band round the front, picked by angle with dithered blends, flickering slightly.
- A dithered rim of the same colours runs round the card's rounded edge, thicker in drifting lumps, fading out as the wave settles.

Props
- screens: { title, meta?, figure, note?, rows: [label, value][], action, done?, announce? }[]. Defaults to Deploy 2.5.0, then Live in production.
- index (controlled), onAction(next, from), palette, pixel, theme ("light" | "dark").

Rules
- One file, no packages. Put the CSS in a <style> tag inside the component.
- Announce each new screen in an aria-live region. Disable the button while the wave runs.
- A plain click with no hold (assistive tech, reduced motion) deploys straight away.
- With prefers-reduced-motion, or without WebGL, switch screens without the wave.
