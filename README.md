# Anish's Timeline — Interactive 3D Storytelling Portfolio

An interactive, monochrome-to-colour 3D storytelling portfolio for **Anish Landage** (`https://anishlandage.fun/`), inspired by the visual direction and gameplay loop of `https://pranaybisht.com/`.

Built on top of the existing Next.js 15 / React 19 / TypeScript / Tailwind CSS v4 architecture from `AlphaBeta07/2D-portfolio-website`, preserving all authentic portfolio data, project screenshots, and `AnishLandageResume.pdf`.

---

## Key Features

- **ASCII Density Loading Screen & Auto-Entry Mosaic Dissolve:** Full-screen high-density procedural valley ASCII map with floating assembly glyphs synced to staged real-asset loading (`INITIALIZING` → `LOADING_ASSETS` → `PREPARING_SCENE` → `READY` → `ENTERING_WORLD` → `WORLD_ACTIVE`), bottom-left monospace progress bar (`LOADING ANISH'S TIMELINE [###...] XX%`), brief `READY TO EXPLORE` confirmation, and **automatic entry at 100%** (zero button click required) dissolving straight into the 3D world via a GLSL square mosaic shader.
- **Kurosawa Monochrome → Localized Colour Restoration:** Depth-reconstructed world-space GLSL post-processing (`ColorRestorePass.tsx`) renders the valley in sunlit high-contrast black-and-white (`sRGB`-accurate) and permanently paints organic radial splashes of full colour wherever you photograph — synced live to the GTA-style minimap. Toggle global colour anytime with `V` or the rainbow Colour wheel.
- **Six Handcrafted Toon-Outlined Chapter Dioramas:**
  1. **Chapter 01 — Introduction** (`Ichalkaranji`, Sahyadri peak, `0 km` Indian milestone, cottage, prayer flags, spotted cow)
  2. **Chapter 02 — About Me & Education** (`DKTE Society's Textile & Engineering Institute` clock tower, basketball court, `B.Tech AI & ML` arch, auto-rickshaw)
  3. **Chapter 03 — Projects Expo** (real screenshot billboards for ThreadCounty, PuneBus, CamAssis, NotesPathv, mini 3D PuneBus, Quaddle robot dog, giant camera)
  4. **Chapter 04 — Experience & Honors** (yellow tower crane, glowing career kiosks for Sunbeam Infotech, TextileGuru, Google Ambassador / GfG Campus Mantri, trophy podium)
  5. **Chapter 05 — Skills Lab** (neon `AI · ML · RAG` skyline, giant controller monolith, orbiting skill totem cubes)
  6. **Chapter 06 — Contact Shrine** (giant cyan glowing retro flip-phone kiosk `CONNECT ME NOW!`, crimson torii gate, koi pond, wooden gazebo)
- **Sony A7C II EVF Camera Viewfinder (`SPACE` / `C`):** 3:2 optical frame with corner brackets, rule-of-thirds, scrolling compass tape, live raycast distance, `24–105mm` vertical focal-length slider, autofocus lock (`#7dff8a`), shutter flash, decremented frame counter (`999`), real full-colour WebGL snapshot capture, and Polaroid printer animation.
- **18-Page Dot-Grid Craft Scrapbook (`B`):** 9 spreads covering Cover/Contents, all 6 chapters (including all 8 projects together on Spread 3 · pages 7–8, internships, campus leadership, achievements, all 5 interactive filterable skill categories together on Spread 6 · pages 13–14, contact & resume PDF download), and your captured Camera Roll + Guest Selfie gallery. Includes hold-`Enter`-to-unlock-all shortcut, page-turn audio, and touch swipe.
- **Polaroid Selfie Booth (`E` near booth or from Scrapbook):** Requests webcam permission only on explicit click, plus `Choose a photo` upload and `World Postcard` fallback. Customize frame colors, stickers, and handwritten captions; export high-res PNG or pin straight into the scrapbook.
- **Guiding Wind & Living Environment (`Environment/`):** Centralized `WindController.ts` drives GPU-instanced curved meadow grass (`AnimatedGrass.tsx`, player proximity parting & distance fade), multi-cluster valley trees + hierarchical pines + twin cherry arch (`AnimatedTrees.tsx`, fused trunk/canopy wind sway), swaying bushes & wildflowers (`AnimatedBushes.tsx`), fluttering multi-shape falling leaves (`FallingLeaves.tsx`), sunlit pollen/dust motes (`EnvironmentalParticles.tsx`), tapered Guiding Wind streaks (`GuidingWind.tsx`), stylized lighting & dynamic chapter fog (`EnvironmentLighting.tsx`), and synchronized wind/foliage-rustle Web Audio (`WindAudio.tsx`). Trigger gusts anytime with `G`.
- **Simple UI (`/simple`):** Full internal route rendering the **complete original 2D portfolio** from `AlphaBeta07/2D-portfolio-website` (`HeroSection`, `AboutSection`, `ExperienceSection`, `PortfolioSection`, `ContactsSection`, `LenisWrapper`, `FlowerLoader`, `PageTransition`, `CustomCursor`, and `/portfolio/[slug]` project pages) with isolated CSS — zero iframe, zero external redirect, plus a `3D World →` switcher back to `/world`.
- **Procedural Web Audio Engine:** Ambient valley wind, pentatonic pad chords, **preloaded Minecraft-style 5-material footsteps** (`grass`, `dirt`, `concrete`, `wood`, `stone` × 4 variations each, stereo-panned L/R alternating, foot-contact phase-synced, jump-landing thuds, zero overlap/latency), camera shutter, Polaroid print whir, page turns, and chapter-unlock chimes — zero external audio 404s.
- **Mobile Responsive:** Dedicated touch thumbstick, vertical tool stack, shutter button, and compact minimap layout.

