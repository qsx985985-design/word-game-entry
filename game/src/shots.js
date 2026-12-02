// Screenshot scenes for Weigh Your Words, behind ?shot=start|play|round|final.
//
// Each scene plays the real rules forward from a fresh game with a fixed
// seed, steered by a simple autopilot that types the round's answer word,
// so the frame is what a real game looks like and the same seed always gives
// the same frame. No scene fakes a state the rules cannot produce.

import { makeRandom } from './letters.js';
import {
  SCREEN_FINAL, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE,
  backspace, newGame, nextRound, tick, typeTile, weighWord,
} from './scale.js';
import { render } from './render.js';

/** Find the rack tile holding `letter` that is still free. */
function freeTile(game, letter) {
  return game.current.rack.find((tile) => !tile.used && tile.letter === letter);
}

/** Type a whole word through the real input path, letter by letter. */
function typeWord(game, word) {
  for (const letter of word.toUpperCase()) {
    const tile = freeTile(game, letter);
    if (!tile) return false;
    typeTile(game, tile.id);
  }
  return true;
}

/** Let `seconds` of the round timer run down. */
function runClock(game, seconds) {
  for (let i = 0; i < seconds; i += 1) tick(game);
}

/**
 * Stage the named scene on `game` (start, play, round or final; any other
 * name is start) and render it. Returns the game for the caller.
 */
export function stageShot(name, game) {
  if (name === 'play') {
    // Round 1 in progress: the answer word half-typed, the beam tipping.
    game.screen = SCREEN_PLAY;
    const answer = game.current.answer.toUpperCase();
    typeWord(game, answer.slice(0, 3));
    game.message = `"${answer.slice(0, 3)}" weighs ${game.typed.reduce((s, t) => s + t.weight, 0)} — keep going, the target is ${game.current.target}.`;
    game.messageKind = 'hint';
    runClock(game, 12);
    render(game);
    return game;
  }
  if (name === 'round') {
    // End of round 1: the answer word weighed and banked.
    game.screen = SCREEN_PLAY;
    typeWord(game, game.current.answer.toUpperCase());
    runClock(game, 9);
    weighWord(game);
    render(game);
    return game;
  }
  if (name === 'final') {
    // End of the whole game: play all five rounds honestly, solving each.
    game.screen = SCREEN_PLAY;
    while (game.screen !== SCREEN_FINAL) {
      if (game.screen === SCREEN_PLAY) {
        typeWord(game, game.current.answer.toUpperCase());
        runClock(game, 7);
        weighWord(game);
      } else if (game.screen === SCREEN_ROUND_END) {
        nextRound(game);
      }
    }
    render(game);
    return game;
  }
  // start: the title screen with the how-to-play panel.
  game.screen = SCREEN_TITLE;
  render(game);
  return game;
}

/** A fresh game with the fixed screenshot seed. */
export function shotGame(seed = 20261202) {
  return newGame(makeRandom(seed));
}

/** The ?shot= value from the page URL, or 'start'. */
export function shotName() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot') ?? 'start';
}

export { SCREEN_FINAL, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE, backspace };
