# Agent Wars · Codex vs Claude Code

A turn-based artillery duel inside VS Code: destructible terrain, eight silly dev-themed weapons, and lava that starts rising after round 12.

![Agent Wars gameplay](media/screenshot.png)

Click **Codex vs Claude** in the status bar or open **Agent Wars** in the activity bar. Matches are 1 vs 1: against a bot, bot vs bot, or against a live opponent.

## Online play

Enter a nickname, create a room and share the 6-character code. A room holds up to 8 players; everyone who joins gets their own nicknamed agent, split evenly between Codex and Claude Code. The host starts the match once everyone is in. Players can also join mid-match: the new agent appears on the next turn.

The host relays data between players, so the host's VS Code window has to stay open. PeerJS Cloud is used to set up the WebRTC connection; some corporate networks block it. The host runs the whole simulation; other players only send their key presses, which the host checks, so a modified client cannot change the match state. If a player disconnects, a bot takes over their agent until they rejoin with the same nickname. After a disconnect the host can reopen the saved room.

## Controls

- **A/D** or **←/→** — move, **W/S** or **↑/↓** — aim
- **Enter** — jump, **Shift+Enter** — backflip
- **1–8** — pick a weapon, **Q** — grenade fuse
- **Space** — hold to charge, release to fire
- Airstrike and teleport: click the map
- **C** — camera back to your agent, **Esc** — hide the game

Progress is saved in the VS Code workspace.

## Weapons

| Key | Weapon | How it works |
|---|---|---|
| 1 | Prompt Bazooka | Rocket, wind pushes it |
| 2 | Hallucination Grenade | Bounces, fuse 1–5 s |
| 3 | Fork Bomb | Explodes into 5 shards |
| 4 | Force Push | Melee shove, two per turn |
| 5 | rm -rf / | Heavy throw, huge blast after 4 s — run |
| 6 | Rate-Limit Airstrike | Click the map: 5 missiles from above |
| 7 | Context Teleport | Click a free spot on the map |
| 8 | Refactor Blowtorch | Cuts a tunnel where you aim |

Ammo crates add +1 to every limited weapon; med kits heal 35 HP.

## Development

```sh
npm ci
npm run check
npm run build
npm test
npx vsce package --no-dependencies
```

## Disclaimer

Agent Wars is an unofficial, fan-made parody. It is not affiliated with, endorsed by or sponsored by OpenAI or Anthropic. "Codex" and "Claude" are trademarks of their respective owners and are used here only to name the two teams. All artwork in the game is original.

## License

[MIT](LICENSE). Bundled third-party code: see [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).
