# Mobile Scroll-Driven Tilt + Shine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the mouse-hover tilt+shine effect on project cards with a scroll-driven equivalent for mobile (touch) devices.

**Architecture:** All changes are confined to `src/components/Projects.astro`. CSS `:hover` rules are scoped to `@media (pointer: fine)`. A single shared scroll listener + decay loop drives `scrollDelta`; per-card `update()` loops consume it read-only. The existing desktop physics loop is untouched.

**Tech Stack:** Astro, TypeScript (in `<script>` block), CSS media queries

---

## Files

| File | Action |
|------|--------|
| `src/components/Projects.astro` | Modify — CSS lines 249-251, 279-281, 293, 296-298; script block lines 97-172 |

---

### Task 1: Fix CSS — scope `:hover` rules to pointer devices

**Files:**
- Modify: `src/components/Projects.astro:249-298`

These three bare `:hover` rules fire on iOS/Android tap-and-hold (sticky hover). They must be deleted and replaced with `@media (pointer: fine)` equivalents, and `.circleLight`'s `transition` must be disabled on touch to prevent opacity lag.

- [ ] **Step 1: Delete the three bare `:hover` rules and the `.circleLight` transition, replace with media-query versions**

  In `src/components/Projects.astro`, find and replace this CSS block (currently around lines 249-298):

  **Before** (delete these exact rules — they appear across the CSS section):
  ```css
  .project-item:hover .bg {
    opacity: 0.4;
  }
  ```
  ```css
  .project-item:hover .block {
      box-shadow: 0 20px 50px rgba(0,0,0,0.5);
  }
  ```
  ```css
  .circleLight {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 10;
    opacity: 0;
    transition: opacity 0.2s;   /* <-- remove this line only */
  }

  .project-item:hover .circleLight {
    opacity: 1;
  }
  ```

  **After** — remove `transition: opacity 0.2s` from `.circleLight`, delete the three bare `:hover` rules, and add at the end of the `<style>` block:
  ```css
  /* Pointer-device-only hover effects */
  @media (pointer: fine) {
    .project-item:hover .bg           { opacity: 0.4; }
    .project-item:hover .block        { box-shadow: 0 20px 50px rgba(0,0,0,0.5); }
    .project-item:hover .circleLight  { opacity: 1; }
  }

  /* Disable circleLight opacity transition on touch so JS updates aren't lagged */
  @media (pointer: coarse) {
    .circleLight { transition: none; }
  }
  ```

- [ ] **Step 2: Verify the build passes**

  ```bash
  cd /home/alejandro/dev/personal-website && npm run build
  ```
  Expected: no errors, build completes.

- [ ] **Step 3: Commit**

  ```bash
  git add src/components/Projects.astro
  git commit -m "fix: scope project card hover rules to pointer:fine, disable circleLight transition on touch"
  ```

---

### Task 2: Add shared mobile state before `cards.forEach`

**Files:**
- Modify: `src/components/Projects.astro:98` (just after `const cards = ...`)

- [ ] **Step 1: Insert shared mobile variables after `const cards = ...`**

  In the `<script>` block, after line:
  ```js
  const cards = document.querySelectorAll('.project-item');
  ```

  Insert:
  ```ts
  const isMobile = window.matchMedia('(pointer: coarse)').matches;
  let lastScrollY = window.scrollY;
  let scrollDelta = 0;
  const allFrames: number[] = [];
  ```

- [ ] **Step 2: Verify the build passes**

  ```bash
  npm run build
  ```
  Expected: no errors.

- [ ] **Step 3: Commit**

  ```bash
  git add src/components/Projects.astro
  git commit -m "feat: add shared mobile scroll state for project cards"
  ```

---

### Task 3: Add scroll listener and decay loop

**Files:**
- Modify: `src/components/Projects.astro` — after the shared state inserted in Task 2, before `cards.forEach`

- [ ] **Step 1: Insert scroll listener + `decayDelta` rAF + `visibilitychange` handler**

  After the four variables from Task 2, insert:
  ```ts
  if (isMobile) {
      // Write scrollDelta synchronously on scroll (guaranteed before next rAF)
      window.addEventListener('scroll', () => {
          const current = window.scrollY;
          scrollDelta = Math.max(-60, Math.min(60, current - lastScrollY));
          lastScrollY = current;
      }, { passive: true });

      // Decay scrollDelta toward 0 exactly once per frame (not inside per-card loops)
      let decayFrame: number;
      const decayDelta = () => {
          scrollDelta = Math.abs(scrollDelta) < 0.01 ? 0 : scrollDelta * 0.85;
          decayFrame = requestAnimationFrame(decayDelta);
          allFrames[0] = decayFrame;
      };
      decayFrame = requestAnimationFrame(decayDelta);
      allFrames[0] = decayFrame;

      // Batch-cancel all rAF loops when tab is hidden; restart on show
      document.addEventListener('visibilitychange', () => {
          if (document.hidden) {
              allFrames.forEach(f => cancelAnimationFrame(f));
          } else {
              decayFrame = requestAnimationFrame(decayDelta);
              allFrames[0] = decayFrame;
          }
      });
  }
  ```

- [ ] **Step 2: Verify the build passes**

  ```bash
  npm run build
  ```
  Expected: no errors.

