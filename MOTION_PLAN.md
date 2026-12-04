# Motion Design Plan

## Principles and shared implementation

- Keep all essential text and controls in the DOM; animation is decorative and
  never gates navigation, typing, generation, or export.
- Animate `transform` and `opacity` only. Prefer CSS for one-off transitions and
  shared Framer Motion wrappers for repeated reveals and card interactions.
- Add `src/lib/motion.ts` with shared durations/easings and a
  `useReducedMotion` hook. Add reusable `ParallaxLayer`, `ScrollReveal`,
  `TiltCard`, and `FloatingScene3D` components under `src/components/motion/`.
- Use native scrolling by default. Lenis and GSAP/ScrollTrigger are loaded only
  on the landing page and only for desktop users who have not requested reduced
  motion; mobile and reduced-motion users retain ordinary document scrolling.
- The landing page is the only WebGL route. Render a CSS poster immediately,
  then lazy-load an original primitive-only React Three Fiber scene. Cap DPR at
  2; scale particles by device capability; pause while off-screen or hidden;
  render a static poster for small screens, Save-Data, low-power devices,
  reduced motion, or WebGL failure.

## Screen-by-screen plan

| Screen | Effect and library | Fallback | Performance cost |
|---|---|---|---|
| Landing hero and navigation | Three.js + React Three Fiber/Drei for a subtle floating original film-reel scene; Framer Motion header shrink; three transform-only parallax layers | SSR poster/illustration; no canvas for reduced motion, Save-Data, low-power, small screens, or WebGL failure | Three.js chunk is lazy and landing-only; canvas pauses when hidden/off-screen; capped DPR and particles |
| Landing workflow story | GSAP ScrollTrigger changes Idea → Character → Story → Video visuals and progress rail; Lenis for desktop smooth scroll | Mobile uses a normal vertical sequence; reduced-motion users get static steps and native scroll | GSAP/Lenis are dynamically imported on landing only; no scroll hijacking on mobile/reduced-motion |
| Landing examples, metrics, and feature sections | Framer Motion staggered opacity/translate reveals; intersection-triggered count-up; CSS horizontal snap gallery | Content remains visible without JavaScript; reduced motion uses simple/static presentation | Transform/opacity only; no continuous animation or layout measurement loop |
| Sign-in, sign-up, password reset | CSS glow layers and small Framer Motion card entrance/tilt | Static dark background/card; inputs are immediately usable | Small shared motion chunk; no pointer tracking on touch or reduced motion |
| Dashboard | Framer Motion staggered project cards; shared CSS `TiltCard` capped at 8°; transform-only CTA feedback | Static cards and button states; keyboard focus is unchanged | Lazy Framer Motion features; no WebGL or perpetual animation |
| New project, characters, story, scenes, templates, library, settings | Short `ScrollReveal` entrances; `TiltCard` only on non-editing summary cards | Plain DOM layout when motion is reduced or unavailable | Shared motion helpers, no route-specific animation libraries |
| Generation queue | Framer Motion status transitions and transform/opacity progress indicators; small CSS pulse/orbit while work is active | Clear static status and progress text; motion stops for reduced motion | No WebGL; no layout animation; existing actions remain synchronous to the user |
| Final Preview and Export | Brief Framer Motion completion flourish around the ready state | Static ready panel and existing Download Video behavior | No canvas; do not change download, signed URL, or export logic |
| Editor and timeline | CSS hover/focus feedback and brief opacity/transform panel transitions only | Existing editing layout and native controls | No WebGL, parallax, scroll-jacking, or continuous animation |
| Empty, loading, and error states | Shared short CSS/Framer Motion opacity/transform cues | Static state and existing status/error text | One shared implementation; no content hidden during animation |

## Implementation and verification order

1. Landing page and its reusable motion primitives.
2. Auth pages.
3. Dashboard and project/library discovery screens.
4. Generation queue.
5. Final Preview and Export (visual layer only; preserve download logic).
6. Editor and timeline (light motion only).
7. Shared empty/loading/error states and remaining workflow screens.

Each screen group gets its own reviewable commit. After each group, run the
focused tests plus type-check/build as appropriate. Final verification includes
lint, type-check, all existing tests, mobile/desktop Lighthouse for landing and
dashboard, reduced-motion and WebGL-disabled fallbacks, and screenshots at
375px, 768px, and 1440px. Record any unavailable browser/device measurement
instead of claiming it passed.
