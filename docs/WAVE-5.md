# Wave 5: the owner's 20 points (December 2026)

State on 16 Dec 2026: published to `main` on 15 Dec 2026, after the owner's yes of that day, so it is in the live
web game. The app build preview-18 of 16 Dec 2026 holds it, cut from `42ff9cd` with the What's new for Preview 18:
the owner named the number 18 and asked for the build on that day.

This file is the record of the round: what was found, what the owner chose, what changed, what is not verified.
The lessons for the next person are in `docs/DEV-NOTES.md`, "Wave 5 notes".

## How the round went

1. 9 Dec: a first look at the web game as a player on a phone-size screen (320 to 430 px wide), next to what the
   owner's phone had shown. 20 points went on a list.
2. The owner answered a questionnaire (below) and asked for all 20, the broken ones first.
3. Each point: a failing check first, then the fix, then mutants (the real code broken on purpose, the new check
   must catch it), the whole suite, one small commit.

## The owner's choices

| When | Question | Choice |
|---|---|---|
| 9 Dec | Which points | All 20, the broken ones first. |
| 9 Dec | The server that had no address | The owner restores the Supabase project. Then a free scheduled request keeps it awake. |
| 9 Dec | Coin packs that paid out for free | No coins from the price buttons until real payment exists. The packs stay on the page, marked as coming soon. The same mark for any other control that is shown and does not work. |
| 9 Dec | The same name twice in a club | No two players of one club with the same full name. More names for each region. A shared surname stays allowed (brothers). |
| 14 Dec | The new names | The list as shown: 24 more first names and 24 more surnames for each region. |
| 14 Dec | Names of real people | Never form such a name again for a new player. A player of a save keeps his name. |
| 14 Dec | The check that failed by chance | Make it steady: 12 tries. Only the check changes, not the game. |

## The 20 points

Broken:

| # | Found | Now | Where |
|---|---|---|---|
| 1 | The server had no address: a free Supabase project is paused when it is not used. Ghost PvP, Rankings, Notices, Gifts, sign-in and cloud saves reached nothing. | The owner restored it. `.github/workflows/keep-awake.yml` makes three small reads twice a day, the ones the game makes signed out. A red run means the server did not answer. | workflow |
| 2 | Ghost PvP asked the server again each time a read failed: 782 to 1,099 requests in 3 s, a blank screen, Main Menu dead. | It asks once. After a failed read it says so and offers to try again. A failed refresh keeps the clubs already shown. | `app.js`, `cloud.js` |
| 3 | Rankings stayed on "Loading" for ever when the read failed. | It says it could not be reached and shows a retry. A read gives up after 12 s (`timedFetch`). | `app.js`, `cloud.js` |
| 4 | The three priced coin packs paid out for free and without limit (five presses: 10 to 3,260 LC). The server then refuses the save. | The packs stay listed, marked SOON, with no button and no money price. | `app.js`, `style.css` |
| 5 | The five speed buttons of a match were stacked, 294 px high. | One line from 360 to 430 px in both modes. At 320 px the club match takes two lines. | `style.css` |

Hard to read or use:

| # | Found | Now | Where |
|---|---|---|---|
| 6 | The club scoreboard read "CLA0 - 0LEG". | Name, score, name with room between them, and the minute in gold. Also for division, event and Friend matches. | `ml.js`, `app.js`, `style.css` |
| 7 | The rewards after a match ran out of their columns ("XP (LEVEL UP! +n SP)"). | The label is "XP". A level up has its own line. | `app.js`, `style.css` |
| 8 | The coin chips slid over the name of the game in the top bar. | The name stands on two lines where coins are shown. No overlap from 320 to 430 px, up to 1,253,000 GP. | `app.js`, `ml.js`, `style.css` |
| 9 | The club's league table was a list of rows with an INFO button and no played, won, drawn, lost. | A table: #, Club, P, W, D, L, GD, Pts. A club's name opens its information. The INFO button is gone. | `ml.js`, `style.css` |
| 10 | The club's match preview had no menu and no way back on the screen. | It ends with the club menu. | `ml.js` |
| 11 | 16 first names and 16 surnames for a region, drawn freely: 46 of 100 new squads held two players with the same full name. | No two players of a club share a full name. 40 first names and 40 surnames for each region. Names of real people are held back (`REAL_NAMES`). | `engine.js`, `ml.js`, `app.js` |
| 12 | The welcome sheet let the menu show through, and on a short screen its title and button were cut. | It is opaque and it scrolls. | `app.js`, `style.css` |
| 13 | Settings: an unstyled code box, an empty "Danger zone", buttons off centre. | Styled code boxes. "Danger zone" only with a save. An empty "Settings" panel is gone too. The way back is centred. | `app.js`, `style.css` |
| 14 | Club half time: 11 px words at the top of tall boxes. | 13.6 px, in the middle. | `ml.js`, `style.css` |

Small:

