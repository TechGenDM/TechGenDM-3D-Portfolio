# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Personal portfolio site: Next.js 14 App Router, React 18, Tailwind v4, react-three-fiber 8, GSAP and a little framer-motion. One persistent 3D scene runs behind three pages (`/`, `/work`, `/about`); all text is ordinary HTML on top of it.

**The idea everything hangs on:** the cube has 4 x 4 x 4 = 64 blocks, one per skill in `content/skills.ts`. The same 64 blocks form the cube on Home, the projects on Work and the road on About. Keep the skill list at 64 or fewer (a test checks this).

## Commands

```bash
npm install
npm run dev        # localhost:3000
npm run build      # production build, also type-checks
npm test           # node --test on lib/**/*.test.ts, no framework
npx tsc --noEmit   # type-check only
```

- `npm run build` and `npm run dev` share `.next`. Building while a dev server is running breaks that server until it recompiles; build in a copy instead.
- Test files and everything they import use relative paths with a `.ts` extension, because Node runs them directly.
- `npm run lint` does not work: ESLint is not installed or configured.

## Architecture

**Persistent scene.** `app/layout.tsx` mounts `WorldMount` (loads `components/world/World.tsx` with `ssr: false`), `Navbar`, `PageTransition`, `BlueprintMount` and `CustomCursor`. There is one `<Canvas>` for the whole site and it never unmounts. Never add a second one.

- `lib/world/store.ts` has two halves. `useWorld` (zustand) is for rare changes such as the current page. `live` is a plain mutable object for per-frame values such as scroll; nothing written to it may cause a render.
- Flow: page scroll components (`HomeScroll`, `WorkScroll`, `AboutScroll`) write targets into `live` -> `CameraRig` runs first each frame, eases them and places the camera -> everything else reads `live` in `useFrame`.
- Choreography is pure maths in `lib/world/`: `formations.ts` (cube, scatter, blending), `spiral.ts` (Work), `road.ts` (About), `camera.ts` (shots). Change positions and camera angles there, not in components.
- `Blocks.tsx` draws all 64 blocks as one instanced mesh. Names are engraved from a texture atlas (`etchAtlas.ts`).

**SHIFT / blueprint.** `components/world/draft.ts` patches materials so each pixel left of `uWipe` is drawn as a blueprint. Any new solid material needs `withDraft()` or `draft()`, or it will show through the drawing unchanged. `BlueprintHud.tsx` holds the key, panel and sliders.

**Quality tiers** (`lib/world/quality.ts`): high, mid, low, off. The tier is guessed at load and stepped down by `PerformanceMonitor`. `off` means no WebGL: `html[data-world="off"]` styles turn the page into plain readable HTML over `public/world-still.jpg`. Check new UI in this mode too.

**Reduced motion** (`useWorld().reduced`): time stands still and poses snap. Use it in every new animation.

## Things that will bite

- **GPU leaks.** `MeshReflectorMaterial` and `EffectComposer` rebuild their render targets when props or children change identity and do not free the old ones. Keep array props as module constants, and do not subscribe `World.tsx` to anything that changes often.
- **Sideways framing** must move the camera (`translateX`), not the view offset: the floor mirror flips left and right.
- `postprocessing` is pinned to 6.38.3 because newer versions reject three 0.160. `@types/react` is pinned to 18, because the v19 types break react-three-fiber 8's JSX types.
- Lighting is built from local `Lightformer`s. Do not use drei's `Environment preset`, which downloads from a third party and crashes the scene when that fails.

## Content

Everything editable is in `content/`: `skills`, `journey`, `capabilities`, `socials`, `contact`, `projects`.

- `/work` lists the public, non-fork repos of `TechGenDM`, fetched on the server by `lib/github.ts` (repos hourly, languages daily). `content/projects.ts` controls which come first, which are hidden, and wording overrides. If GitHub is down, a build uses the fallback list there; a live site keeps its last good page. `GITHUB_TOKEN` is optional and only raises the rate limit.
- The contact form is a Visme embed, switched off in `content/contact.ts` because Visme answers "Access Denied" and shows an empty frame.

## Styling

- Theme colours and fonts are in `@theme` in `app/globals.css`; `lib/world/palette.ts` repeats the colours for the scene, so change both. `tailwind.config.ts` is not loaded.
- Orbitron (`--font-display`) is for names and titles, Saira (`--font-body`) for everything else. Nothing below 14px.
- Ember is reserved for light from inside the cube and the main button.
- `Keycap` is the only button style. The system cursor is hidden only on `(pointer: fine)`.
- `.scene-word` headings are visually hidden, because the scene draws those words; they appear when WebGL is off.
