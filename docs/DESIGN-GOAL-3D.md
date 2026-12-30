# Design: 3D goal in the replay cutscene (draft, not approved)

Status: APPROVED by the user, option 2 (npm dependency, three 0.160.0). Web preview only. Android sync needs a separate approval.

## What changes

- The replay cutscene's goal (`game/app.js`, the "GOAL: 3D frame at far end" block, about lines 1380 to 1400) is drawn today as a 2D outline with a hand-drawn net.
- Proposed: render the goal from `prototypes/football-props/goal.glb` (7.44 m wide, 2.44 m high, 120 mm tubes) with three.js, drawn over the existing canvas at the same far-end position.

## Why this is a screen change

The replay cutscene is a screen. Under the project rules, a screen rework needs an approved written design before code. This is that design.

## Options for the library

1. **Vendored three.js (recommended).** Copy `three.module.js` and `GLTFLoader.js` into `game/vendor/`. No `package.json` change. The Android build is not touched in this round.
2. **npm dependency (approved).** Add `three` to `package.json`. The game loads the same files from `game/vendor/three/`, copied by `scripts/vendor-three.js`.

## Build order

1. Web preview first: the goal renders in the replay on port 8000.
2. The user approves the preview.
3. Android sync only after a separate approval. No APK without a build number of 19 or higher, typed by the user.

## Not in scope

- Balance: unchanged.
- Other screens, the pitch, the match engine, and the 2D projection maths.
- The goal's net is not modelled. The GLB is an open frame, so the net is still drawn as lines.

## Risks

- The GLB is in mm and must be scaled to the game's pitch units.
- Loading an extra 3D file adds to the cutscene's first-load time. The file is about 26 KB, so this should be small.
- Rendering a second canvas on top of the 2D one must not break the reduce-motion and replay-hold behaviour from round 2.

## Approval needed

- [x] Approve the design above
- [x] Option 2 chosen: npm dependency `three@0.160.0`; `game/vendor/three/` is copied from it by `scripts/vendor-three.js`
- [ ] Web preview approved (pending)
- [ ] Android sync approved (pending, not requested)

## What was built

- `game/goal3d.js`: an orthographic overlay of the GLB, placed in the pitch's 800 x 480 pixel space. The 2D goal stays underneath as the fallback.
- `game/app.js`: lazy loader, a draw call on each replay frame, and hide calls where the pitch hides.
- `game/index.html` is unchanged. The overlay canvas `#goal3d` is in the app template next to `#pitch`.
- `game/style.css`: overlay styles.
- `game/models/goal.glb`: copy of the prototype GLB.

## Known limits

- (Fixed in round 4b: the camera is now perspective.) Earlier note: orthographic, not perspective. The goal looks flat-on, like the 2D goal. Players can run behind the goal frame and be hidden by it, since the overlay sits above the pitch.
- No new automated check was added. The suite (1315 checks) passes. Visual check in a browser is still needed.

## Round 4b: fixing the three limits

Status: APPROVED by the user ("approve round 4b"). Built in the web preview; Android not synced.

### 1. Perspective instead of flat

- The pitch's `proj()` is a hand-tuned curve, not a real camera, so no camera matches it exactly.
- Proposal: a `PerspectiveCamera` fitted to the goal's own projected points (the two post bases and the two top corners from `proj()`). The goal then gets the same tilt and depth as the pitch around it.
- Limit that remains: the match is exact at the goal only. It is not exact across the whole pitch.

### 2. Goal behind the players

- Proposal: render the 3D goal to an offscreen WebGL canvas, then call `ctx.drawImage()` on the 2D pitch canvas, after the goal's 2D outline and before the actors.
- This removes the overlay and its CSS positioning. Players then draw over the goal, as they should.
- Cost: one extra copy per frame during the replay only.

### 3. 3D net

- Procedural mesh, no new asset: a back and side net behind and around the frame, built from a grid with a thin-line texture and alpha.
- After the goal, the net ripples: a vertex offset over about 0.5 s, the same timing as the 2D ripple in `game/app.js`.
- The net is drawn as geometry, not as 2D lines.

### Scope and risks

- Balance: unchanged.
- Files: `game/goal3d.js`, `game/app.js` (the goal block and frame loop), `game/style.css` (overlay removed).
- Re-stamp and suite after the change. Reduce motion: the net does not ripple (same rule as round 2).
- Browser check is still needed. The sandbox has no headless browser, so the user must check the replay on the web preview.

## Approval needed

- [x] Approve round 4b as above
- [x] Built: perspective camera 1.5 m high, fitted to the 2D post corners (fit error under 0.3 px); goal drawn into the pitch canvas under the actors; 102-vertex procedural net that ripples for about 0.5 s after a goal (off with reduce motion)
- [ ] Browser check on the web preview (pending)
