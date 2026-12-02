// The game state for Weigh Your Words: rounds, attempts, scoring, timer.
//
// A game is 5 rounds. Each round gives a rack of 7 letter tiles and a target
// weight. The player spells a word from the rack; weighing it banks points
// only when the word is real AND its weight equals the target exactly.
// Consecutive exact hits build a combo multiplier.

import { buildRound, letterWeight } from './letters.js';
import { WORD_SET } from './words.js';

export const TOTAL_ROUNDS = 5;
export const ROUND_SECONDS = 45;
export const ATTEMPTS_PER_ROUND = 3;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND_END = 'round-end';
export const SCREEN_FINAL = 'final';

/** A fresh game. `random` drives rack building; pass a seeded one for shots. */
export function newGame(random) {
  const game = {
    random,
    screen: SCREEN_TITLE,
    round: 0,
    score: 0,
    combo: 0,
    bestWord: null,
    bestWordWeight: 0,
    rounds: [],
    current: null,
    typed: [],
    message: '',
    messageKind: '',
    secondsLeft: ROUND_SECONDS,
    showHelp: false,
  };
  startRound(game, 1);
  return game;
}

/** Deal round `number` (1-based) and reset its attempts, timer and typing. */
export function startRound(game, number) {
  const built = buildRound(game.random);
  game.round = number;
  game.current = {
    ...built,
    attemptsLeft: ATTEMPTS_PER_ROUND,
    solved: false,
    solvedWord: null,
    points: 0,
  };
  game.typed = [];
  game.message = 'Spell a real word that weighs exactly the target.';
  game.messageKind = 'hint';
  game.secondsLeft = ROUND_SECONDS;
  game.screen = SCREEN_PLAY;
}

/** Letters of the rack not yet used in the typed word. */
export function freeTiles(game) {
  return game.current.rack.filter((tile) => !tile.used);
}

/** The word the player has typed so far, as a string. */
export function typedWord(game) {
  return game.typed.map((tile) => tile.letter).join('');
}

/** The weight of the word typed so far. */
export function typedWeight(game) {
  return game.typed.reduce((sum, tile) => sum + tile.weight, 0);
}

/** Add a rack tile to the typed word. Returns false when the tile is used. */
export function typeTile(game, tileId) {
  const tile = game.current.rack.find((candidate) => candidate.id === tileId);
  if (!tile || tile.used || game.screen !== SCREEN_PLAY) return false;
  tile.used = true;
  game.typed.push(tile);
  game.message = '';
  game.messageKind = '';
  return true;
}

/** Take the last typed letter back onto the rack. */
export function backspace(game) {
  const tile = game.typed.pop();
  if (!tile) return false;
  tile.used = false;
  game.message = '';
  game.messageKind = '';
  return true;
}

/** Clear the whole typed word back onto the rack. */
export function clearTyped(game) {
  while (backspace(game)) { /* each pop returns one tile */ }
}

/**
 * Weigh the typed word. A banked word must be real, use rack letters only
 * (guaranteed by typing), and weigh exactly the target. A miss costs one
 * attempt and returns the word to the rack; three misses end the round.
 */
export function weighWord(game) {
  if (game.screen !== SCREEN_PLAY) return null;
  const word = typedWord(game);
  if (word.length < 3) {
    game.message = 'Too short — weigh a word of at least 3 letters.';
    game.messageKind = 'error';
    return { ok: false, reason: 'short' };
  }
  if (!WORD_SET.has(word.toLowerCase())) {
    game.message = `"${word}" is not in the dictionary — try another word.`;
    game.messageKind = 'error';
    return spendAttempt(game, 'not-a-word');
  }
  const weight = typedWeight(game);
  if (weight !== game.current.target) {
    const diff = weight - game.current.target;
    game.message = diff > 0
      ? `"${word}" weighs ${weight} — ${diff} too heavy. Lighten it!`
      : `"${word}" weighs ${weight} — ${-diff} too light. Add weight!`;
    game.messageKind = 'error';
    return spendAttempt(game, 'wrong-weight');
  }
  return bankWord(game, word, weight);
}

/** A failed weigh: lose an attempt, return the word, maybe end the round. */
function spendAttempt(game, reason) {
  game.current.attemptsLeft -= 1;
  clearTyped(game);
  if (game.current.attemptsLeft <= 0) {
    game.combo = 0;
    endRound(game, false);
    return { ok: false, reason, roundOver: true };
  }
  return { ok: false, reason };
}

/** A word that weighed exactly right: bank its points and end the round. */
function bankWord(game, word, weight) {
  game.combo += 1;
  const lengthBonus = 5 * word.length;
  const timeBonus = Math.max(0, Math.floor(game.secondsLeft));
  const points = (weight + lengthBonus + timeBonus) * game.combo;
  game.current.solved = true;
  game.current.solvedWord = word;
  game.current.points = points;
  game.score += points;
  if (!game.bestWord || points > game.bestWordWeight) {
    game.bestWord = word;
    game.bestWordWeight = points;
  }
  game.message = `⚖️ Balanced! "${word}" weighs exactly ${weight}. +${points} points!`;
  game.messageKind = 'success';
  endRound(game, true);
  return { ok: true, word, weight, points };
}

/** Close the round: record it and show the round-end screen. */
function endRound(game, solved) {
  game.rounds.push({
    number: game.round,
    target: game.current.target,
    answer: game.current.answer,
    solved,
    word: game.current.solvedWord,
    points: game.current.points,
  });
  game.screen = SCREEN_ROUND_END;
}

/** Move on: next round, or the final screen after round 5. */
export function nextRound(game) {
  if (game.round >= TOTAL_ROUNDS) {
    game.screen = SCREEN_FINAL;
    return;
  }
  startRound(game, game.round + 1);
}

/** One timer tick (called once a second while playing). */
export function tick(game) {
  if (game.screen !== SCREEN_PLAY) return;
  game.secondsLeft -= 1;
  if (game.secondsLeft <= 0) {
    game.secondsLeft = 0;
    game.combo = 0;
    game.message = `Time! The round's word was "${game.current.answer.toUpperCase()}" (${game.current.target}).`;
    game.messageKind = 'error';
    endRound(game, false);
  }
}

/** The player's grade at the end of a game, by total score. */
export function finalGrade(score) {
  if (score >= 700) return { title: 'Master Weigher', note: 'The scales bow to you.' };
  if (score >= 500) return { title: 'True Balancer', note: 'Nearly every word landed exact.' };
  if (score >= 300) return { title: 'Steady Scales', note: 'A solid hand on the beam.' };
  if (score >= 150) return { title: 'Apprentice Weigher', note: 'The words are starting to balance.' };
  return { title: 'Featherweight', note: 'Keep weighing — the scales can be tamed.' };
}

/** Weight of a letter, for the tile display. */
export { letterWeight };
