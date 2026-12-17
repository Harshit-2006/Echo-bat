# Echo — Game Specification

> **Status:** Authoritative design & architecture spec for **Echo**. All implementation tasks must follow this document.

---

## 1. High-Level Concept

**Echo** is a 2D top-down desktop browser stealth game set in a pitch-dark cave.  
The player controls a pixel bat that cannot see the cave directly. To navigate, the bat emits **echolocation pulses**—firing echo beams in all directions (360°) that illuminate cave walls, floor tiles, hazards, bells, and the exit briefly before fading back into darkness.

Sound is both your sight and your danger: a **monster** lurks in the cave and moves toward the **last noise it heard**.

---

## 2. Tech Stack & Constraints

- **Language:** TypeScript (strict mode)
- **Bundler / Dev Server:** Vite
- **Rendering:** HTML5 Canvas 2D (`CanvasRenderingContext2D`), crisp pixel-art scaling (`imageSmoothingEnabled = false`)
- **Libraries:** **No game libraries** (no Phaser, Pixi, Three, Matter, etc.). Pure TypeScript + standard Web APIs only.
- **Target Platform:** Desktop browser (keyboard-driven).

---

## 3. Core Architecture & Separation of Concerns

**Rule:** Game logic MUST remain strictly separated from rendering and DOM/Canvas APIs.

```
src/
├── main.ts                 # Bootstrap, game loop (requestAnimationFrame), screen wiring
├── game/                   # PURE GAME LOGIC (zero DOM / Canvas / window imports)
│   ├── types.ts            # Core types, enums, constants, config
│   ├── level.ts            # Tile grid representation, level definitions & parsing
│   ├── echolocation.ts     # 360° raycast echo beams, tile visibility & fade timers
│   ├── pathfinding.ts      # Grid BFS / A* for monster navigation around walls
│   ├── monster.ts          # Monster AI: noise listening, target tracking, movement
│   ├── entities.ts         # Bat, Bell, Exit state & update helpers
│   └── simulation.ts       # Top-level deterministic step(state, input, dt)
├── input/                  # Keyboard listener -> normalized InputState
│   └── keyboard.ts
├── render/                 # Canvas 2D renderer (reads GameState, draws pixels/beams/UI)
│   ├── canvas.ts           # Canvas sizing, pixel scaling, camera/viewport
│   ├── renderer.ts         # Draws cave, echo beams, bat, bells, monster, exit, fog
│   └── hud.ts              # In-canvas or overlay HUD, loading, menu, end/replay screens
└── audio/                  # Optional procedural Web Audio API SFX (pulses, bell, danger)
    └── sfx.ts
```

### Architectural Rules
1. `src/game/*` must be 100% pure TypeScript: no `document`, `window`, `CanvasRenderingContext2D`, or `requestAnimationFrame`.
2. `simulation.ts` advances state via a fixed or clamped `dt` (e.g., `Math.min(dt, 0.05)`).
3. `src/render/*` is read-only with respect to `GameState`—it never mutates gameplay state.

---

## 4. Core Mechanics & Exact Numbers

### 4.1 Grid & Movement
- **Tile Size:** `24×24` logical pixels (rendered crisp with integer/viewport scaling).
- **Bat Movement:** Smooth 2D movement (WASD or Arrow keys) with circle-vs-tile-wall collision (allowing sliding along walls).
- **Diagonal Normalization:** Normalized movement vector so diagonal speed equals cardinal speed.

### 4.2 Echolocation Pulses (`Space`)
The bat sees by firing **echo beams in all directions** (e.g., 72–120 radial rays over `2π` radians) that stop at solid wall tiles and reveal tiles/edges along their path.

| Action | Input | Reveal Radius | Monster Hearing Range | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Soft Pulse** | Tap `Space` (released before `0.4s`) | **4 tiles** | **4 tiles** | Quick, quiet local check. Safe if monster is > 4 tiles away. |
| **Loud Pulse** | Hold `Space` for **≥ 0.4s**, then release | **14 tiles** | **Everywhere** (entire level) | Wide map reveal, but alerts the monster from anywhere in the cave. |

- **Charge Feedback:** While holding `Space`, a subtle charge indicator around the bat (and/or HUD bar) shows progress toward the `0.4s` loud-pulse threshold.
- **Visibility Decay:** Illuminated tiles and echo beam trails remain visible briefly (e.g., ~1.8s–2.5s fade-out) before returning to pitch black.
- **Bat Self-Visibility:** The bat itself (and its immediate 0.5–1 tile silhouette) remains faintly discernible so the player never loses track of where they are.

