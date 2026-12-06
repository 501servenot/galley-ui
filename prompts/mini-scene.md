Build a React client component named MiniScene: a tiny looping UI scene on a soft sky, the kind you put on a feature card to show in one glance what a step does.

Surface: fills its parent. A sky from #8fd0fb at the top through #5a86d8 to #1f55c6 at the bottom, a haze of #a7a6dc in the top-left corner, and a faint white dot grid (12px pitch, about 28% opacity) that fades in towards the bottom. Dark theme: the same sky at dusk (#34447f, #6a5aa6, #3553b4, #1c3c9e). theme="auto" (default) follows a dark or light class on <html>, then prefers-color-scheme.

Scaling: the scene is laid out in em on a 24em x 18em stage, centred. The root is a size container and the stage's font size is min(100cqw / 24, 100cqh / 18, 21px), so a scene keeps its proportions at any size.

Pieces, drawn with plain elements:
- Glass: rgb(255 255 255 / 0.14), a 0.1em inner ring at 30% white, an 0.8em backdrop blur, a soft blue drop shadow, radius 1.2em.
- Text is never real text: lines are 0.5em-high rounded bars in white at 45–75%.
- A cursor: a small white arrow with a dark outline and a drop shadow, placed at the corner of the thing it presses.

Clock: every animation in a scene runs on one duration [duration, default 4.8] s, loops forever, and is timed by keyframe percentages, so the parts stay in sync. The press lands at 41% in every scene: the cursor glides in from the bottom right over the first third, dips to 0.82 scale at 41%, rests, then leaves and fades from 68% to 88%.

Scenes [scene, default "copy"]:
- play: a card with the warm gradient #ffd2a1 → #ff9a6b → #f37aa3 → #b99cf0 and a blurred thumbnail and two lines inside, rocking between −3° and 2°; under it a glass pill with a play icon and a progress bar that fills over the loop.
- copy: a glass sheet of four lines and a white Copy pill in its corner. The cursor taps it; the pill squeezes, its label crossfades to Copied, and the lines brighten to white with a faint 0.3em halo, as if selected, until 84%.
- send: a glass input whose two lines type themselves in (scaleX from the left, the second after the first), the send button presses at 52% and turns white with a blue arrow, the lines vanish, and a white chat bubble springs up above the input.
- upload: a dashed drop zone; a white file with a folded corner is dragged in from the top right by the cursor, tilts and lands, the zone lights while it hovers, a progress bar fills from 38% to 78%, and a white check badge pops at the file's corner.
- search: a glass search field; the query types in steps with a blinking caret, then three result rows (a gradient thumbnail and two lines) rise in one after another, and the first one highlights.
- toggle: a glass settings panel with three rows; the cursor flips the middle switch on: the track fills white, the knob springs across and turns blue, and its label brightens. The others stay as they are, one on and one off.
- notify: a glass app card with a bell; a white toast drops in from above and lands just over the card with a spring, the bell swings, and a coral badge pops on it.
- like: a glass post with a gradient image; the cursor taps the heart, which squeezes, swells to 1.3 and fills pink, six dots burst out round it, and the count rolls from 23 to 24.
Each scene settles back to where it started before the loop ends, so the loop has no jump.

Props: scene, duration, colors (four sky colours, top to bottom), theme, paused, className.

Rules:
- One React client component in TypeScript, no extra dependencies. Keyframes only, no animation loop in JavaScript. Put the CSS in a <style> tag and prefix its classes.
- Only animate transform, opacity, colours and shadows, except the search query's width.
- Pause the animations while the scene is off screen (IntersectionObserver) or when paused is set.
- Reduced motion: hold every scene on its finished frame (about two thirds through the loop).
- The scene is decorative: aria-hidden.
Return only the component file.
