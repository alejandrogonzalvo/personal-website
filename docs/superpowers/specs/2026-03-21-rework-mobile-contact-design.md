# Mobile Contact Page Redesign

**Date:** 2026-03-21
**Branch:** rework-mobile-contact
**Scope:** Mobile-only (`@media (max-width: 600px)`) changes to `ContactList.css` and layout fix in `contact.astro`.

---

## Problem

The current mobile layout strips the desktop 3D effect and renders only bare icons with all text labels hidden (`display: none !important`). Users cannot identify links without guessing from the icon alone.

Additionally, the existing `@media (max-width: 600px)` block in `contact.astro` has a syntax error: a stray `align-items: flex-start` property and a comment sit outside any CSS rule, between two closing braces. This must be fixed as part of this work.

## Design: Full-Width Icon + Label Rows (Approach A)

Each contact item becomes a horizontal, full-width pill row:

```
┌────────────────────────────────┐
│  [GH]  alejandrogonzalvo    →  │
│  [✉]   alejandro@gonz...    →  │
│  [in]  Alejandro Gonzalvo   →  │
│  [IG]  alejandro_gonzalvo   →  │
└────────────────────────────────┘
```

### Layout

- `.contact-list`: vertical stack, `flex-direction: column`, `gap: 0.75rem`, `width: 100%`, no skew/rotation, `padding: 0`
- `.contact-item-li`: `width: 100%`, `transform: none`, `height: auto`, `margin: 0`
- `.contact-link`: `display: flex`, `align-items: center`, `gap: 1rem`, `padding: 0.875rem 1.25rem`, `width: 100%`, `box-sizing: border-box`
- `.icon-container`: `width: 40px`, `height: 40px`, static position, `flex-shrink: 0`
- `.text`: visible (`display: block`), `flex: 1`, `min-width: 0`, `overflow: hidden`, `text-overflow: ellipsis`, `white-space: nowrap`, `font-size: 1rem`
- Arrow: `::after` pseudo-element with `content: "→"`, scoped **inside** `@media (max-width: 600px)` to prevent desktop regression. `color: var(--text-secondary)`, `flex-shrink: 0`

### `.center-container` fix in `contact.astro`

The `contact.astro` mobile block must change `.center-container` from `width: fit-content` to `width: 100%` (constrained by `max-width: min(400px, 100%)` with `padding: 0 1.5rem`). Without this, the flex rows have no bounded width and `text-overflow: ellipsis` will never trigger.

### Visual Style

- Glass card per row: `background: rgba(255, 255, 255, 0.05)`, `border: 1px solid rgba(255, 255, 255, 0.08)`, `border-radius: 12px`
- No `backdrop-filter` — the contact page background is a solid opaque `var(--bg-color)` (`#0f0f11`); blur would have nothing to operate on and would be invisible. The `rgba(255,255,255,0.05)` tint provides sufficient subtle card contrast against the dark background.
- Active state: `border-color: rgba(255,255,255,0.2)`, icon color shifts to `var(--accent-color)`. Arrow `::after` stays `var(--text-secondary)` on active.
- Transition: `transition: border-color 0.2s ease, background 0.2s ease` on `.contact-link`

### Accessibility

- The `<a>` tags already carry `aria-label` (e.g. "GitHub") in the JSX. The `::after` arrow (`→`) will be overridden by `aria-label` by most screen readers, so no additional aria markup is needed.

### Files Changed

| File | Change |
|------|--------|
| `src/components/ContactList.css` | Replace entire `@media (max-width: 600px)` block |
| `src/pages/contact.astro` | Fix broken mobile CSS block; constrain `.center-container` width on mobile |

### Out of Scope

- Desktop layout: unchanged
- JSX structure in `ContactList.jsx`: unchanged (`.text` span is already rendered, just hidden via CSS — making it visible requires only CSS changes)
- Animation/transition system: unchanged
- `prefers-reduced-motion` and `initial-scale=1` viewport meta: pre-existing issues, not addressed here
