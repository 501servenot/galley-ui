Create a React text component that decodes into its final string.

Props: text, duration in ms, glyph set.
Start: every non-space character shows a random glyph.
Reveal: lock characters left to right across the duration.
Before a character locks it cycles [cycles] random glyphs.
Spaces and punctuation never scramble.
Expose replay() through a ref.

Rules:
- One React client component in TypeScript, no extra dependencies.
- Respect prefers-reduced-motion: render one still frame instead of animating.
- Pause the animation loop while the element is off screen.
- Size from the parent; never assume a fixed viewport.
Return only the component file.
