Build one React client component, OrderPickup, for a black delivery live-activity card.

Card
- 320px wide, padding 18px 18px 16px, radius 34px, background #000, soft drop shadow.
- Font: -apple-system / SF Pro, falling back to Inter and system-ui. Tabular numbers.

Rows, top to bottom
1. [status, default "Picking up order"] left and "ETA [eta]" right, 14px, weight 600, a light tint of [accent, default #8B5CF0], inset 6px.
2. Track, 28px tall: a 6px rail between two 22px stop badges (store at the start, house at the end).
   - Rail: a dark tint of [accent, default #8B5CF0]. Done part, from the store to [progress]: a gradient from a deep shade to the accent to a light tint.
   - Stop badges: dark with an accent ring and a light accent icon; once reached, solid accent with a white icon.
   - The car is a 34 x 24 light pill with an accent car icon, a 2.5px black outline, and a soft accent shadow under it. The icon bobs 1px.
   - Register --op-p with @property and transition it over 0.9 s, so the rail and car glide together.
3. A 30px round avatar ([avatar] URL, or a soft beige placeholder) and [driver] in 16px white weight 600, then two 56 × 32 pill buttons in 20% white with phone and message icons, calling [onCall] and [onMessage]. Buttons press to 92%.

Changed characters in the status and ETA roll in: from 55% lower, blurred 3px, transparent, over 0.5s.

Props, with sample data as defaults
- status, eta "5:50", progress 0.47, driver "Dave", avatar, accent, onCall, onMessage.

Rules
- One file. Put the CSS in a <style> tag inside the component.
- Give the buttons aria-labels with the driver's name and expose progress with role="progressbar".
- With prefers-reduced-motion, drop the glide, the sheen, the bob, and the rolling characters.
