// Keyboard and mouse input for Weigh Your Words.
//
// Keyboard: type a letter to add its tile, Backspace to take one back,
// Enter to weigh the word, Escape to clear it, H for help, Space/Enter on
// the title screen to start. Mouse: click tiles and buttons (wired in
// render.js). Every key handler re-renders through the callback given here.

import { SCREEN_PLAY, SCREEN_TITLE, backspace, clearTyped, typeTile, weighWord } from './scale.js';

/** Wire keyboard input for `game`; `rerender` is called after every key. */
export function wireKeyboard(game, rerender) {
  document.addEventListener('keydown', (event) => {
    if (game.showHelp) {
      if (event.key === 'Escape' || event.key.toLowerCase() === 'h') {
        game.showHelp = false;
        rerender();
      }
      return;
    }
    if (game.screen === SCREEN_TITLE) {
      if (event.key === 'Enter' || event.key === ' ') {
        game.screen = SCREEN_PLAY;
        rerender();
      }
      return;
    }
    if (game.screen !== SCREEN_PLAY) return;
    const key = event.key.toLowerCase();
    if (key === 'enter') {
      weighWord(game);
      rerender();
    } else if (key === 'backspace') {
      backspace(game);
      rerender();
    } else if (key === 'escape') {
      clearTyped(game);
      rerender();
    } else if (key === 'h') {
      game.showHelp = true;
      rerender();
    } else if (/^[a-z]$/.test(key)) {
      const free = game.current.rack.find(
        (tile) => !tile.used && tile.letter.toLowerCase() === key,
      );
      if (free && typeTile(game, free.id)) rerender();
    }
  });
}
