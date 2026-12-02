[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/qsx985985-design/word-game-entry/rank.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/qsx985985-design/word-game-entry/reward.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# ⚖️ Weigh Your Words

A word game where every word is **weighed**. Each letter carries a weight
(A = 1, E = 1, J = 8, Q = 10 …), and every round the scales demand a real word
that weighs **exactly** the target — not one gram more, not one less.

## The twist

Most word games ask for the longest or fanciest word. This one asks for the
word that *balances the scales*. You get a rack of 7 letter tiles and a target
weight; the beam tips left while your word is too light and right while it is
too heavy, and only an exact balance banks points. Every round is winnable:
the rack is always built around a real word that hits the target exactly, so
the puzzle is finding it before the 45-second timer or your 3 attempts run out.
Exact hits in a row build a combo multiplier.

## How to play

- **Click a tile** (or type its letter) to add it to your word.
- **Enter** (or the *Weigh it!* button) weighs your word. It banks points only
  when it is a real word and weighs exactly the target.
- **Backspace** takes a letter back; **Esc** clears the word; **H** opens help.
- A wrong word costs one of 3 attempts. Points: target weight + 5 per letter +
  seconds left, times your combo. 5 rounds.

## Play it

Runs offline from static files — no install, no network:

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

or open `game/index.html` in desktop Chrome directly.

## Files

- `game/` — the game itself: `index.html` plus `src/` modules, one job each
  (`words.js` the dictionary, `letters.js` weights and round building,
  `scale.js` the game state, `render.js` the screens, `input.js` the
  controls, `shots.js` the screenshot scenes, `main.js` the bootstrap).
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json`.
- `screenshots/` — real renders of the game: the how-to-play screen, a round
  in progress, the end of a round, and the final weigh-in.
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged.
