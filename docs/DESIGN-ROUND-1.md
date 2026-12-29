# Design round 1: graphics, UI, and gameplay feel (proposal, not yet approved)

Status: proposal. No code changed in this round. Each change below waits for approval (`.agent/coding-directives.json`, ASSUMPTION_HALT). Balance and odds are out of scope until you give the values.

Agents consulted (see `.agent/game-dev-routing.md`): `technical-artist.md`, `testing-performance-benchmarker.md`, `testing-accessibility-auditor.md`, `design-ui-designer.md`, `design-ux-architect.md`, `design-ui-finish-gate-reviewer.md`, `game-designer.md`, `narrative-designer.md`, `design-whimsy-injector.md`.

## What the code shows (evidence)

| # | Finding | Where | Why it matters |
|---|---|---|---|
| F1 | No `prefers-reduced-motion` rule anywhere in the game. | `game/style.css`, `game/app.js` (no `matchMedia` call) | Project rule (PREMIUM_INTERACTION): motion must respect the user's setting. |
| F2 | Four looping animations run with no way to turn them off: `pulse` (1.6 to 2 s), `atkpulse` (0.9 s), `legglow` (2 s), plus the `fadeIn` on every screen. | `style.css` lines 25, 90, 233, 307, 407, 426 | Constant motion on low-end Android costs frame budget, and it can distract. |
| F3 | Many labels are 0.68 to 0.72 rem (about 11 px). | `style.css`, 21 declarations at `.68rem`, `.7rem`, `.72rem` | Small text is hard to read on a phone. Accessibility target: a floor of 0.75 rem. |
| F4 | Two canvas views (`getContext`, 2 places) and 5 `requestAnimationFrame` loops. | `game/app.js` | Animation cost is the main graphics risk. It needs a measured budget, not a guess. |
| F5 | Button minimum height is 44 px (good) with one exception: `button.chip` is 36 px. | `style.css` lines 52, 385 | Below the 44 px touch target. Keep 36 px only where the chip is not the main action. |

## Proposed changes

### Round 1A: Graphics and motion (technical-artist, performance, accessibility)
1. Add one `@media (prefers-reduced-motion: reduce)` block in `style.css`. It turns off `pulse`, `atkpulse`, `legglow`, and the `fadeIn` on `.screen`. Static state stays the same (no information is lost; the glow only becomes still).
2. Add a settings toggle "Reduce motion" that sets the same class on `<html>`, so players who do not use the OS setting can still turn motion off. This needs a new row in `settingsScreen()` (app.js line 4874) and a `flSettings` key. No new dependency.
3. Test first: a check in `game/test-wave5.js` that the reduced-motion block exists and covers each of the four animation names (F1, F2). Mutation test: delete the block and the check must fail.
4. Measure: record a frame-time sample for the match screen on desktop Chrome before and after (no Android device here; state it as not verified on phone).

### Round 1B: UI legibility (ui designer, UX architect, finish-gate reviewer)
1. Raise the small-text floor from 0.68 to 0.72 rem to 0.75 rem for body labels only (F3). Numbers in `.scoreline`, `.clock`, and currency cells already use tabular numerals and keep their widths.
2. Raise the chip minimum height only where it is the main action (F5). Keep it at 36 px for secondary chips and record the list of exceptions in the test.
3. Test first: a check that no rule in `style.css` sets `font-size` below 0.75 rem for a text class, with a short exception list for the HUD minute and crest labels.
4. Finish gate: the UI finish reviewer checks each changed screen against a written contract (what must be readable at 360 px width).

### Round 1C: Gameplay feel without balance change (game designer, narrative designer, whimsy injector)
1. Match feedback: a short, fixed-duration text cue after a goal or a save (already spectated, so no player input is involved). Wording comes from the existing commentary lines, not new numbers.
2. Commentary variety: add lines to existing commentary pools, each written with no dashes and no real player names (CLAUDE.md principle 2).
3. Not changed: the displayed odds, the engine, the economy, the rewards. A check in `game/test-fairness.js` must still pass unchanged.

## Out of scope in this round

- Any change to odds, probabilities, drop rates, prices, or rewards (needs your values).
- A new screen or a full visual redesign (needs a separate design approval).
- An APK build (you asked for the web preview first; Android waits for your approval).

## Questions for approval

1. Approve 1A (motion, with the settings toggle)?
2. Approve 1B (text floor 0.75 rem, chip exceptions)?
3. Approve 1C (match feedback cue and commentary lines, no balance)?
4. Balance: name the values, or say "no balance change this round".
