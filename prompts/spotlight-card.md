Create a React spotlight card with a week of daily bars.

Card: radius 18px, padding 20px, tabular numbers. Themes via CSS variables: dark (#1b1b1d) and light (white with a soft shadow; bars run from a soft lilac to a rich purple, and the hovered bar deepens instead of brightening). theme="auto" (default) follows a dark or light class on <html>, then prefers-color-scheme.
Spotlight: a radial gradient at the pointer, radius 220px, in [accent] at 18% on the surface, and a brighter one (180px) on a 1px masked border. Write the pointer position into CSS variables so React does not re-render on move. Fade the glow out over 300 ms when the pointer leaves; no glow on touch.

Top left: a small uppercase [title], a big number, and a muted note. At rest the number is the week's total and the note is a hint.
Bars: seven columns, one per day, with short day letters (M T W T F S S) underneath. Bar height is value ÷ max. Colour runs from a pale tint of [accent] for low days to a deep shade of it for the tallest, mixed in oklab by (value ÷ max)².
Hover: each whole column (the bar, the space above it, and its label) is the target. The hovered bar lifts to scaleY 1.06, brightens, and gets a soft accent glow; its label turns white; the other columns dim to 45%.
While a day is hovered, the heading becomes the day's name, the number becomes that day's value, and the note becomes its share of the week. Only the characters that change animate: they rise 0.5em out of a 4px blur over 0.42 s. The heading and note swap with a short blur and rise. Leaving the chart restores the totals.
Bars grow up from the baseline on mount, 45 ms apart.
Props: title, days ({ label, name?, value }[]), accent, format, note, theme, className.

Rules:
- One React client component in TypeScript, no extra dependencies.
- Columns are buttons with labels; focus shows the same state as hover.
- Respect prefers-reduced-motion: no growth, rolls, or swaps; every state stays.
- Size from the parent; never assume a fixed viewport.
Return only the component file.
