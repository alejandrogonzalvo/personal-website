# Mobile Scroll-Driven Tilt + Shine for Project Cards

**Date:** 2026-03-21
**Status:** Approved
**Scope:** `src/components/Projects.astro` — script block only

---

## Problem

The project cards have a physics-based hover effect (tilt + diffuse shine) that requires a pointer device. On mobile (touch screens), `mousemove` never fires, so the effect is invisible.

---

## Goal

On touch/mobile devices, drive the same existing tilt and shine effect using scroll events instead of mouse events:

- **Shine** follows the card's vertical position in the viewport (position-based).
- **Tilt** follows the user's scroll speed (velocity-based).

The existing physics interpolation loop remains unchanged.

---

## Design

### Detection

Use `window.matchMedia('(pointer: coarse)')` to detect touch devices. This correctly identifies mobile/tablet regardless of viewport width and avoids firing both paths on hybrid devices.

### Input Mapping

| Desktop input | Mobile equivalent |
|---|---|
| Mouse X offset from card center | Fixed at 0 (no horizontal tilt) |
| Mouse Y offset from card center | Scroll velocity × factor |
| Shine X position | Card center X (`rect.width / 2`) |
| Shine Y position | Mapped from card's viewport progress |
| Scale target | 1 (no pop on mobile) |
| Z target | 0 (no z-pop on mobile) |

### Shine Position (position-based)

Each animation frame, for each visible card:

```
cardCenterY     = rect.top + rect.height / 2
viewportCenterY = window.innerHeight / 2
relY            = cardCenterY - viewportCenterY     // negative = card above center, positive = below
lightY          = rect.height / 2 - relY * 0.5     // clamped to [0, rect.height]
lightX          = rect.width / 2
```

The radial gradient is updated on every animation frame (not only on scroll events) so it tracks smoothly even when the page is mid-deceleration (momentum scroll).

### Tilt (velocity-based)

```
scrollDelta  = window.scrollY - lastScrollY         // px/frame
target.y     = scrollDelta * 3                      // feeds rotateX via existing physics
target.x     = 0
lastScrollY  = window.scrollY
```

`target.y` returns to 0 every frame that is not actively scrolling, so the physics loop naturally springs the card back flat within ~10 frames (matching the existing interpolation divisor of 10).

### Shine Visibility

On desktop, `circleLight` opacity is 0 at rest and 1 on hover. On mobile, opacity is driven by scroll speed:

```
opacityTarget = Math.min(Math.abs(scrollDelta) / 10, 1)
```

This fades the shine in as scrolling starts and fades it out when the user stops, avoiding a persistent glow when the page is still.

### No structural changes

- No new elements, classes, or CSS added.
- No changes to the physics loop (`update()` function).
- No changes to desktop behaviour.
- Mobile path is entirely additive: the `mousemove`/`mouseleave` listeners are only registered when `pointer: fine` is detected.

---

## Affected File

| File | Change |
|---|---|
| `src/components/Projects.astro` | Replace unconditional mouse listeners with conditional branching on `pointer: coarse` / `pointer: fine` |

---

## Out of Scope

- Experience timeline cards (no tilt/shine effect exists there).
- Horizontal tilt on mobile (no horizontal scroll source).
- Gyroscope / device orientation API.