---

## Controls

| Input | Action |
|---|---|
| `W` / `S` | Walk forward / backward (camera always stays behind) |
| `A` / `D` | Turn character left / right (camera smoothly follows behind) |
| `Shift` | Run |
| `F` | Jump |
| `Mouse drag` / `← ↑ ↓ →` | Steer character & adjust trailing elevation (no free front orbit) |
| `Scroll` | Adjust trailing follow distance / EVF focal length (`24–105mm`) |
| `SPACE` / `C` | Raise Sony EVF camera / take photo |
| `E` | Interact (open Selfie Booth or nearby chapter) |
| `B` | Open / close Scrapbook |
| `V` | Toggle Kurosawa monochrome / full colour |
| `G` | Trigger Guiding Wind gust |
| `M` | Mute / unmute audio |
| `ESC` | Close active camera / modal |

---

## Architecture

```text
src/
├── app/
│   ├── globals.css          # Shared font tokens & base reset
│   ├── icon.svg             # App favicon
│   ├── layout.tsx           # Root fonts + SEO + BodyMode isolation
│   ├── (world)/             # / and /world — isolated 3D experience + world.css
│   └── (simple)/            # /simple and /portfolio/[slug] — original 2D portfolio + simple.css
├── components/
│   ├── Camera/              # CameraViewfinder.tsx (EVF + Polaroid print), SelfieBooth.tsx
│   ├── Environment/         # WindController.ts, WindAudio.tsx, EnvironmentLighting.tsx,
│   │                        # AnimatedGrass.tsx, AnimatedTrees.tsx, AnimatedBushes.tsx,
│   │                        # FallingLeaves.tsx, EnvironmentalParticles.tsx
│   ├── Experience/          # World.tsx, ColorRestorePass.tsx, TerrainAndFoliage.tsx,
│   │                        # ChapterDioramas.tsx, Player.tsx, CameraController.tsx,
│   │                        # GuidingWind.tsx, InkMesh.tsx
│   ├── Scrapbook/           # Scrapbook.tsx (18-page interactive craft notebook)
│   └── UI/                  # LoadingScreen.tsx, WorldHUD.tsx, Minimap.tsx, BodyMode.tsx
├── data/
│   └── portfolioData.ts     # All authentic profile, project, experience & chapter data
├── lib/
│   ├── audioEngine.ts       # Procedural Web Audio synthesizer
│   ├── toonMaterials.ts     # Toon ramp, ink outlines & CanvasTexture generators
│   └── worldTerrain.ts      # Shared 192×192 heightmap, road spline & colliders
└── store/
    └── usePortfolioStore.ts # Zustand state + mutable livePlayer ref for 60fps
```

### Documented Architectural Choices
- **Analytical Heightmap Collision vs Rapier WASM:** `getTerrainHeight(x, z)` and circular obstacle colliders in `worldTerrain.ts` guarantee instant loading, zero tunneling, exact ground clamping, and shared geometry between terrain mesh, props, player, camera, and minimap.
- **Procedural Ink-Outlined Assets:** Crafted entirely in modular Three.js/R3F geometry with inverted-hull black ink outlines (`InkMesh.tsx`) and CanvasTexture signage so there are zero missing external `.glb` downloads or copyrighted third-party models.
- **Performance Guard:** Rendering pauses seamlessly behind full-screen modals (`Scrapbook`, `Selfie Booth`) while preserving the backdrop frame, keeping UI interactions crisp at 0% idle GPU usage.

---

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Production Build & Vercel Deployment

```bash
npm run build
npm run start
```

Deploy directly on Vercel (`Framework Preset: Next.js`, default build command `next build`). No required environment variables. Vercel Web Analytics auto-activates on Vercel deployments (`process.env.VERCEL === '1'`).
