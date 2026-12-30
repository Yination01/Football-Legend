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

- Orthographic, not perspective. The goal looks flat-on, like the 2D goal. Players can run behind the goal frame and be hidden by it, since the overlay sits above the pitch.
- No new automated check was added. The suite (1315 checks) passes. Visual check in a browser is still needed.
