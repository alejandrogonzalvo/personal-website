# Mobile Scroll-Driven Tilt + Shine for Project Cards

**Date:** 2026-03-21
**Status:** Approved
**Scope:** `src/components/Projects.astro` — script block + CSS changes

---

## Problem

The project cards have a physics-based hover effect (tilt + diffuse shine) that requires a pointer device. On mobile, `mousemove` never fires, so the effect is invisible.

---

## Goal

On touch/mobile devices, drive the same tilt and shine effect using scroll instead of mouse:

- **Shine** follows the card's vertical position in the viewport (position-based).
- **Tilt** follows the user's scroll speed (velocity-based).

The existing physics interpolation loop remains unchanged.

---

## Design

### Detection

`window.matchMedia('(pointer: coarse)')` evaluated once at script execution time.

### Shine Position (position-based)

Each animation frame, for each visible card (`rect.top < window.innerHeight && rect.bottom > 0`):

```
relY   = (rect.top + rect.height / 2) - window.innerHeight / 2
lightY = Math.max(0, Math.min(rect.height, rect.height / 2 - relY * 0.5))
lightX = rect.width / 2
```

Cards off-screen skip this update but still receive `target.y` (tilt). A card accumulating tilt while off-screen will animate into its resting position as it enters the viewport — this is intentional.

On mobile, cards scroll vertically with the page (`window.scrollY`), not inside the horizontal-scroll flex container used on wider viewports.

### Tilt (velocity-based)

`scrollDelta` is written by a `scroll` event listener and decayed by a single `decayDelta` rAF loop. Per-card `update()` loops only read it.

The `decayDelta` loop uses a threshold to snap `scrollDelta` to exactly 0 once small enough, preventing the floating-point asymptote from keeping `target.y` permanently non-zero and the cards from fully settling.

All rAF loops (one `decayDelta` + one per card) are cancelled together on visibility change.

```js
let lastScrollY = window.scrollY;
let scrollDelta = 0;
const allFrames: number[] = []; // collect handles for batch cancellation

if (isMobile) {
    window.addEventListener('scroll', () => {
        const current = window.scrollY;
        scrollDelta = Math.max(-60, Math.min(60, current - lastScrollY));
        lastScrollY = current;
    }, { passive: true });

    let decayFrame: number;
    const decayDelta = () => {
        scrollDelta = Math.abs(scrollDelta) < 0.01 ? 0 : scrollDelta * 0.85;
        decayFrame = requestAnimationFrame(decayDelta);
        allFrames[0] = decayFrame;
    };
    decayFrame = requestAnimationFrame(decayDelta);
    allFrames[0] = decayFrame;

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            allFrames.forEach(f => cancelAnimationFrame(f));
        } else {
            // Restart decayDelta; per-card update() loops restart themselves
            decayFrame = requestAnimationFrame(decayDelta);
            allFrames[0] = decayFrame;
            cards.forEach((_, i) => {
                // per-card loops restart via their own update() — see below
            });
        }
    });
}
```

Per-card `update()` reads `scrollDelta` read-only:

```
target.y = scrollDelta * 3    // max ~9 degrees at ±60 px cap
target.x = 0
```

### Shine Visibility

```js
const opacity = Math.min(Math.abs(scrollDelta) / 10, 1);
circleLight.style.background = `radial-gradient(circle at ${lightX}px ${lightY}px, rgba(255,255,255,0.15), transparent 300px)`;
circleLight.style.opacity = String(opacity);
```

`transition: opacity 0.2s` on `.circleLight` is disabled for mobile via `@media (pointer: coarse)`.

---

## CSS Changes

The three bare `:hover` rules at lines 249-251, 279-281, and 296-298 of the existing file must be **deleted** and replaced with the `@media (pointer: fine)` versions below. If both the bare rules and the media-query versions coexist, the bare rules win on desktop (equal specificity, later source order) and the media query has no effect.

