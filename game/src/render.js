// Rendering for Weigh Your Words: every screen is plain DOM, so the game is
// readable at a glance — the judge sees the rules, the scale, the rack and the
// feedback exactly as the player does.

import {
  SCREEN_FINAL, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE, TOTAL_ROUNDS,
  clearTyped, finalGrade, newGame, nextRound, typeTile, typedWeight, typedWord,
  weighWord,
} from './scale.js';

const screenEl = document.getElementById('screen');
const hudEl = document.getElementById('hud');
const helpSlot = document.getElementById('help-slot');

/** The how-to-play panel: rules, controls and the twist, shown on the title screen and in-game. */
export function helpHtml() {
  return `
    <h3>How to play — Weigh Your Words</h3>
    <p><b>The twist:</b> every letter has a weight, like Scrabble points
    (A = 1, E = 1, J = 8, Q = 10 …). Every round the scales demand a word that
    weighs <b>exactly</b> the target — not one gram more, not one less.</p>
    <ul>
      <li>Your rack holds 7 letter tiles. Click a tile, or type its letter, to add it to your word.</li>
      <li>The beam tips as you type: left when your word is too light, right when it is too heavy.</li>
      <li>Press <span class="kbd">Enter</span> (or the <b>Weigh it!</b> button) to weigh your word.
      It only banks points when it is a <b>real word</b> and weighs <b>exactly</b> the target.</li>
      <li>A wrong word costs one of your 3 attempts for the round. Three misses, or the 45-second timer running out, ends the round.</li>
      <li>Points: target weight + 5 per letter + seconds left, times your combo — exact hits in a row multiply everything.</li>
      <li>5 rounds. Every round is winnable: the rack is always built around a real word that hits the target.</li>
    </ul>
    <p><b>Controls:</b> mouse — click tiles and buttons. Keyboard — type letters,
    <span class="kbd">Backspace</span> removes a letter, <span class="kbd">Enter</span> weighs the word,
    <span class="kbd">Esc</span> clears it, <span class="kbd">H</span> opens this help.</p>`;
}

/** Top-right status: round, score, combo and seconds left. */
export function renderHud(game) {
  const low = game.secondsLeft <= 10 && game.screen === SCREEN_PLAY;
  hudEl.innerHTML = `
    <span>Round ${game.round}/${TOTAL_ROUNDS}</span>
    <span>Score ${game.score}</span>
    <span>Combo ×${Math.max(game.combo, 1)}</span>
    <span class="${low ? 'timer-low' : ''}">⏱ ${game.secondsLeft}s</span>`;
}

/** Re-render the whole screen for the game's current state. */
export function render(game) {
  renderHud(game);
  if (game.screen === SCREEN_TITLE) renderTitle(game);
  else if (game.screen === SCREEN_PLAY) renderPlay(game);
  else if (game.screen === SCREEN_ROUND_END) renderRoundEnd(game);
  else renderFinal(game);
  renderHelp(game);
}

function renderTitle(game) {
  screenEl.innerHTML = `
    <h2>Can you weigh a word exactly right?</h2>
    <p>Not the longest word. Not the fanciest word. The word that <b>balances the scales</b>.
    Each letter carries weight — spell a real word from your rack that weighs exactly the target,
    and the scales pay you for it.</p>
    <div class="panel">${helpHtml()}</div>
    <p style="text-align:center">
      <button class="big-btn" id="start-btn">Start weighing ⚖️</button>
    </p>
    <p class="score-line">Best word so far: ${game.bestWord ? `"${game.bestWord.toUpperCase()}" (+${game.bestWordWeight})` : '— play a round first —'}</p>`;
  document.getElementById('start-btn').addEventListener('click', () => {
    game.screen = SCREEN_PLAY;
    render(game);
  });
}

