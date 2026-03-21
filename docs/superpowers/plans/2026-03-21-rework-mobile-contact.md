# Mobile Contact Page Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the broken, icon-only mobile contact layout with full-width glass card rows showing icon + handle + arrow.

**Architecture:** CSS-only change — the JSX already renders the `.text` span, it's just hidden on mobile. Fix `contact.astro`'s broken mobile CSS block and constrain `.center-container` width, then replace `ContactList.css`'s mobile block with the new row design.

**Tech Stack:** Astro, CSS (no JS changes), React (ContactList.jsx — untouched)

**Spec:** `docs/superpowers/specs/2026-03-21-rework-mobile-contact-design.md`

**Dev server:** `npm run dev -- --port 4322` (run from the worktree root)

---

### Task 1: Fix broken CSS in `contact.astro`

**Files:**
- Modify: `src/pages/contact.astro:88-128`

The existing `@media (max-width: 600px)` block has stray declarations outside any rule (lines 104–119) and an orphaned comment block + bare `}` (lines 120–128). Use an exact text replacement matching the full broken block.

- [ ] **Step 1: Replace the entire broken mobile block**

In `src/pages/contact.astro`, replace this exact text (lines 88–128):

```css
    @media (max-width: 600px) {
        h1 {
            font-size: 2rem;
            margin: 0;
        }
        .contact-item {
            font-size: 1rem;
            padding: 0.25rem;
        }
        .contact-list {
            margin: 0; /* Let gap handle it */
        }
        .center-container {
            align-items: center;
            gap: 3rem; /* Slightly tighter on mobile if needed, or keep 4rem */
        }
            align-items: flex-start; /* Keep list left-aligned on mobile?
                                        User said "Center" generally.
                                        Let's stick to center-container align-items: center for icon+text block?
                                        But icon+text looks best if start-aligned relative to each other.
                                        "fit-content" container is centered.
                                        Inside it, if we center, the rows might zigzag if lengths vary.
                                        But we want the block centered.
                                        Let's keep items flex-start within the fit-content container.
                                        Wait, "Center and a bit down get in touch".
                                        If I center `h1` in `center-container` (which is `fit-content` and holds the list),
                                        and `center-container` is centered in `main`.
                                        The list sets the width of `center-container`.
                                        So `h1` centered means centered relative to the list width. This is correct.
                                     */
             align-items: center; /* Enforce centering */
        }

        /* Ensure list itself is not centered items if we want icon alignment */
        /* .contact-list is inside .center-container.
           .contact-list has align-items: flex-start.
           So rows align left relative to the list block.
           The list block is inside `center-container`.
           If `center-container` aligns center, the list block is centered.
           This works. */
    }
```

With this clean replacement:

```css
    @media (max-width: 600px) {
        h1 {
            font-size: 2rem;
            margin: 0;
        }
        .center-container {
            width: 100%;
            max-width: min(400px, 100%);
            padding: 0 1.5rem;
            align-items: center;
            gap: 3rem;
            box-sizing: border-box;
        }
    }
```

- [ ] **Step 2: Verify the page loads without CSS errors**

Open http://localhost:4322/contact in a browser. Check the devtools console for CSS parse errors. Resize to ≤600px viewport width and confirm the "Get in Touch" heading and back arrow are visible and centered.

- [ ] **Step 3: Commit**

```bash
git add src/pages/contact.astro
git commit -m "fix: clean up broken mobile CSS block in contact page"
```

---

### Task 2: Rewrite mobile styles in `ContactList.css`

**Files:**
- Modify: `src/components/ContactList.css:118-200`

Replace the entire `@media (max-width: 600px)` block (lines 118–200, inclusive of the final `}` on line 200). The desktop styles above line 117 are untouched.

**Note on icon size:** The current mobile block uses `font-size: 2rem` and `width/height: 48px` for the icon. The new design uses `font-size: 1.5rem` and `40px` — intentionally more compact to fit the row layout.

- [ ] **Step 1: Replace the entire mobile media block**

