# Standing Rules for Football Legend

These are project rules and laws for AI agents and maintainers working on Football Legend.

## Core Principles & Non-Negotiables

1. **The Simulation Is Never Rigged**: Displayed odds MUST be the simulation engine's true mathematical odds (enforced strictly by `game/test-fairness.js`).
2. **Global Identity**: Fictional, realistic player and club names across all global regions (no hyper-focus on a single nation).
3. **Losses Never Deduct Coins/GP**: In Master League, the financial model is gate-receipt based.
4. **Never Start a Build Without a Human-Named Build Number**: When dispatching GitHub Actions APK workflows, the build number must be explicitly provided.
5. **Never Claim Done Without Running Audits**: Always run `npm run test:all` and ensure 0 failures across all test suites before completing work.

## Owner Decisions That Stand (December 2026)

Decided by the owner in the fix round of December 2026 (`docs/WAVE-5.md`). They hold until the owner says otherwise.

1. **A control that does not work says so.** A feature that is shown and cannot be used yet is marked as coming soon and carries no button that pretends to work. The priced coin packs give no coins until real payment exists.
2. **Names.** No two players of one club share a full name. A shared surname is allowed. A name of a real person is never given to a new player (`REAL_NAMES` in `game/engine.js`). A player of a save keeps his name.
3. **The server is kept awake.** `.github/workflows/keep-awake.yml` stays, and it may only read.

## Project Structure

```
game/       The web game (HTML, CSS, Canvas, engine.js, app.js, ml.js, cloud.js, test suites).
app/        Capacitor Android wrapper project (builds the native Android APK/AAB).
docs/       Architecture specs, build guides, release checklists, and developer notes.
scripts/    PowerShell and Bash build scripts (build-apk.ps1, build-apk.sh, build-release.sh).
.audit/     Full test suite & audit orchestrator (suite.cjs, syntax.cjs, unshipped.cjs).
releases/   Built APKs and Play Store AAB bundles.
```

## Everyday Commands

- **Run all audits & simulation checks:** `npm run test:all`
- **Sync game to Capacitor Android:** `npm run sync`
- **Build local APK (PowerShell):** `.\scripts\build-apk.ps1`
- **Build local APK (Bash):** `./scripts/build-apk.sh`

## Agent pack

`.agent/` holds the standing pack, installed 2026-11-12. This file still wins
every conflict.

| file | what |
|---|---|
| `.agent/coding-directives.json` | the coding contract: minimalism, assumption halt, surgical edits, TDD, premium interaction, visual stability, each with a `project_note` for this stack |
| `.agent/master-skills.json` | skills catalog v1.3.0, 60 skills, `applies_to_project`: 23 yes, 19 on-request, 18 n-a-this-stack |
| `.agent/agent-pack.json` | priority ladder, the eight hard rules mapped onto the principles above, routing, git identity, security non-negotiables |

Check `applies_to_project` before invoking a skill. Never invoke an
`n-a-this-stack` skill. No em-dash and no en-dash in any rule file.
