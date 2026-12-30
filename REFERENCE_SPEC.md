# Reference Specification — `pranaybisht.com` → Anish Landage 3D Portfolio

> Created after live Chrome DevTools inspection and screenshot analysis of `https://pranaybisht.com/` and `https://www.anishlandage.fun/` (2026-12-29), paired with full source audit of `AlphaBeta07/2D-portfolio-website` and `AnishLandageResume.pdf`.

---

## 1. Core Experience & Visual Identity

| Attribute | Reference (`pranaybisht.com`) | Our Build (`anishlandage.fun` 3D) |
|---|---|---|
| **Genre** | Stylized low-poly / cel-shaded third-person interactive photo adventure (Ghost of Tsushima Kurosawa mode × Roblox/toy diorama × analog scrapbook) | Same exact genre, mechanics, proportions, and UI grammar |
| **Loading Screen** | Full-viewport `#000` ASCII density art map building bottom-to-top + bottom-left monospace progress bar (`LOADING ... [###...] 45%`) | Real-asset-tracked ASCII valley density map + monospace progress bar + minimal `ENTER WORLD` button (satisfies explicit Start button requirement & Web Audio unlock) |
| **World Reveal** | Square pixel/mosaic dissolve radiating outward from the character into the live monochrome 3D world | Custom GLSL full-screen mosaic-cell dissolve shader radiating outward from player screen coords |
| **Environment** | `192 × 192` curving rural valley road, layered dark-indigo mountain silhouettes, cottage + glowing amber windows, 3 decorated pines, twin crimson cherry arch, golden birch trees, sweeping white wind streaks | `192 × 192` procedural heightmap valley with winding dirt road, bold-black-ink-outlined low-poly dioramas for all 6 chapters, waving instanced grass, wildflowers, pebbles, oak/birch/cherry/decorated pines, sweeping guiding wind streaks |
| **Initial State** | High-contrast monochrome Kurosawa B&W (`#000` sky, crisp mid-greys, bright whites) | Per-pixel world-space depth-reconstructed GLSL grayscale shader |
| **Color Restoration** | Localized radial color splash wherever the user shoots a photo + full color toggle (`V`) | Same per-pixel GLSL radial world-space reveal masks (up to 32 photo splashes + 6 chapter blooms) with organic noise edges, synced live to the minimap, plus smooth `V` global color toggle |
| **Player Character** | Blocky stylized samurai (kabuto helmet, crimson lamellar armor, ivory sleeves, deep indigo hakama, katana) | Blocky stylized explorer/samurai-inspired traveler (dark kabuto/hair, crimson jacket/armor bands, ivory sleeves, deep indigo trousers/hakama, camera strap + katana/stylus accent) with smooth walk/run/idle animations & camera-relative movement |
| **Camera** | Elevated third-person chase camera behind player, ~50° FOV, drag/arrows look, scroll zoom | Smooth interpolated third-person chase camera with ground-clearance collision, drag/arrow orbit, scroll zoom, FOV transition into EVF |
| **Typography** | `Chakra Petch` (display/HUD/EVF), `Caveat` (scrapbook/Polaroids/booth), `Patrick Hand` (body/notes) | Identical Google Fonts loaded via `next/font/google` (`Chakra_Petch`, `Caveat`, `Patrick_Hand`) |
| **Theme Tokens** | `--paper: #ededea`, `--paper-2: #fafaf8`, `--ink: #111`, `--ink-soft: #555`, `--evf: #f4f4f4`, `--af: #7dff8a`, `--accent-red: #dc2626` | Identical tokens |

---

## 2. Exact HUD Placement & Layout

### Desktop
- **Top-left (`20px, 26px`)**: `Anish's Timeline` (`Chakra Petch` 700, `34px`, white fill, `1px #000` stroke, `0 3px #000` shadow).
- **Top-center**: Sharp translucent dark objective box (`1px solid rgba(255,255,255,0.45)`): `[◆ red] Walk to Chapter 01 · Introduction  XX m`.
- **Top-right**: 4 circular dark translucent icon buttons (`40×40px`, solid white when active):
  1. Scrapbook (`B`)
  2. Wind Gust (`G`)
  3. Volume (`M` + popover slider `0–100` + Mute pill)
  4. Colour Toggle (`V`, rainbow ring in B&W mode / half-contrast circle in color mode) + auto-dismissing initial popover (`Too black and white?` + `Turn on the colour`)
  Plus rectangular outline button `SKIP TO SIMPLE VERSION →`.
