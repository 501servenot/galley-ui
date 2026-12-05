Build one React client component, EspressoShot, for a black espresso timer card.

Card
- 320px wide, padding 14px 20px 16px, radius 34px, background #000, soft drop shadow.
- Font: -apple-system / SF Pro, falling back to Inter and system-ui. Tabular numbers.

Scale
- 24 bars, 6.5px wide, 30px tall, radius 3px, spread edge to edge. Each bar is [max, default 30] ÷ 24 seconds.
- Labels at [marks, default 0, 10, 20] above their bars, 11px: #5f5f63 inside pre-infusion, #ececef once passed, #a7a7ac ahead.
- Bar colours: pre-infusion (before [preinfusion, default 3]s) #a8582a; poured #ffa04a; still to come up to [target, default 25]s #e6e6ea; past the target #3a3a3e.
- The leading bar warms continuously from the still-to-come white to the poured orange as its slice of time passes (color-mix in oklab by the fraction), with a soft glow of sin(π·fraction) so it is gone at both ends. It starts and ends exactly at its neighbours' colours, so handing over to the next bar never jumps.
- Bars fade towards both ends: about 55% opacity at the first bar and 25% at the last, full in the middle.
- Colours change over 0.35s.

Bottom row, three columns
- [label, default Espresso], 16px, weight 600, #f39a55.
- A 38px round button: orange core #f08a3c in a darker ring #c9601f, an orange glow that breathes while running. Running it shows a 13px rounded square and calls [onStop]; stopped it shows a play triangle and calls [onStart]. The two icons cross-fade with a small rotation and blur. It presses to 94%.
- Pressing the button sends a light ripple from the press point: a soft warm-white radial gradient that scales from 15% to full and fades over 0.65 s, clipped to the button.
- The time, "18s", 31px, weight 400, #f6a35f, right-aligned. New digits roll in from 45% lower with a 4px blur over 0.45s.

Props, with sample data as defaults
- elapsed 18, target 25, preinfusion 3, max 30, marks, label, running true, onStop, onStart.

Rules
- One file. Put the CSS in a <style> tag inside the component.
- Expose elapsed with role="progressbar" and give the button an aria-label.
- With prefers-reduced-motion, drop the pulse, the glow, and the rolling digits.
