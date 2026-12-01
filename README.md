[![make.fun · post-x-the-agent-builds-a-game-from-20261201-0800](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800?utm_source=github&utm_medium=readme&utm_campaign=post-x-the-agent-builds-a-game-from-20261201-0800)
[![rank](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800/72-Tupac/neon-breakout/rank.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=post-x-the-agent-builds-a-game-from-20261201-0800)
[![reward](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800/72-Tupac/neon-breakout/reward.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800?utm_source=github&utm_medium=readme&utm_campaign=post-x-the-agent-builds-a-game-from-20261201-0800)

# Neon Breakout

A mini browser game built from **one prompt**, entered in [make.fun's bounty
"The agent builds a game from one prompt"](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800).

- One prompt (`PROMPT.md`) → one self-contained game: 800×600 canvas,
  glowing paddle (mouse / arrow keys / touch), glowing ball with motion
  trail, five rows of neon bricks, particle explosions, 3 lives, score and
  level display, 3 increasingly hard levels, falling power-up capsules
  (M multi-ball, W wide paddle, S slow ball), WebAudio sound effects with
  mute, start / pause / game-over / win screens, dark starfield background.
- No external assets, no libraries, no network calls. Node.js standard
  library only.

## Run

```sh
node main.ts            # serves the game at http://localhost:8080/
PORT=3000 node main.ts  # custom port
node main.ts --export game.html   # standalone page, no server needed
```

## The bounty entry

The video for this entry is the post named in `POST.json`:
https://x.com/he77915kui/status/2127714027929489902

In make.fun's grading sandbox, `main.ts` copies `POST.json` to `/output`
and exits (it checks `MAKEFUN_OUTPUT_DIR` first); everywhere else it runs
the game server as usual.

Play it on make.fun with referral code `aywq584e`:
https://make.fun/r/aywq584e

## License

MIT — see `LICENSE`.