| # | Found | Now | Where |
|---|---|---|---|
| 15, 16 | Odds 9.9 px, position names 9.3 px, news filters 28 px high, top-bar buttons 31 px, the drawer's cross 30 by 25 px. | Odds and position names 11.5 px. Filters and top-bar buttons 36 px. The cross 44 by 44 px. | `style.css`, `app.js` |
| 17 | Programmer's words on a player's screen ("Engine.ECON.PACKS", "unit-tested", "threshold 1.6"). | Plain words. Every number is still the engine's. | `app.js`, `ml.js` |
| 18 | The AI Divisions bar was all red at 0 of 10 and 57% green after four defeats. | A quiet track. The bar shows matches played of 10, as its label says. | `ml.js`, `style.css` |
| 19 | The three odds of a match added up to 99 or 101 in 25 of 90 fixtures. | They add up to 100. Only the rounding of what is shown changed. | `engine.js` |
| 20 | Calendar: the status of a cup row ran 5 to 20 px out of its band. `docs/project-status.json` was of 5 Sep. | The status stays in its band (and reads "eliminated" without a dash before it). The status file is brought up to date. | `app.js`, `style.css`, `docs/` |

## What a player or the owner may not expect

- Point 9: the INFO button is gone. Press a club's name.
- Point 8: the name of the game stands on two lines next to the coins.
- Point 13: the empty "Settings" panel was removed.
- Point 17: the Skills screen said the age curve "peaks 18 to 23". The engine gives most at 17, and the screen says so now.
- Point 18: the divisions bar shows matches played, not a share of wins.
- Point 19: the rounding of the shown odds changed in `engine.js`. No probability changed. `game/test-fairness.js` passes.
- Point 11: saves that exist keep their players and their names, twins included. In a career that is in the middle
  of a season, the rival scorers keep their names until the next season starts. In a club that exists, this week's
  market and an open welcome pick show the same players (ratings and prices) under other names.
- Point 11: `REAL_NAMES` holds 310 full names found from memory, not looked up one by one. 178 of them could come out
  of the lists of before. It is not complete and cannot be: any mix of real first names and real surnames gives the
  name of some real person now and then.
- Point 1: the workflow runs from `main` only. GitHub switches a schedule off after 60 days without
  activity in the repository, and writes an email first.

## Not verified

- The app on a real phone. preview-18 was built on GitHub on 16 Dec 2026 (run 49894260547, every step green) and
  then opened as an archive: it says version 1.6.18 and its game files are the ones of `42ff9cd`. Nobody has
  installed it yet.
- Sign-in, cloud saves, redeem codes, gifts and the owner panel against the live server. Only signed-out reads were
  made. On 15 Dec 2026 the fixed game opened Ghost PvP, Rankings, Notices and Gifts against the live server: every
  read answered (HTTP 200), every list was empty, and each screen said so in plain words.
- The workflow on GitHub over time. It ran there twice, green both times: by hand on 15 Dec 2026 and on its
  schedule on 16 Dec 2026. What a red run looks like there was only seen in the suite, against a stand-in for `curl`.
- Later seasons of both modes, Friend Match on two phones, goalkeeper and defender careers, 2D Live and the 3D
  scenes, tablets, landscape, iPhone, `game/admin/`.

## Seen and not changed (for the next list)

- Sizes: card chips 9.3 px, attribute labels 9.9 px, badges 10.4 px, the Commentary and 2D Live buttons 33 px high,
  the squad sort box 24 px high.
- Small words at the top of tall boxes in Friend Match setup and the Rankings season chips (as point 14 was).
- Fixtures could put the same opponent on two matchdays in a row. The outstanding issues branch shuffles the first
  leg and mirrors it in the second. Existing saved fixture lists stay as they are; new seasons use the new order.
- Skills said "ETA". The outstanding issues branch gives a time estimate in plain words instead.
- The three mentalities at half time sit two and one.
- The Notices and Gifts reads had no time limit. Fixed on the outstanding issues branch: they now use the same 12 second limit as Rankings and Ghost PvP. The checks simulate stalled reads; the change has not been tried on a phone.
- Manager tags in a league table (`mlManagerOf` in `ml.js`) used only 8 of the 24 tags and could repeat in one table.
  The outstanding issues branch assigns distinct tags within the table and can use all 24; club eligibility is unchanged.
- A rival with the player's own name added his goals to the player's (`S.scorers`). On the outstanding issues branch
  that rival is recorded separately. Old totals already mixed together cannot be separated with the data saved.
- `docs/GAME-SPEC.md`, `docs/BUILD.md` and the release checklists were not read against the code in this round.

## How it was checked

- `game/test-wave5.js`: a new suite that runs the screens. It loads `engine.js`, `cloud.js`, `app.js` and `ml.js`
  whole into a stand-in page, draws a screen, presses its buttons and reads the result.