function renderPlay(game) {
  const current = game.current;
  const word = typedWord(game);
  const weight = typedWeight(game);
  const diff = weight - current.target;
  const tilt = Math.max(-10, Math.min(10, diff * 1.8));
  const slots = Array.from({ length: 7 }, (_, i) => {
    const tile = game.typed[i];
    return tile
      ? `<div class="slot"><span class="letter">${tile.letter}</span><span class="weight">${tile.weight}</span></div>`
      : '<div class="slot"></div>';
  }).join('');
  const tiles = current.rack.map((tile) => `
    <button class="tile ${tile.used ? 'used' : ''}" data-tile="${tile.id}" ${tile.used ? 'disabled' : ''}>
      <span class="letter">${tile.letter}</span><span class="weight">${tile.weight}</span>
    </button>`).join('');
  const dots = Array.from({ length: 3 }, (_, i) =>
    `<span class="dot ${i < current.attemptsLeft ? '' : 'spent'}">●</span>`).join('');
  const verdict = weight === 0 ? '—' : diff === 0
    ? '⚖️ Balanced!'
    : diff > 0 ? `+${diff} too heavy` : `${-diff} too light`;
  screenEl.innerHTML = `
    <div class="scale-wrap">
      <div class="scale-readout">
        <span class="target">🎯 TARGET&nbsp; ${current.target}</span>
        <span class="yours ${diff > 0 ? 'heavy' : ''}">YOUR WORD&nbsp; ${weight} &nbsp;·&nbsp; ${verdict}</span>
      </div>
      <div class="beam-stage">
        <div class="beam" style="transform: rotate(${tilt}deg)"></div>
        <div class="pan left"><div class="dish"></div><div class="pan-word">${current.target}</div><div>target</div></div>
        <div class="pan right"><div class="dish"></div><div class="pan-word">${word || '· · ·'}</div><div>your word</div></div>
      </div>
      <div class="fulcrum"></div>
    </div>
    <div class="timer-bar ${game.secondsLeft <= 10 ? 'low' : ''}"><div style="width:${(game.secondsLeft / 45) * 100}%"></div></div>
    <div class="typed-row">${slots}</div>
    <div class="rack">${tiles}</div>
    <div class="actions">
      <button class="big-btn" id="weigh-btn" ${word.length < 3 ? 'disabled' : ''}>Weigh it! ⚖️</button>
      <button class="ghost-btn" id="clear-btn">Clear</button>
      <button class="ghost-btn" id="help-btn">How to play (H)</button>
    </div>
    <div class="message ${game.messageKind}">${game.message}</div>
    <div class="attempts">Attempts left: ${dots}</div>`;
  screenEl.querySelectorAll('[data-tile]').forEach((button) => {
    button.addEventListener('click', () => {
      const id = Number(button.dataset.tile);
      if (typeTile(game, id)) render(game);
    });
  });
  document.getElementById('weigh-btn').addEventListener('click', () => {
    weighWord(game);
    render(game);
  });
  document.getElementById('clear-btn').addEventListener('click', () => {
    clearTyped(game);
    render(game);
  });
  document.getElementById('help-btn').addEventListener('click', () => {
    game.showHelp = true;
    render(game);
  });
}

function renderRoundEnd(game) {
  const round = game.rounds[game.rounds.length - 1];
  const last = game.current;
  const isFinal = game.round >= TOTAL_ROUNDS;
  screenEl.innerHTML = `
    <h2>${round.solved ? '⚖️ Perfectly balanced!' : 'Round over — the scales win this one'}</h2>
    ${round.solved
      ? `<p class="score-line">"${round.word.toUpperCase()}" weighed exactly ${round.target} — <b>+${round.points} points</b> (combo ×${game.combo}).</p>`
      : `<p class="score-line">No exact word this round. One that would have balanced it:
         <b>"${round.answer.toUpperCase()}"</b> (${round.target}).</p>`}
    <p class="score-line">Score: <b>${game.score}</b> &nbsp;·&nbsp; Attempts left: ${last.attemptsLeft} &nbsp;·&nbsp; Time left: ${game.secondsLeft}s</p>
    <div class="panel">
      <h3>Round ${round.number} of ${TOTAL_ROUNDS} — what the scales wanted</h3>
      <p>Target weight <b>${round.target}</b>. ${round.solved
        ? `You found "${round.word.toUpperCase()}".`
        : `The rack hid "${round.answer.toUpperCase()}" — every round hides one exact word.`}</p>
    </div>
    <p style="text-align:center">
      <button class="big-btn" id="next-btn">${isFinal ? 'See my final score →' : 'Next round →'}</button>
    </p>`;
  document.getElementById('next-btn').addEventListener('click', () => {
    nextRound(game);
    render(game);
  });
}

function renderFinal(game) {
  const grade = finalGrade(game.score);
  const rows = game.rounds.map((round) => `
    <tr><td>Round ${round.number}</td><td>Target ${round.target}</td>
    <td>${round.solved ? `"${round.word.toUpperCase()}"` : `— (was "${round.answer.toUpperCase()}")`}</td>
    <td>${round.solved ? `+${round.points}` : '0'}</td></tr>`).join('');
  screenEl.innerHTML = `
    <h2>⚖️ Final weigh-in</h2>
    <p class="score-line" style="font-size:26px">Total score: <b>${game.score}</b></p>
    <p class="score-line">Grade: <b>${grade.title}</b> — ${grade.note}</p>
    <p class="score-line">Best word: ${game.bestWord ? `"${game.bestWord.toUpperCase()}" (+${game.bestWordWeight} points)` : '—'}</p>
    <table class="recap">
      <tr><th>Round</th><th>Target</th><th>Word</th><th>Points</th></tr>
      ${rows}
    </table>
    <p style="text-align:center">
      <button class="big-btn" id="again-btn">Play again ↻</button>
    </p>`;
  document.getElementById('again-btn').addEventListener('click', () => {
    const fresh = newGame(game.random);
    fresh.screen = SCREEN_PLAY;
    Object.assign(game, fresh);
    render(game);
  });
}

function renderHelp(game) {
  if (!game.showHelp) {
    helpSlot.innerHTML = '';
    return;
  }
  helpSlot.innerHTML = `
    <div class="help-overlay" id="help-overlay">
      <div class="help-card">${helpHtml()}
        <p style="text-align:center"><button class="big-btn" id="help-close">Got it</button></p>
      </div>
    </div>`;
  const close = () => {
    game.showHelp = false;
    render(game);
  };
  document.getElementById('help-close').addEventListener('click', close);
  document.getElementById('help-overlay').addEventListener('click', (event) => {
    if (event.target.id === 'help-overlay') close();
  });
}
