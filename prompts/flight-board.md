Build one React client component, FlightBoard, for a black flight live-activity card.

Card
- 320px wide, padding 17px 22px 16px, radius 34px, background #000, soft drop shadow.
- Font: -apple-system / SF Pro, falling back to Inter and system-ui. Tabular numbers.

Rows, top to bottom
1. City names, 14px, weight 600, #f2f2f4, space-between: [from.city] and [to.city].
2. Codes, 29px, weight 500: [from.code], a track, [to.code]. The track fills the gap with 10px margins and is 11px tall.
   - Filled part: width = progress, a rounded cyan gradient from a deeper tint of [accent, default #5FE3E8] to a lighter one, with a soft glow and a white sheen that slides along it every 2.8s.
   - Rest of the track: a faint fade of the accent.
   - A 22px white airplane pointing right sits at the end of the filled part with a soft white glow.
   - Width and plane position transition over 1.1s, cubic-bezier(0.22, 1, 0.36, 1).
3. Times, 14px, weight 600: [from.time] left, [to.time] right, and the status centred between them in the accent colour, weight 500.

Status
- Use [status] when given. Otherwise build it from [minutesLeft]: "Arrives in 20m", "Arrives in 1h 5m", or "Landed" at zero.
- When the text changes, only the changed characters roll in: from 55% lower, blurred 3px, transparent, over 0.5s.

Props, with sample data as defaults
- from { city: San Francisco, code: SFO, time: 9:59 PM }, to { city: Edmonton, code: YEG, time: 12:59 AM }, progress 0.92, minutesLeft 20, status, accent.

Rules
- One file. Put the CSS in a <style> tag inside the component.
- Expose progress with role="progressbar".
- With prefers-reduced-motion, drop the transitions, the sheen, and the rolling characters.
