# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Personal portfolio site: Next.js 14 App Router, React 18, Tailwind v4, GSAP, framer-motion and react-three-fiber. There is no backend; all three routes (`/`, `/work`, `/about`) are statically prerendered client components.

## Commands

```bash
npm install
npm run dev        # localhost:3000
npm run build      # production build, also type-checks
npx tsc --noEmit   # type-check only
```

- There is no test framework.
- `npm run lint` does not work yet: ESLint is not installed or configured, so `next lint` opens an interactive setup prompt.

## Architecture

**Persistent shell.** `app/layout.tsx` wraps every page in `CustomCursor`, `ViewportFrame` (decorative SVG border), `LoaderWrapper`, `Navbar` and `PageTransition`. These stay mounted across client-side navigation.

- `LoaderWrapper` renders the page underneath the ~5s intro `Loader`, not after it. Page entrance animations therefore start while the loader still covers the screen on a full page load.
- The intro replays on every full page load. `Navbar` uses `next/link` and avoids this, but the home page CTAs are plain `<a href>` and trigger it.
- `PageTransition` keys its wrapper on `pathname`, so page content remounts on each navigation.

**Stacking order** (fixed layers): `ViewportFrame` 50, `Navbar` 100, `PageTransition` line 150, `Loader` 200, `CustomCursor` 9999.

**Animation libraries.** GSAP drives timelines and scroll effects (home, about, loader, cursor, transition line). framer-motion drives the `/work` carousel, the navbar pill and the page fade. `/about` puts all its GSAP and ScrollTrigger work in one `gsap.context()` that is reverted on unmount; follow that pattern for new scroll animations.

**3D scene.** Import it from `components/three/SceneWrapper.tsx`, which loads `Scene.tsx` with `ssr: false`; never import `Scene.tsx` directly. `Scene.tsx` has `// @ts-nocheck`, so type-checking and the build will not catch errors there. It deliberately uses a single `<Canvas>` with a CSS gradient for the glow, because a second canvas caused fiber event-listener crashes.

**Content sources.**

- `/work` fetches public, non-fork repos for `TechGenDM` from the GitHub API in the browser, unauthenticated. Languages are fetched per repo as it becomes active, then cached in state. If the repo request fails (e.g. rate limiting), a hardcoded two-repo fallback is shown, so seeing only two projects usually means the API call failed.
- Home and about content lives in arrays at the top of each page file. Social links are duplicated in both.
- The contact form on `/about` is a third-party Visme embed.

## Styling

Pages mix Tailwind utilities, inline `style` objects and per-page `<style>` blocks. Base styles are mostly inline, so responsive overrides target semantic class names (`.home-*`, `.work-*`, `.about-*`) with `!important`. Home overrides are in the `<style>` block in `app/page.tsx`; work and about overrides are in `app/globals.css`. The main mobile breakpoint is `max-width: 768px`.

- **Fonts:** use `style={{ fontFamily: "var(--font-orbitron)" }}` (or `--font-rajdhani`). The `font-orbitron` and `font-rajdhani` classes in `app/work/page.tsx` generate no CSS, and `font-[var(--font-rajdhani)]` compiles to `font-weight`, not `font-family`.
- **Tailwind config:** `tailwind.config.ts` is not loaded, because v4 only reads it through an `@config` directive and `globals.css` has none. Add theme values with `@theme` in `globals.css`.
- **Cursor:** the system cursor is hidden above 768px (`body { cursor: none }`) and replaced by `CustomCursor`, which scales up only over `a` and `button` elements.
