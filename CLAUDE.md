# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A VS Code extension ("Agent Wars: Codex vs Claude") — a turn-based artillery game (destructible terrain, lava rises after round 12) running in a webview. Solo vs bot and bot vs bot are 1v1; online rooms (PeerJS/WebRTC, 6-char code, up to `MAX_PLAYERS`=8) give every connected player their own nicknamed agent, split between the two sides. UI strings are in English. Formats: Quick Commit (`goal`=1) or Sprint (`goal`=2, first to two wins; between rounds `phase='break'` lets each player pick a perk, then `Match.advance()` builds a fresh match on the next world). Unofficial non-commercial fan parody: keep the disclaimer in README and in the in-game Controls panel.

## Commands

```sh
npm ci
npm run check     # tsc --noEmit (type check only; esbuild does the actual build)
npm run build     # node build.mjs → out/extension.js (node/cjs) + out/game.js (browser/iife)
npm test          # node test/game.cjs
npx vsce package --no-dependencies   # produces agent-wars-<version>.vsix
npm run build:web # static browser build in web/ (build-web.mjs + web-shell/shim.js); deployed to GitHub Pages on push to main
```

There is no test runner or per-test selection: `test/game.cjs` is a single assert script. It bundles `Match` and `bot` from source with esbuild on the fly and stubs `document` (canvas context) so the game core runs in Node. To run only part of it, temporarily comment out blocks. The full bot-vs-bot matches (3 difficulty levels) are the slow part.

## Architecture

Two bundles, built by `build.mjs`:

- **Extension host** (`src/extension.ts`): creates a webview panel (`agentWars.match`) and a sidebar webview view (`agentWars.sidebarView`), both loading `src/webview/index.html` at runtime (it's read from disk, so `src/webview/index.html` must ship — note `.vscodeignore` excludes only `src/**/*.ts`). Placeholders `__SOURCE__`, `__NONCE__`, `__GAME__` are substituted; CSP allows only nonce scripts and `*.peerjs.com` connections. The host keeps the latest match state and persists it to `workspaceState` on flush. Only one webview "owns" the game at a time: a `focus` message from a view freezes all others and sends it `restore` with the saved state.
- **Webview** (`src/webview/main.ts` → `out/game.js`): DOM wiring, input, fixed-step 60 Hz loop, HUD, save/restore via `acquireVsCodeApi().setState` plus `save` messages to the host.

Webview modules:
- `core/StateMachine.ts` — `Match`: all game rules. Built from a roster of `Player {key,name,side,bot}`; each unit carries `name`, `owner` (`'host'`, a guest's PeerJS id, or `''` for a native bot) and `bot` (AI-controlled right now). Turns alternate sides and rotate within a side via `s.order`; `addPlayer()` spawns a late joiner. Damage goes through `hurt()` (shield first, then HP, credits `stats` to the attacker). `advance()` replaces `m.s` and `m.t` wholesale — `main.ts` detects `s!==m.s` after `tick()` and re-sends `MATCH_INIT`. Unit `id` must equal its index in `s.units` (append-only). **All match state lives in the plain-JSON object `m.s`** (units, shots, ammo, phase, timer, wind, RNG state, terrain cuts…). `tick()` advances one frame; `input(op, v)` applies player actions; `next()` advances turns.
- `core/World.ts` — world names, map rotation (`s.deck`, seeded separately from the match RNG) and random events (`updateEvent`, every 4 turns).
- `core/PRNG.ts` — `random(s)` is a mulberry-style PRNG whose state is `s.rng` inside the match state.
- `physics/Terrain.ts` — terrain is generated deterministically from `seed` (the pixel colouring pass, incl. the dark cave back wall where `mask` is 0, is visual only); destruction is recorded as `s.cuts` (`[x,y,r]`, negative r builds). `Match.load(s)` rebuilds terrain by regenerating from seed and replaying cuts.
- `controllers/AICtrl.ts` — `bot(m)` drives the active unit by calling `m.input`/mutating `m.s` (plan stored in `s.botPlan` etc.).
- `controllers/NetCtrl.ts` — PeerJS wrapper, star topology: host peer id `agent-wars-v5-<CODE>`, guests send their nickname as connection metadata and are keyed by PeerJS id.
- `ui/Sprites.ts` — `drawAmmo()` vector sprites for weapons/projectiles, used by both the hotbar icons and the arena.
- `ui/Pixel.ts` — shared palette `P` and character-map sprites (grave, drone, turn arrow); the agents are vector paths in `agent()` (Codex cloud with `>_`, Claude Code critter) — the owner wants their look kept as is. `portrait()` for DOM use.
- `ui/Valley.ts` — per-world backdrops and event visuals (visual only). `ui/Score.ts` — break/end score table and perk buttons.
- `ui/Arena.ts` — renders the scene at full resolution with smoothing (backdrop from `Valley`, then terrain, zones, agents, crates, shots); names/HP bars/damage numbers go in a second world-space pass. Backdrop, particles, screen shake, wind dust and lava animation are local visual state in `Arena` — never put them in `m.s`. Explosion bursts are detected from `s.fx` by a position key because `m.s` is replaced on every network sync., `ui/Finale.ts` (end-of-match overlay), `ui/SoundFX.ts`.

### Determinism invariant

The game must stay fully deterministic and serializable: `structuredClone(m.s)` → `new Match(0).load(...)` → ticking both must produce identical `s` and terrain `mask` (the test asserts this for every weapon). Consequences:
- Never use `Math.random()`, `Date`, or non-JSON values (class instances, functions, Maps) in game logic or in `m.s`; use `random(m.s)`.
- Any terrain change must go through `Match.cut()` so it is recorded in `s.cuts`.

### Online sync model

Host-authoritative: in an online match only the host simulates (`runsHere()` in `main.ts`), every turn, including guests' turns and bot turns, and keeps simulating while its view is unfocused (a `setInterval` fallback covers a hidden view). A guest never sends state: on its own turn `act()` sends `INPUT {op,v}` (key presses only); the host accepts it only from the active unit's owner, only for ops in `INPUT_OPS`, with `v` limited to boolean / integer / `[x,y]`, and runs it through `Match.input()`. The host broadcasts `UNIT_SYNC` (every 3 frames), `ACTION_FIRE` and `TURN_END_SNAPSHOT` with the full state minus `cuts`, plus `newCuts` since its last send; guests check the cuts (`validCut`) and replace `m.s`. Guests trust the host.

Roster changes: joins/rejoins (same nickname) are queued in `pending` and applied by `admit()` at the start of the host's next frame; a disconnect flips that player's units to `bot=true` immediately. Other messages: `LOBBY` (pre-match player list), `MATCH_INIT` (full state, also sent to late joiners), `PRESENCE`, `FULL`. Also `PERK {seed,i}` from a guest during a break (validated by `Match.choose`). PeerJS ids are prefixed `agent-wars-v5-`; bump it whenever the protocol changes so old clients can't join.

## Code style

Source is written in a deliberately compact, dense style (one-line functions, short names, minimal whitespace). Match it when editing rather than reformatting files.
