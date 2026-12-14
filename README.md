# Agent Wars · Codex vs Claude Code

A turn-based artillery duel inside VS Code to play while your agent builds: destructible terrain, eight silly dev-themed weapons, six worlds, random events, loot crates and lava that starts rising after round 12.

> **Unofficial, non-commercial fan parody, made just for fun.** Free, no ads, no tracking. Not affiliated with OpenAI, Anthropic or Docker. See the [disclaimer](#disclaimer).

![Agent Wars gameplay](media/screenshot.png)

Click **Codex vs Claude** in the status bar or open **Agent Wars** in the activity bar. Play against a bot, watch bot vs bot, or play online with friends.

## Match formats

- **Quick Commit** — one round.
- **Sprint** — first to two wins, 15-second turns. Between rounds every player picks one of three perks within 12 seconds: More RAM (+25 HP), Firewall (25 shield), Collector (2× pickup reach), Cache (+1 to each limited weapon) or Fast Build (+50% walk speed). A draw awards no win.

Each round is played in a different world: Merge Valley, Silicon Jungle, Cyber Tokyo, Frozen Repository, Container Island and Production Hell. Every few turns an event kicks in: Jurassic Deploy, Dark Mode, Bug Invasion, Zero Gravity, Black Friday, Container Whale, Coffee Break or Production Down (lava rises, sudden death).

After a match the score table shows damage, hit rate, KOs, loot, healing and distance walked, plus MVP, Dependency Collector and Scrum Master awards.

## Online play

Enter a nickname, create a room and share the 6-character code. A room holds up to 8 players; everyone who joins gets their own nicknamed agent, split evenly between Codex and Claude Code. The host starts the match once everyone is in. Players can also join mid-match: the new agent appears on the next turn.

The host relays data between players, so the host's VS Code window has to stay open. PeerJS Cloud is used to set up the WebRTC connection; some corporate networks block it. The host runs the whole simulation; other players only send their key presses, which the host checks, so a modified client cannot change the match state. If a player disconnects, a bot takes over their agent until they rejoin with the same nickname. After a disconnect the host can reopen the saved room.

## Controls

- **A/D** or **←/→** — move, **W/S** or **↑/↓** — aim
- **Enter** — jump, **Shift+Enter** — backflip
- **1–8** — pick a weapon, **Q** — grenade fuse
- **Space** — hold to charge, release to fire
- Production Fire, Rate Limit and Rogue Agent: click the map
- **C** — camera back to your agent, **Esc** — hide the game

Progress is saved in the VS Code workspace.

## Weapons

| Key | Weapon | Ammo | How it works |
|---|---|---|---|
| 1 | Prompt Bazooka | ∞ | Rocket, wind pushes it |
| 2 | Hallucination Grenade | ∞ | Bounces, fuse 1–5 s |
| 3 | Fork Bomb | 3 | Explodes into 5 shards |
| 4 | Production Fire | 2 | Click the map: a fire zone that burns 12 HP per turn for 3 turns |
| 5 | rm -rf / | 1 | Heavy throw, huge blast after 4 s — run |
| 6 | 429 · Rate Limit | 1 | Click the map: 5 missiles from above |
| 7 | Rogue Agent | 2 | Click the map: a glitch bot drops in and blows up (34 damage, hits anyone close) |
| 8 | Memory Leak | 2 | Cuts a tunnel where you aim; agents it touches leak 9 HP per turn for 3 turns |

## Loot

| Crate | Effect |
|---|---|
| **+** Health | Heals 35 HP |
| **A** Ammo | +1 to every limited weapon |
| **R** Rare | +2 Production Fire or +2 Rogue Agent |
| **★** Golden cache | +20 shield and +1 to every limited weapon |
| **S** Shield | +25 shield |
| **?** Mystery | +40 shield or a context jump |

Shield absorbs damage before HP.

## Development

```sh
npm ci
npm run check
npm run build
npm test
npx vsce package --no-dependencies
npm run build:web   # static browser version in web/
```

### Browser version

`npm run build:web` builds `web/` (index.html, shim.js, game.js): a static page that runs the same game in any browser and can be hosted on any HTTPS server. `web-shell/shim.js` stands in for the VS Code API and keeps progress in `localStorage`. Online rooms work between the browser and VS Code versions. Every push to `main` deploys it to GitHub Pages (`.github/workflows/pages.yml`).

## Disclaimer

Agent Wars is an unofficial, non-commercial fan parody made just for fun. It is free, has no ads, no in-app purchases and no tracking (online play only uses the public PeerJS server to connect players). It is not affiliated with, endorsed by or sponsored by OpenAI, Anthropic or Docker. "Codex", "Claude", "Claude Code", "Docker" and related names, logos and characters are trademarks of their respective owners; they appear here only as a playful homage to name and picture the teams and jokes. If you are a rights holder and want something changed or removed, please [open an issue](https://github.com/vchornyiPM/agent-wars-vscode/issues).

## License

[MIT](LICENSE). Bundled third-party code: see [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).
