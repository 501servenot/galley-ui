Build a React client component named ThinkingOrbs that paints one AI status orb on a canvas. No packages. Draw filled circles only. Do not stroke rings or meridians.
Props: `state` (default "connecting"), `size` 32 | 64 | 96 | 128 (default 128), `speed` multiplier (default 1), `label` boolean (default true). The canvas is exactly size × size CSS px, backed at devicePixelRatio capped at 2.
Panel: center the canvas, with the label 26px below it. The panel is #ffffff in light themes and #27272a in dark themes. Read the theme from the nearest `dark` / `light` class or data-theme, then fall back to prefers-color-scheme, and repaint when it changes.
Dots: orthographic projection with a spin around Y and a tilt around X. Sort far to near. Each dot has an ink value from 0 to 1. Paint it as grey ink on light themes and invert it (1 - ink) on dark themes, so near dots read dark on white and bright on zinc. Cap alpha at 0.72, or 0.92 for shimmer dots. Near dots are larger. Dot radii scale with (size / 300) ^ 0.6.
Time is seconds × a per-state speed (idle 0.72, working 1.7, connecting 2.15, searching 1.85, solving 1.65, listening 3.8, composing 2.1, responding 2.2, shaping 2.1 at 128px) × the speed prop.
- idle: one Fibonacci shell of about 200 dots that breathes 6% and turns slowly.
- working: a faint shell crossed by two woven bands of parallel strands, turning opposite ways, with bright markers running along them.
- connecting: a lat/long cage in the middle, two small counter-rotating ringed globes on either side, and markers travelling around them.
- searching: a lat/long globe. A meridian sweeps across it as a ripple in dot size, and dots it hasn't reached stay at 45% alpha.
- solving: the lat/long sphere scrambles through 14 eased quarter-turns of slabs, replays them in reverse to solve, then rests 1.2s. The turning slab inks darker.
- listening: latitude rings whose radius follows two sine waves at different tempi, with larger, darker dots on the crests.
- composing: a faint shell plus a sash of about 16 parallel strands on one great circle, undulating with two travelling waves. The sash does not tumble.
- responding: a Fibonacci body plus 25 ribbon strands in three shells that pulse in turn. The front dots shimmer in chunks.
- shaping: about 34 evenly spaced dots on an outline that holds 1.4s, then eases over 0.9s from circle to triangle to square and back. This state does not spin.
Label: 18px bold, 45% grey ink (50% white on dark), with a 2s linear highlight sweep clipped to the text.
Pointer: while the cursor is over the orb, push dots within 55% of the size away from it with a slight twist, growing them up to 16%. Ease the pointer position by 0.2 per frame and the strength by 0.24 in, 0.14 out.
Pause the loop while the canvas is off screen or the tab is hidden. If prefers-reduced-motion, paint the frame at t = 0.6 and stop.
Return only the component file.
