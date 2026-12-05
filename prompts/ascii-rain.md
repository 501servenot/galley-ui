Write a React component that fills its box with falling glyph columns.

Glyph set: [glyphs, default 0-9 and A-F]
Column width: one monospace cell at [font size].
Each column: random speed in [min]-[max] cells per second, random start offset.
Head cell: full ink. Trail: [trail length] cells fading to 10% opacity.
Glyphs change at random, about [rate] times per second per column.

Rules:
- One React client component in TypeScript, no extra dependencies.
- Respect prefers-reduced-motion: render one still frame instead of animating.
- Pause the animation loop while the element is off screen.
- Size from the parent; never assume a fixed viewport.
Return only the component file.
