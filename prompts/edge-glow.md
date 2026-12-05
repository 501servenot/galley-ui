Build a React client component named EdgeGlow: the glowing, colour-flowing rim an assistant shows around a screen while it listens.

Frame: the component wraps children and reads its own CSS border radius, so the glow hugs rounded corners.
Rendering: one WebGL fragment shader over a full-frame canvas on top of the children, pointer-events none, transparent background, premultiplied alpha.

Rim
- e = distance inside the rounded rectangle in CSS px (exact signed distance). Four layers: a thin core exp(-(e/2.4)²) at 1.05, a mid band (7px) at 0.68, a wide band (15px) at 0.38, and a haze exp(-e/26) at 0.13, plus a touch of white in the core.
- Corners: the exact distance creases along the corner diagonals, which shows in the deep layers. For the wide band and the haze, use a soft minimum of the two side distances instead (k = 24 px for the wide band, 80 px for the haze), taking the larger of that and e.
- Colours: [colors, default #BC82F3 #F5B9EA #8D9FFF #AA6EEE #FF6778 #FFBA71 #C686FF], looped round the frame by the angle of the point in a box squashed to a square, so they flow evenly along sides and corners. Each layer drifts at its own speed. Band widths breathe ±12%.
- Saturation: sum the layers, then alpha = 1 − e^(−1.25 · sum) and scale the colour by alpha ÷ sum. The rim keeps its hues instead of clipping to a white line.

Activation wave (learned from a wave transition, not pixel styled)
- Turning active on sends a front up from the bottom centre over [waveDuration, default 1.5] s. Its progress is an underdamped spring's step response, 1 − e^(−d·x)(cos ωx + d/ω · sin ωx) with ω = 6.5 and d = 3.2 + (1 − [bounce, default 0.6]) · 5, so it eases off the line, shoots up, runs a little past the top, swings back, and settles. The front is the distance from the bottom centre in a frame squashed so it is a wide arc (x ÷ 0.62 of the width, y ÷ the height), its edge swaying with two sines.
- The rim lights only behind the front, with a soft 0.24 edge, so the glow climbs the sides and meets at the top.
- A broad, soft band rides the front: a wide wash of colour behind it (a Gaussian about 0.2 of the screen wide) and a gentle glow at its edge, only lightly mixed towards white. No thin line. It fades in over the first 12% and out from 60% to 130% of the duration.
- The screen content never moves or scales.
- Turning off fades the rim over 0.5 s.

Props: active, colors, speed, thickness, wave, waveDuration, bounce, className, children.

Rules:
- One React client component in TypeScript, no extra dependencies.
- Respect prefers-reduced-motion: no wave or flow; the still rim fades in and out.
- Stop the frame loop while the frame is off screen or nothing is moving.
- Size from the parent; never assume a fixed viewport.
Return only the component file.
