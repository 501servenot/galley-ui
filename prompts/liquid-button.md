Build a React client component named LiquidButton: a WebGL2 optical liquid glass button. Clear glass bends what lies behind it along a curved bezel; tinted glass takes your colour with translucent bevel edges. Held and dragged, it stretches like gel on a rubber band. When onAction is given (or droplet is enabled), a separate floating glass droplet stretches in on a smooth-min liquid neck and melts into the body while the action runs.

Optical shader (WebGL2 canvas behind the button, padded ~26px all round for shadow, gel pull, and droplet travel)
- Signed distance field: a rounded box for the body (following the button's CSS border-radius) and, when droplet is active, a circle joined with a polynomial smooth minimum smin(dBody, dDrop, uBlend). Antialias the mask with fwidth(d) and premultiplied alpha.
- Backdrop capture (clear glass): paint visible DOM layers behind the button (nearest opaque ancestor surface, rounded colour blocks, blurs, borders, images, and text within the padded rect, skipping the button itself) into an offscreen 2D canvas and upload as uBackdrop. Recapture on ResizeObserver, theme class change, and pointerenter.
- Circular-arc bezel refraction (clear glass): for normalized depth x = clamp(-d / bevel, 0, 1), dome height is h = sqrt(1 - (1 - x)^2). Pull sample coordinates inwards along a corner-smoothed gradient by bevel * 0.82 * (1 - sqrt((2 - x) * x)), add subtle dome magnification, split R/G/B slightly along the pull for chromatic dispersion, gather a 9-tap golden-angle rim frost, boost saturation 1.2x, and mix with uTint by tint (default 0.14).
- Tinted glass: fill with uTint (default #0a6cff), thinning subtly towards the underlying surface colour along the outer bevel.
- Glass lighting (no central Phong plastic blob):
  1. Sub-rim refractive absorption band and mid-bevel contour just inside the edge for 3D thickness.
  2. Crisp ~1.2px specular rim gleam lit from the upper-left with a softer echo on the opposite lower-right rim, leaning dynamically towards the cursor angle on hover, plus grazing Fresnel sheen.
  3. Warm caustic light pooling inside the bottom bevel.
  4. Contact light pool where the pointer presses (and radial inner radiance on success swell), plus a two-layer tight + ambient drop shadow that fades before the canvas border.

Motion & states (one requestAnimationFrame loop on springs, sleeping at 0 fps when settled)
- Hover and press gently swell the bead; hold-and-drag (pull, default true) follows on a rubber band up to 9.5px, stretching along the drag and thinning across it to preserve volume, then swings back like gel (k 300, c 11) on release.
- Async droplet flow (onAction): idle floats the droplet beside the body; press pulls it in (body width k 220 c 24, drop x k 155 c 17) while widening uBlend with travel speed to form a liquid neck, turning a spinner while pending, swelling (k 185 c 14) and drawing a checkmark on success, and splitting off again on resetKey, resetAfter, or error.
- Plain-text label changes come in letter by letter from a 6px blur (16ms stagger); initial mount renders still.

Props
- material ("clear" | "tinted", default "clear"), tint (0..1, default 0.14), color (default "#0a6cff"), size ("sm" | "md" | "lg" | "xl" | number, default "lg"), icon, iconPosition ("start" | "end"), pull (default true), droplet (default Boolean(onAction)), onAction, onActionError, pendingLabel, successLabel, errorLabel, resetKey, resetAfter, children, and native button attributes.

Rules
- One React client component in TypeScript, zero external dependencies, CSS in a <style> tag inside @layer components, plus a CSS backdrop-filter fallback if WebGL2 is unavailable.
- Real <button>: pending sets aria-busy; pending/merged sets aria-disabled so focus stays; live status region announces state changes; prefers-reduced-motion disables springs and gel stretch.
Return only the component file.
