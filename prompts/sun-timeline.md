Build one React client component, SunTimeline, for a black sunset card.

Card
- 320px wide, padding 18px 20px 17px, radius 36px, background #000, soft drop shadow.
- Font: -apple-system / SF Pro, falling back to Inter and system-ui. Tabular numbers.

Layout: three columns in the ratio 95 : 45 : 75 with 5px gaps, used by all three rows.
1. Titles, 13px: [labels, default Now, Sunset, Dusk]. The first is white, weight 600, left-aligned with 12px inset; the others #8e8e93, centred.
2. Pills, 36px tall, fully rounded:
   - Day: #4B9BF3 → #86B3F1 → #D9C6D6 → #F5CC98, drifting slowly side to side.
   - Golden hour: #F9C07D → #F59B6C.
   - Dusk: #F2707C → #C65B8E → #6E4DB8 → #3A3AA6, with four 3px white stars on the right that twinkle.
   - A 22px glowing white sun sits in the day pill. Its position = 1 − (minutes to sunset ÷ [window, default 75]), kept inside the rounded ends, gliding over 1s.
3. Values, 13px: now as "5:50 PM" in white weight 600, the time to sunset as "in 57m" (or "in 1h 5m", or the sunset time once it has passed), and dusk as "8:12".

Changed characters roll in: from 55% lower, blurred 3px, transparent, over 0.5s.

Props, with sample data as defaults
- now 5:50 PM, sunset 6:47 PM, dusk 8:12 PM (Date objects), window 75, labels.

Rules
- One file. Put the CSS in a <style> tag inside the component.
- With prefers-reduced-motion, drop the drift, the twinkle, the glide, and the rolling characters.