In `src/components/ContactList.css`, replace from the line `/* Mobile responsive adjustments - Clean List View */` through the final closing `}` of the file (lines 117–200) with:

```css
/* Mobile: full-width icon + label rows */
@media (max-width: 600px) {
    .contact-list {
        flex-direction: column;
        align-items: stretch;
        gap: 0.75rem;
        width: 100%;
        padding: 0;
        margin: 0;
    }

    .contact-item-li {
        width: 100%;
        height: auto;
        margin: 0;
        transform: none;
        list-style: none;
    }

    .contact-link {
        display: flex;
        align-items: center;
        gap: 1rem;
        padding: 0.875rem 1.25rem;
        width: 100%;
        box-sizing: border-box;
        text-decoration: none;
        color: var(--text-primary);
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 12px;
        transition: border-color 0.2s ease, background 0.2s ease;
    }

    .contact-link:active {
        border-color: rgba(255, 255, 255, 0.2);
        background: rgba(255, 255, 255, 0.08);
    }

    /* Hide the 3D stacking layers, keep only icon-container */
    .contact-link span:not(.text):not(.icon-container) {
        display: none !important;
    }

    .contact-link .icon-container {
        position: static;
        display: flex !important;
        justify-content: center;
        align-items: center;
        width: 40px;
        height: 40px;
        min-width: 40px;
        background: transparent !important;
        color: var(--text-secondary);
        font-size: 1.5rem !important;
        transform: none !important;
        box-shadow: none !important;
        opacity: 1 !important;
        transition: color 0.2s ease;
        flex-shrink: 0;
    }

    .contact-link:active .icon-container {
        color: var(--accent-color);
    }

    .contact-link .text {
        display: block !important;
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 1rem;
        font-weight: 500;
        color: var(--text-primary);
        position: static;
        transform: none;
        text-shadow: none;
    }

    /* Arrow — scoped inside media query to avoid any desktop regression */
    .contact-link::after {
        content: "→";
        color: var(--text-secondary);
        flex-shrink: 0;
        font-size: 1rem;
    }

    /* Disable desktop cascade hover effects on mobile */
    .contact-item-li:has(span:not(.text):hover) .text,
    .contact-item-li:has(span:not(.text):hover) .icon-container {
        transform: none;
        text-shadow: none;
        background: transparent;
        box-shadow: none;
    }
}
```

- [ ] **Step 2: Verify on mobile viewport**

At http://localhost:4322/contact, resize to ≤600px. Confirm:
- 4 rows visible, each showing icon + handle text + `→`
- Long email (`alejandro@gonzalvo.dev`) truncates with ellipsis if container is narrow
- Tapping/clicking a row shows the active state (brighter border, accent-colored icon)
- No 3D skew or stacking layers visible

- [ ] **Step 3: Verify desktop is unchanged**

Resize to ≥601px. Confirm the isometric 3D cards with hover cascade effect look identical to before this change.

- [ ] **Step 4: Commit**

```bash
git add src/components/ContactList.css
git commit -m "feat: rework contact list mobile layout to icon + label rows"
```

---

### Task 3: Push and open PR

- [ ] **Step 1: Push the branch**

```bash
git push -u origin rework-mobile-contact
```

- [ ] **Step 2: Open a PR on GitHub**

Navigate to https://github.com/alejandrogonzalvo/personal-website/pull/new/rework-mobile-contact and create the PR against `main` with:

Title: `feat: rework mobile contact page layout`

Body:
```
## Summary
- Replaces bare icon-only mobile layout with full-width glass card rows (icon + handle + arrow)
- Fixes pre-existing syntax error in `contact.astro` mobile CSS block (stray declarations outside rules)
- Constrains `.center-container` width on mobile so text ellipsis works correctly

## Test plan
- [ ] Mobile (≤600px): 4 rows visible with icon, handle text, and → arrow
- [ ] Long email truncates with ellipsis
- [ ] Active/tap state: brighter border and accent-colored icon
- [ ] Desktop (≥601px): 3D isometric cards unchanged
```