- **Bottom-left**: Live GTA-style minimap `<canvas>` (`230×170px`, rounded dark frame with white border, live terrain color sync, curving road, dashed white line to active chapter badge, `B` Selfie Booth badge, directional player chevron, `N` indicator).
- **Bottom-center**: Pure-black **35mm film strip** with white sprocket holes top & bottom, 6 square chapter buttons (`1`–`6`). Active chapter has red border (`#dc2626`); unlocked chapters turn bright green/white check tinted. Clicking opens Scrapbook directly to that chapter.
- **Projected 3D Waypoint**: Red diamond badge hovering over the next unphotographed chapter with chapter numeral + live distance (`XX m`).

### Mobile (`< 768px`, tested at `390×844`)
- Top row: `Anish's Timeline` (left) + `SIMPLE VERSION →` (right).
- Second row: Full-width compact objective bar.
- Third row: 6-frame 35mm film strip centered cleanly across width.
- Below film strip (top-right, no overlap!): Compact `116×86px` minimap.
- Bottom-left: Translucent virtual thumb stick (outer ring, dashed inner guide, bright white knob).
- Bottom-right: Vertical stack of 4 circular tool icons (Scrapbook, Wind, Volume, Colour) directly above the larger circular `Raise camera` shutter button.

---

## 3. Sony A7C II EVF Camera Mechanic (`SPACE` / Mobile Shutter)

- Fullscreen `#050505` surround framing centered `3:2` live viewport with vignette & white corner L-brackets.
- Rule-of-thirds grid (`opacity: 0.22`).
- Top strip: `[P]` `AF-C` `[ ]` `3:2` `RAW+J` `AWB` `DRO` | `▣1` **`999`** (live counter) + battery icon.
- Scrolling compass tape tied to camera yaw (`W 253°`).
- Left rail: `ISO / AUTO`, `((·)) / ON`, `PP / OFF`, live raycast distance (`42.6m`).
- Right rail: interactive vertical zoom slider (`24mm`–`105mm`) + scroll wheel support.
- Center: autofocus bracket (shrinks & turns `#7dff8a` with chapter label when targeting a chapter landmark) + horizon level line (turns `#7dff8a` when level).
- Bottom strip: `1/250`, `F4.0`, exposure scale `-3..0..+3`, `ISO 400`, live focal length (`35mm`).
- Outside bottom bar: controls hint + circular `×` button.
- Taking a photo: shutter audio, white flash burst (`0.6s`), frame counter decrements, captures a real full-color 3:2 WebGL snapshot into the Camera Roll, paints a permanent radial color splash at the aimed world position, updates minimap, and if aimed at a chapter unlocks that chapter + plays Polaroid printing stage + updates objective & guiding wind.

---

## 4. Six Chapter Dioramas (Anish Landage's Authentic Story)

| # | Title | World Pos `(x, z)` | Diorama Atmosphere & Key Landmarks |
|---|---|---|---|
| **01** | **Introduction** | `(-12, -8)` | Aurora-tinted night sky; slate-roof cottage with glowing amber windows, marigolds, `0 km ICHALKARANJI / MAHARASHTRA` yellow milestone, snow-capped peak behind, prayer flags, low-poly cow, welcome sign (`ANISH LANDAGE · AI/ML ENGINEER`). |
| **02** | **About Me** | `(-44, -38)` | Rose-gold sunset sky; **DKTE Society's Textile & Engineering Institute** brick-and-cream clock-tower building, basketball half-court, archway (`DKTE · AI & ML`), auto-rickshaw, signpost (`ICHALKARANJI` ← / `B.TECH AIML · 7.3 CGPA` →). |
| **03** | **Projects** | `(-22, -76)` | Bright daylight rainbow sky; **Projects Expo** plaza with real-screenshot billboards (PuneBus, ThreadCounty, CamAssis, TextileGuru, NotesPathv, OpenCat, 3D Room), mini 3D PMPML bus, mini 3D Quaddle robot dog, giant stylized camera! |
| **04** | **Experience** | `(24, -64)` | Crisp daylight construction site; yellow tower crane, hard-hat builders, glowing kiosks (`SUNBEAM · GEN AI`, `TEXTILEGURU`, `SYSSLAN IT`, `CODEALPHA`), ambassador banners (`GOOGLE AMBASSADOR`, `GFG MANTRI`, `AISA`), trophy podium (`SHARK TANK MANEDGE 2026`, `TEXQUEST '26`, `VASTRA '26`). |
| **05** | **Skills** | `(42, -20)` | Sunset sunburst rays sky; neon **`AI` / `ML` / `RAG`** corner with skyscrapers, giant 3D game controller, orbiting interactive skill totem cubes (Python, JS/TS, React, Next.js, Node, Flask, OpenCV, ML/DL, GenAI, Agentic AI, RAG, MongoDB, SQL, Docker, Git, CI/CD), studio tripod & ring light. |
| **06** | **Contact** | `(26, 16)` | Purple nebula night sky; giant glowing cyan retro flip-phone monolith (`CONNECT ME NOW!`) with blinking red beacon, wooden Japanese gazebo, crimson torii gate, red arched bridge, koi pond strip, bamboo, stone lanterns. |

