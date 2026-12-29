# Design round 1: graphics, UI, and gameplay feel (proposal, not yet approved)

Status: approved for 1A, 1B and 1C (no balance change). Built on the web preview; Android waits for approval. Results are in the section Done at the end.

Agents consulted (see `.agent/game-dev-routing.md`): `technical-artist.md`, `testing-performance-benchmarker.md`, `testing-accessibility-auditor.md`, `design-ui-designer.md`, `design-ux-architect.md`, `design-ui-finish-gate-reviewer.md`, `game-designer.md`, `narrative-designer.md`, `design-whimsy-injector.md`.

## What the code shows (evidence)

| # | Finding | Where | Why it matters |
|---|---|---|---|
| F1 | No `prefers-reduced-motion` rule anywhere in the game. | `game/style.css`, `game/app.js` (no `matchMedia` call) | Project rule (PREMIUM_INTERACTION): motion must respect the user's setting. |
| F2 | Four looping animations run with no way to turn them off: `pulse` (1.6 to 2 s), `atkpulse` (0.9 s), `legglow` (2 s), plus the `fadeIn` on every screen. | `style.css` lines 25, 90, 233, 307, 407, 426 | Constant motion on low-end Android costs frame budget, and it can distract. |
| F3 | 31 font sizes were below 0.75 rem (about 11 px at the smallest). | `style.css`, values from `.5rem` to `.74rem` | Small text is hard to read on a phone. Accessibility target: a floor of 0.75 rem. |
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

## Done (round 1, web preview)

- **1A, motion:** one rule stops all CSS animation for the OS setting (`prefers-reduced-motion`) and for an in-game **Reduce motion** switch on the Settings screen (`#tgmotion`, saved as `reduceMotion`, applied at start-up). The canvas frame loops (F4) are not changed in this round.
- **1B, legibility:** all 31 font sizes below 0.75 rem were raised to 0.75 rem. The 36 px `chip` stays: its existing uses are secondary (Notices, Refresh), so no main action needed a larger target.
- **1C, match feel:** the live view already flashes cues for goals, saves, misses, cards, injuries and substitutions, so no new cue was added. Saves, misses, goals for and goals against each gained two lines (five per pool). The one em dash in those pools was removed. No odds, economy, or reward changed.
- **Tests:** `game/test-wave5.js` gained 8 round-1 checks. Each was seen failing first, and each was mutation-tested (drop the rule, put one size back, drop the lines).

- **Round 2, canvas motion (F4):** one helper, `flReduceMotion()`, reads the in-game switch and the OS setting. With Reduce motion on, the 3D cutscene jumps to its last frame (the outcome card, GOAL, SAVED or WIDE) and holds it for its normal time. The goal replay shows its still final frame for 1.2 seconds, then the live pitch resumes. The live 2D pitch is unchanged, as approved.
- **Tests:** three round-2 checks in `game/test-wave5.js`, each seen failing first and mutation-tested.

Not done: dashes elsewhere in `app.js` (about 60 in other screens, a house-style issue for a later round), and any phone test.