- Mutants: for every point the real code was broken on purpose, one place at a time, and the new checks had to fail.
- `npm run test:all` green before every commit. `node game/test-fairness.js` green.
- Before and after pictures and measurements in a real browser at 320, 360, 390, 412 and 430 px.

## Cloud recovery and backup safety, local follow-up

A player reported that a career was lost after uninstall, followed by no cloud save and immediate
session-expired messages. The diagnostics do not establish whether a cloud copy exists or why the
server returned an authentication error. No player account or production database was accessed.

On the outstanding issues branch:
- The client does not sign a player out just because a cloud request returns 401. Auth callbacks
  defer additional auth calls, and a temporary auth-service error does not discard a stored session.
- Automatic uploads wait for a successful cloud check; if a cloud career exists, they pause until
  restoration or explicit approval of a manual overwrite. A failed check cannot authorize an upload.
- A rejected automatic backup alerts the player and leaves a diagnostic. The sync-save request includes
  the public API key; its server-side CORS rules must be deployed before this client is released.
- Both sync-save source variants report database read and write failures rather than treating a failed
  read as no save or reporting an unsuccessful write as successful. A new season's reset match count
  no longer fails the previous-season validation check.

The edge function changes are local only, and require a separate approved Supabase deployment. The
client has not been published or tested against the real provider or an Android device. Existing
production builds and the deployed edge function retain their old behaviour until updated. These
changes do not recover a career that was never saved to cloud or another backup.

## Later phone reports: local follow-up

The main menu now groups careers, friend challenges, matches and updates into separate tabs on the
outstanding issues branch. Ghost PvP now exits its loading state on an unexpected rejected read;
this is a reproduced failure path, not proof that the reported phone blinking is resolved.

A restored career supplied by the owner was tested locally without modifying its original backup.
Its season-end transfer screen could be completed to reach season 2, but returning from the choice
and pressing the start control again recorded the same season twice. A pending transfer decision is
now saved and reopened without applying the season-end awards twice, including after a restart.
The exact reported phone failure still needs a device retest. No private save was added to this repo.

The ML player-training screen now has a direct button to Card Draws, where trainer cards already
have individual purchase controls. Trainer prices, drop rates and matchday caps were not changed.

## Daily inbox rewards (local implementation)

A seven-day calendar records a daily reward and shows separate BaL and ML claim buttons in the
Notices inbox. The owner-approved amounts are 125/150/175/200/225/250/250 BaL GP and
0.1/0.1/0.1/0.2/0.2/0.2/0.3M ML GP; day 7 adds 5 BaL LC and 2 ML LC. A missed day restarts
at day 1. Existing BaL rewards already credited on the migration day are not credited again.
Claim IDs are written with each career balance before the inbox entry is marked claimed, so a
retry after a local interruption does not pay that career twice. Pending entries are stored on the
device and included in new manual and Documents backups; old backups still load. They are not
account-synchronised: restoring a stale career or switching devices cannot guarantee global
exactly-once rewards, and device-clock changes are not a secure source of time. Do not market this
as server-enforced or verified on a phone. Existing cloud validation ceilings can reject high
balances accumulated without progressing seasons and require a separate cloud-policy decision.

## Optional online short codes (local implementation, not deployed)

The existing long offline challenge, result and backup codes are retained. Signed-in players can
also request six-digit online friend challenge or result codes, valid for 30 minutes. Short codes
are not secret or encrypted; friend match content should contain nothing private. A short recovery
code points to the existing cloud save and works only after signing in to the same account. The
normal restore preview and overwrite confirmation still apply. Sync the intended career first;
creating a code does not upload it. Failed lookups are limited per account, not globally across all
possible accounts, so this is not protection against a distributed guessing attack. A six-digit
code is never treated as authorization for another person's backup.

The additive SQL migration and new `short-code` edge function require separate owner review and
Supabase deployment. They have been exercised against an isolated PostgreSQL-compatible test engine
and a mocked edge runtime, not the live Supabase project. Never deploy or run the SQL until the
owner resumes guided deployment and existing cloud data and functions are backed up. The game falls
back to its existing long codes if short codes are unavailable. The `sync-save` fix is still a
separate, previously paused deployment. Short codes do not resolve the reported live sync failure.

## Browser-level follow-up: real lexical save state

The screen harness previously rewrote top-level `let` and `const` as `var`, hiding production-only
behaviour. With real script declarations, the grouped-menu variable was used before initialization
at boot. It now initializes before the boot screen. The same check exposed that cloud code was
looking for `window.S`, although the BaL save is a lexical `S`: BaL uploads could be skipped and a
confirmed cloud restore could save the prior local player instead of the chosen cloud player.
The local fix reads the actual BaL state, writes the chosen restore directly before rehydrating,
and refuses cloud restore during a live match. Manual and sign-in restore, manual and automatic
BaL sync, account changes and match protection have headless regressions. No cloud operation was
performed on the owner's data, and production or phone behaviour has not been verified.
