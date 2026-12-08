Build a React client component named DotGlobe: a 3D globe made of many small dots in [color, default the page ink], which you can drag to turn, with markers, capsule labels, and animated routes between places.

Globe
- Land: sample [15000] points on a Fibonacci sphere and keep those that fall on land, tested against simplified coastline rings ([lng, lat]) filled once, even-odd, into a 720 x 360 equirectangular mask.
- Projection: orthographic. Longitude 0 faces the viewer; rotate by yaw around Y, then pitch around X. Radius 40% of the shorter side; a faint disc and rim behind the dots.
- Dots: small squares, alpha and size by depth, batched into a few depth buckets. Far-side dots show faintly at 7%.
- Turning: drag sets yaw and pitch directly (pitch clamped to ±63°); on release the throw coasts out exponentially and an idle spin of [autoRotate, default 8] deg/s eases back in after 1.4 s.

Markers
- { id, lat, lng, label? }: a dot with a slow pulse ring on the canvas, and above it, on a thin stem, a capsule in the DOM with the label and the coordinates (31.2°N 121.5°E).
- Occlusion: visibility = smoothstep(−0.12, 0.18, depth), then eased over time (rate 9/s) so even a fast throw fades rather than cuts. The capsule's opacity, scale (0.7 to 1), blur (up to 6px), and stem height follow it; capsules stack by depth.
- Added markers grow in and removed ones fade out the same way before they unmount.
- [pickable, default true]: a click without dragging inverts the projection to drop a marker; each new pick draws a route from the previous one; [maxPicks, default 4] are kept.

Routes
- { from, to } by marker id: a great circle lifted off the surface by up to 0.05 + 0.3 × (angle / π) in the middle. Segments behind the globe's disc are hidden with a soft edge.
- The route draws itself in over 1.6 s (ease in-out), then a comet flies it every 3.4 s: a bright head with a soft halo and a trail 30% of the route long fading towards the tail. As it lands, a ring pings out from the destination.
- Removed routes retract towards their destination as they fade.

Props: markers, arcs, color, theme, autoRotate, pickable, maxPicks, onPick, initialView, className.

Rules
- One React client component in TypeScript, Canvas 2D, no dependencies. CSS in a <style> tag.
- Move capsules with transforms from the frame loop; never re-render React per frame.
- Pause while off screen. Reduced motion: no spin and no comet; dragging still works.
- A visually hidden list names each marker for screen readers.
Return only the component file.