```css
/* DELETE from file:
.project-item:hover .bg           { opacity: 0.4; }
.project-item:hover .block        { box-shadow: 0 20px 50px rgba(0,0,0,0.5); }
.project-item:hover .circleLight  { opacity: 1; }
*/

/* REPLACE WITH: */
@media (pointer: fine) {
    .project-item:hover .bg           { opacity: 0.4; }
    .project-item:hover .block        { box-shadow: 0 20px 50px rgba(0,0,0,0.5); }
    .project-item:hover .circleLight  { opacity: 1; }
}

@media (pointer: coarse) {
    .circleLight { transition: none; }
}
```

---

## Implementation Structure

```js
const isMobile = window.matchMedia('(pointer: coarse)').matches;
let lastScrollY = window.scrollY;
let scrollDelta = 0;
const allFrames: number[] = [];

if (isMobile) {
    window.addEventListener('scroll', () => {
        const current = window.scrollY;
        scrollDelta = Math.max(-60, Math.min(60, current - lastScrollY));
        lastScrollY = current;
    }, { passive: true });

    let decayFrame: number;
    const decayDelta = () => {
        scrollDelta = Math.abs(scrollDelta) < 0.01 ? 0 : scrollDelta * 0.85;
        decayFrame = requestAnimationFrame(decayDelta);
        allFrames[0] = decayFrame;
    };
    decayFrame = requestAnimationFrame(decayDelta);
    allFrames[0] = decayFrame;

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            allFrames.forEach(f => cancelAnimationFrame(f));
        } else {
            decayFrame = requestAnimationFrame(decayDelta);
            allFrames[0] = decayFrame;
        }
    });
}

let cardIndex = 0;
cards.forEach(card => {
    const cardIdx = ++cardIndex;
    // ... per-card state (target, current, etc.) ...

    if (!isMobile) {
        card.addEventListener('mousemove', ...);   // desktop only
        card.addEventListener('mouseleave', ...);  // desktop only
    }

    const update = () => {
        if (isMobile) {
            // scrollDelta: read-only here
            target.x = 0;
            target.y = scrollDelta * 3;

            if (circleLight) {
                const rect = card.getBoundingClientRect();
                const isVisible = rect.top < window.innerHeight && rect.bottom > 0;
                if (isVisible) {
                    const relY = (rect.top + rect.height / 2) - window.innerHeight / 2;
                    const lightY = Math.max(0, Math.min(rect.height, rect.height / 2 - relY * 0.5));
                    const lightX = rect.width / 2;
                    const opacity = Math.min(Math.abs(scrollDelta) / 10, 1);
                    circleLight.style.background = `radial-gradient(circle at ${lightX}px ${lightY}px, rgba(255,255,255,0.15), transparent 300px)`;
                    circleLight.style.opacity = String(opacity);
                } else {
                    circleLight.style.opacity = '0';
                }
            }
        }
        // existing physics interpolation and transform — unchanged
        animationFrame = requestAnimationFrame(update);
        if (isMobile) allFrames[cardIdx] = animationFrame;
    };

    update();
});
```

**Dead code note:** `isHovering` and `mouse` variables are unused in `update()`. Left untouched.

---

## Affected File

`src/components/Projects.astro`:

| Section | Change |
|---|---|
| Script | `isMobile`, `lastScrollY`, `scrollDelta`, `allFrames` before `cards.forEach`; scroll listener + `decayDelta` with threshold + `visibilitychange` batch cancel; mobile branch in `update()` with per-card frame tracking |
| CSS | Delete three bare `:hover` rules; replace with `@media (pointer: fine)` versions; add `@media (pointer: coarse) { .circleLight { transition: none } }` |

---

## Out of Scope

- Experience timeline cards (no tilt/shine effect there).
- Horizontal tilt on mobile (no horizontal scroll source).
- Gyroscope / device orientation API.
- `will-change: transform` (3 cards within budget).
