# Game dev routing: which agent file helps with which task

Read this when a task is game design, game economy, UI, copy, audio, performance, accessibility, or a done-claim on game work. Each agent file in `.agent/agents/` is a lens, not a tool. Use its checklists and vocabulary. It never overrides `CLAUDE.md`, `AGENTS.md`, or `.agent/coding-directives.json`.

## Hard limits (this stack, budget zero)

- Vanilla JS and Canvas, zero npm dependencies. Do not follow an agent file that asks for a framework, engine, bundler, or middleware.
- Simulation fairness wins: `game/test-fairness.js` is the contract. No design advice may make a displayed number differ from the engine's true odds.
- Losses never deduct coins or GP. Names stay fictional and global.
- Every number a file suggests is a `[PLACEHOLDER]` until a test or playtest backs it. Ask before you tune a balance value.

## Routing table

| Task | Agent files to consult | Pair with |
|---|---|---|
| New mechanic, career or match loop, GDD-style spec | `game-designer.md` | `coding-directives.json` ASSUMPTION_HALT (questionnaire first) |
| GP, LC, pack odds, drop rates, caps, prices | `economy-designer.md` | `game/test-fairness.js`, `test-ml.js`, `test-wave3.js` |
| Match pacing, highlights, half-time or extra-time flow | `level-designer.md` | `game/test-wave2.js` |
| Commentary, news, reward and error copy | `narrative-designer.md` | `ux-writing` then `copywriting` skills (`applies_to_project` yes) |
| A new or changed screen, HUD, card or button | `design-ui-designer.md`, `design-ux-architect.md` | `coding-directives.json` PREMIUM_INTERACTION and VISUAL_STABILITY |
| Before a UI change ships | `design-ui-finish-gate-reviewer.md` | a screenshot or a browser check at phone size |
| Canvas or animation cost, low-end Android | `technical-artist.md`, `testing-performance-benchmarker.md` | measured frame times, not guesses |
| Reduced motion, text size, touch targets, contrast | `testing-accessibility-auditor.md` | `prefers-reduced-motion` in `game/style.css` |
| Sound effects, music, match audio | `game-audio-engineer.md` | Web Audio only; no FMOD or Wwise (`n-a` here) |
| Playful detail that must not cost fairness or clarity | `design-whimsy-injector.md` | the PREMIUM_INTERACTION rule: interaction never buys an advantage |
| Drift across many AI sessions or tools | `specialized-codebase-archaeologist.md` | `git log`, `docs/project-status.json` |
| Any "it is done" claim on game work | `testing-reality-checker.md` | `npm run test:all` read in the same turn |

## Not used for this project

Do not invoke these files for Football Legend. Each one targets a different stack or industry:

- Engines: `godot-*`, `unity-*`, `unreal-*`, `roblox-*`, `blender-addon-engineer.md`
- Other audio middleware and shader pipelines: `godot-shader-developer.md`, `unity-shader-graph-artist.md`, `unreal-technical-artist.md`
- Browser end-to-end tooling: `testing-test-automation-engineer.md` (Playwright or Cypress need new dependencies, so it stays `on-request` in `master-skills.json`)
- Other industries: legal, healthcare, finance, HR, real estate, retail, hospitality, education, government, and the sales and support files
- Multi-agent orchestration: `agents-orchestrator.md`, `agentic-identity-trust.md`. No subagent runtime exists here.

## Procedure

1. Check the table for the task. If no row fits, ask the user with a questionnaire, one RECOMMENDED option included.
2. Read the listed agent file. Use its checklist only where it fits this stack.
3. Apply the pair column before you change code. Fairness and economy checks come first.
4. Finish with `npm run test:all` and `node game/test-fairness.js`, read their exit codes, then make the claim.