- [ ] **Step 3: Commit**

  ```bash
  git add src/components/Projects.astro
  git commit -m "feat: add mobile scroll listener and scrollDelta decay loop for project cards"
  ```

---

### Task 4: Guard mouse listeners and add mobile branch in `update()`

**Files:**
- Modify: `src/components/Projects.astro:100-172` — the `cards.forEach` block

This is the main change. The existing `mousemove`/`mouseleave` listeners are wrapped in `if (!isMobile)`, and a mobile branch is added inside `update()`.

- [ ] **Step 1: Replace the entire `cards.forEach` block**

  Replace the existing `cards.forEach(card => { ... });` (lines 100–172) with:

  ```ts
  let cardIndex = 0;
  cards.forEach(card => {
      const cardIdx = ++cardIndex;
      const block = card.querySelector('.block');
      const circleLight = card.querySelector('.circleLight');

      // State for this specific card
      let mouse = { x: 0, y: 0 };
      let target = { x: 0, y: 0, scale: 1, z: 0 };
      let current = { cx: 0, cy: 0, scale: 1, z: 0 };
      let isHovering = false;
      let animationFrame: number;

      if (!isMobile) {
          // Mouse Move — desktop only
          card.addEventListener('mousemove', (e) => {
              isHovering = true;
              const rect = card.getBoundingClientRect();
              target.x = (e.clientX - rect.left) - rect.width / 2;
              target.y = (e.clientY - rect.top) - rect.height / 2;
              target.scale = 1.08;
              target.z = 20;

              if (circleLight) {
                  const lightX = e.clientX - rect.left;
                  const lightY = e.clientY - rect.top;
                  (circleLight as HTMLElement).style.background = `radial-gradient(circle at ${lightX}px ${lightY}px, rgba(255,255,255,0.15), transparent 300px)`;
                  (circleLight as HTMLElement).style.opacity = '1';
              }
          });

          // Mouse Leave — desktop only
          card.addEventListener('mouseleave', () => {
              isHovering = false;
              target.x = 0;
              target.y = 0;
              target.scale = 1;
              target.z = 0;

              if (circleLight) {
                  (circleLight as HTMLElement).style.opacity = '0';
              }
          });
      }

      // Animation Loop (per card)
      const update = () => {
          if (isMobile) {
              // Tilt: driven by scroll speed (scrollDelta is read-only here — written by scroll listener, decayed by decayDelta)
              target.x = 0;
              target.y = scrollDelta * 3; // max ~9° at ±60px/frame cap

              // Shine: driven by card's position in viewport
              if (circleLight) {
                  const rect = card.getBoundingClientRect();
                  const isVisible = rect.top < window.innerHeight && rect.bottom > 0;
                  if (isVisible) {
                      const relY = (rect.top + rect.height / 2) - window.innerHeight / 2;
                      const lightY = Math.max(0, Math.min(rect.height, rect.height / 2 - relY * 0.5));
                      const lightX = rect.width / 2;
                      const opacity = Math.min(Math.abs(scrollDelta) / 10, 1);
                      (circleLight as HTMLElement).style.background = `radial-gradient(circle at ${lightX}px ${lightY}px, rgba(255,255,255,0.15), transparent 300px)`;
                      (circleLight as HTMLElement).style.opacity = String(opacity);
                  } else {
                      // Reset shine when card leaves viewport to avoid stale glow on re-entry
                      (circleLight as HTMLElement).style.opacity = '0';
                  }
              }
          }

          // Physics interpolation (unchanged for both desktop and mobile)
          current.cx += (target.x - current.cx) / 10;
          current.cy += (target.y - current.cy) / 10;
          current.scale += (target.scale - current.scale) / 10;
          current.z += (target.z - current.z) / 10;

          if (block) {
              (block as HTMLElement).style.transform = `
                  scale(${current.scale})
                  translate(${current.cx * 0.05}px, ${current.cy * 0.05}px)
                  translateZ(${current.z}px)
                  rotateX(${current.cy * -0.05}deg)
                  rotateY(${current.cx * 0.05}deg)
              `;
          }

          animationFrame = requestAnimationFrame(update);
          if (isMobile) allFrames[cardIdx] = animationFrame;
      };

      update();
  });
  ```

- [ ] **Step 2: Verify the build passes**

  ```bash
  npm run build
  ```
  Expected: no errors.

- [ ] **Step 3: Manual smoke test on desktop**

  ```bash
  npm run preview
  ```

  Open http://localhost:4321 in a desktop browser. Verify:
  - Hovering project cards still shows tilt + shine following the cursor
  - No console errors

- [ ] **Step 4: Manual smoke test on mobile**

  With dev server running (`npm run dev`), open the site on a mobile device (or Chrome DevTools → device emulation, set to a touch device so `pointer: coarse` fires).

  Verify:
  - Scrolling past project cards produces a brief tilt in the scroll direction
  - The shine (radial gradient) appears and follows the card's position in the viewport
  - Tilt and shine fade out when scrolling stops
  - No hover glow stuck after tapping a card

- [ ] **Step 5: Commit**

  ```bash
  git add src/components/Projects.astro
  git commit -m "feat: scroll-driven tilt and shine for project cards on mobile"
  ```
