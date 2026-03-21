# Mobile Contact Page Redesign

**Date:** 2026-03-21
**Branch:** rework-mobile-contact
**Scope:** Mobile-only (`@media (max-width: 600px)`) changes to `ContactList.css` and minor layout adjustments in `contact.astro`.

---

## Problem

The current mobile layout strips the desktop 3D effect and renders only bare icons with all text labels hidden (`display: none !important`). Users cannot identify links without guessing from the icon alone.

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

- `.contact-list`: vertical stack, `gap: 0.75rem`, full width, no skew/rotation
- `.contact-item-li`: full width, `transform: none`
- `.contact-link`: `display: flex`, `align-items: center`, `gap: 1rem`, `padding: 0.875rem 1.25rem`
- `.icon-container`: `width/height: 40px`, static position, accent color on active
- `.text`: visible, `flex: 1`, truncate with ellipsis for long handles, `font-size: 1rem`
- Arrow (`→`): added via CSS `::after` pseudo-element, `color: var(--text-secondary)`

### Visual Style

- Glass card per row: `background: rgba(0,0,0,0.4)`, `border: 1px solid rgba(255,255,255,0.08)`, `border-radius: 12px`, `backdrop-filter: blur(8px)` — matches the hero card aesthetic
- Active state: border brightens to `rgba(255,255,255,0.2)`, icon shifts to `var(--accent-color)`
- No hover cascade effect (touch device — not applicable)

### Files Changed

| File | Change |
|------|--------|
| `src/components/ContactList.css` | Replace `@media (max-width: 600px)` block |
| `src/pages/contact.astro` | Ensure `.center-container` is full-width on mobile (minor padding tweak) |

### Out of Scope

- Desktop layout: unchanged
- JSX structure in `ContactList.jsx`: unchanged (text span is already rendered, just hidden via CSS)
- Animation/transition system: unchanged