*(Plus the **Selfie Booth** kiosk & `TAKE A COOL SELFIE` signboard at `(-10, 4)` directly along the opening road, matching spawn sightlines!)*

---

## 5. Scrapbook (24 Pages / 12 Spreads)

- Cream dot-grid craft hardcover (`#f6f4ec`) with dark frame, white hairline border, gutter crease shadow, top-right `×` square button.
- Die-cut SVG stickers, masking tape, red tilted stamps, `Caveat` headings with `#b8d8ee` sky-blue highlighter brush underline.
- Pages `1–2`: Cover + Contents ledger.
- Pages `3–4`: Ch 01 Introduction + Portrait Polaroid.
- Pages `5–6`: Ch 02 About Me & Education (DKTE, B.Tech AIML, CGPA 7.3/10, technical interests, goals).
- Pages `7–12`: Ch 03 Projects (3 full spreads covering **ThreadCounty**, **PuneBus**, **TextileGuru**, **CamAssis**, **Quaddle**, **NotesPathv**, **OpenCat**, **3D Room / 3D Env Website** with real screenshots, tech stacks, live/GitHub links).
- Pages `13–16`: Ch 04 Experience (Sunbeam Infotech, TextileGuru, Sysslan IT Solutions, CodeAlpha) + Leadership & Achievements (Google Student Ambassador, GfG Campus Mantri, AISA Technical Director, Gemini 4 Sprints, TEXQUEST 2026, VASTRA 2026, MANEDGE 2026 Shark Tank Winner, Textvision & Fashionova 2025/2026).
- Pages `17–20`: Ch 05 Skills (visual tactile stamp/badge/radar clusters, zero boring progress bars).
- Pages `21–22`: Ch 06 Contact (email, phone, LinkedIn, GitHub, portfolio, downloadable `AnishLandageResume.pdf`).
- Pages `23–24`: Captured Polaroid Camera Roll & Guest Selfie gallery.
- Unlocks progressively per photographed chapter; includes bottom-left **Hold `Enter` to unlock all pages** circular ring shortcut.

---

## 6. Architecture Decisions & Deviations Documented

1. **Framework preserved:** Kept existing Next.js `15.5.7`, React `19.1.0`, TypeScript `5.9.3`, Tailwind CSS v4, GSAP, Lucide React, `@vercel/analytics`, plus all public assets and `AnishLandageResume.pdf`.
2. **Procedural 3D assets + toon outlines:** Local Blender is not installed and we never copy copyrighted `.glb`/audio assets from `pranaybisht.com`. All 3D models, dioramas, textures, terrain heightmap, and audio are crafted fresh in modular Three.js/R3F code with crisp black inverted-hull ink outlines and procedural CanvasTextures/toon ramps.
3. **Physics/Collision:** Instead of adding heavy Rapier WASM startup overhead for a stylized outdoor heightmap world, we use a shared deterministic `getTerrainHeight(x, z)` function and cylindrical/AABB obstacle collision registry (`worldColliders.ts`) for zero-latency loading, zero tunneling, exact ground clamping, and instant EVF raycast distance.
4. **Audio:** Synthesized cleanly via Web Audio API (`src/lib/audioEngine.ts`) so there are zero external copyright issues and zero 404 console errors (unlike the reference site's two 404 sounds).
5. **Authentic Data Integrity:** Leftover template Goodreads URL (`mariia-s`) from the old 2D repo is removed; `TextileGuru` has no invented live URL (marked cleanly from the resume). All contact links, dates, CGPA, roles, and achievements come verbatim from `AnishLandageResume.pdf`, `projectsInfo.ts`, and `experienceInfo.ts`.
6. **ASCII Start Button:** Combines the reference's ASCII art density loading screen + mosaic dissolve with a minimal `ENTER WORLD` button once real assets hit 100%, unlocking Web Audio smoothly while keeping the iconic reveal intact.
