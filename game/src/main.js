// Bootstrap for Weigh Your Words: start a game, wire input and the timer,
// and stage a screenshot scene when the URL asks for one (?shot=start|play|
// round|final). A normal visit just opens the title screen.

import { makeRandom } from './letters.js';
import { SCREEN_PLAY, newGame, tick } from './scale.js';
import { render } from './render.js';
import { wireKeyboard } from './input.js';
import { shotGame, shotName, stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const game = shot ? shotGame() : newGame(makeRandom((Math.random() * 2 ** 31) | 0));
wireKeyboard(game, () => render(game));

// The round timer: one tick a second, only while a round is being played.
window.setInterval(() => {
  if (game.screen === SCREEN_PLAY) {
    tick(game);
    render(game);
  }
}, 1000);

if (shot) stageShot(shotName(), game);
else render(game);
