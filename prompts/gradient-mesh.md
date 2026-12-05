Compose an animated gradient mesh background in React and CSS.

Colors: [four colors].
Fields: four absolutely positioned circles, blur [blur]px, mix-blend-mode multiply.
Motion: each field orbits its anchor on a different period between 14 and 26 s.
Grain: an SVG feTurbulence overlay at [opacity] opacity.
Content slot: children render above the fields.

Rules:
- One React client component in TypeScript, no extra dependencies.
- Respect prefers-reduced-motion: render one still frame instead of animating.
- Pause the animation loop while the element is off screen.
- Size from the parent; never assume a fixed viewport.
Return only the component file.
