Build one React client component, CityLine, for a black transit-line card.

Card
- 320px wide, padding 21px 26px 19px, radius 40px (a soft pill), background #000, soft drop shadow.
- Font: -apple-system / SF Pro, falling back to Inter and system-ui.

Track
- An 8px rounded line in a gradient of [colors, default #D7F171, #5FCB7A, #239A79], inside a 14px row. Stops sit evenly from end to end, inset 7px so the end stops sit inside the caps.
- The whole line shows at 28% opacity; the ridden part (start to the train) is a full-colour copy clipped with clip-path, with a soft glow in the colour under the train.
- Stops: 6px dots. Passed stops are dark solid notches in the line; stops ahead are open rings.
- The train is an 18 x 12 white capsule with a 2.5px black outline and a glow in the colour of the line under it. A thin ring pings out from it every 2.2 s.
- Register --cl-p (position 0–1) with @property and transition it over 0.9 s, so the train, the lit line, and the glow glide together, even when position updates in steps.

Labels
- 14px, weight 600, under each stop. The first is left-aligned at the start, the last right-aligned at the end, the rest centred.
- Each label brightens towards white as the train nears it (closeness = 1 − |i − position| · 1.6). Passed stops take a light tint of the start colour; stops ahead wait in a light tint of the end colour.

Props, with sample data as defaults
- stops ["Harajuku", "Shibuya", "Ebisu"], position 1 (a stop index; fractions sit between stops), colors.

Rules
- One file. Put the CSS in a <style> tag inside the component.
- Expose the position with role="progressbar" and aria-valuetext set to the nearest stop.
- With prefers-reduced-motion, drop the glide and the pulse.