### 4.3 Distraction Bell (`B`)
- **Input:** Press `B` to drop a bell at the bat's current tile/position.
- **Ammo:** Limited uses per level (defined per level, e.g., 2–3 bells).
- **Fuse / Timer:** Rings **3.0 seconds** after being dropped.
- **Effect:** When the bell rings:
  - Emits a visual ring/ripple and noise event at the bell's position.
  - **Monster Hearing:** Heard **everywhere** in the level (so it reliably draws the monster away from the player).
  - Briefly illuminates a small radius (e.g., 3 tiles) around the bell when it rings.
  - Bell is consumed after ringing.

### 4.4 Monster AI
- **Perception:** The monster is blind and reacts to **noise events** (`SoftPulse`, `LoudPulse`, `BellRing`).
  - A noise event alerts the monster if `distance(monster, noise) <= noise.hearingRadius` (or `Infinity` for Loud Pulse and Bell).
- **Behavior:**
  - **Idle:** Stationary (or slow short-range ambient idle) until it hears a noise.
  - **Investigate:** Stores `lastHeardPos` (the position of the **last noise it heard**) and navigates toward it using grid pathfinding (BFS/A*) so it moves cleanly around cave walls.
  - **Arrival:** Upon reaching `lastHeardPos`, pauses briefly (e.g., `1.0s`) and returns to Idle until a new noise is heard.
  - **Override:** Hearing a new noise immediately updates `lastHeardPos` to the newest noise source.
- **Echo Visibility of Monster:** The monster is **invisible in pitch darkness**—it is only revealed when struck by the bat's echo beams (or within a bell's ring flash), with a brief afterimage fade.

### 4.5 Win & Lose Conditions
- **Win:** Bat touches / reaches the **Exit** tile.
- **Lose:** Bat touches the **Monster** (hitbox overlap).

---

## 5. Game Flow & Screens

The application manages a clean top-level screen state machine:

1. **Loading Screen (`LOADING`)**
   - Displays game title ("ECHO"), minimal loading/init progress bar or pulse animation, and transitions cleanly to the Menu once ready.
2. **Main Menu (`MENU`)**
   - Title & atmospheric pixel-bat visual.
   - Concise controls reference:
     - `WASD` / `Arrows`: Move
     - `Space` (Tap): Soft Pulse (4 tiles)
     - `Space` (Hold 0.4s): Loud Pulse (14 tiles, heard everywhere)
     - `B`: Drop Bell (rings after 3s)
   - `Start Game` button (and `Enter` / `Space` shortcut).
3. **Playing (`PLAYING`)**
   - Full pitch-dark cave Canvas 2D view.
   - Minimal HUD:
     - Current Level (e.g., `Level 1 / 3`)
     - Remaining Bells (e.g., `Bells: 2`)
     - Pulse Charge meter (when holding `Space`)
     - Restart Level shortcut (`R`) / Pause or Menu (`Esc`).
4. **End / Replay (`WIN` / `LOSE`)**
   - **Level Clear / Victory:** Shows completion message, stats (time, pulses used, bells used), **Next Level** (if more levels exist) or **Play Again** / **Main Menu**.
   - **Caught (`LOSE`):** Shows "Caught by the Monster" message, **Retry Level** (immediate replay), and **Main Menu**.

---

## 6. Level Design Plan

Include at least **3 handcrafted levels** of escalating tension:
1. **Level 1 — Awakening:** Simple winding cavern, 2 bells, introduces soft vs. loud pulse and basic monster distraction.
2. **Level 2 — Crossroads:** Branching corridors and loops, 2 bells, requires luring the monster down one branch while slipping through another.
3. **Level 3 — The Deep:** Larger cave with tight choke points, 3 bells, rewards careful soft-pulse navigation and timed bell drops.

---

## 7. Visual Direction

- **Palette:** Pitch-black cave (`#050508`), cool cyan/ice-blue echo beams & revealed walls (`#4deeea` / `#7df9ff` fading to `#0e2433`), warm amber/gold for the Bell (`#ffd166`), crimson/magenta warning glow for the Monster when revealed (`#ff3b5c`), emerald/mint glow for the Exit (`#38f29d`), crisp pixel bat sprite.
- **Pixel Aesthetic:** Crisp tile edges, radial raycast echo lines + lit tile overlays, expanding ring ripples for pulses and bell rings.

---

## 8. Workflow & Verification Rules

- **Strict Scope:** Only implement the specific task requested by the user.
- **Build Check:** Run `npm run build` (TypeScript check + Vite production build) after every implementation task and verify it passes with zero errors.

