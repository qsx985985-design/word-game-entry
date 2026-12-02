// Letter weights and round building for Weigh Your Words.
//
// The twist: every letter has a weight, like Scrabble points, and every round
// asks for a real word whose letters add up to exactly the target weight.
// A rack is always built around a real answer word, so every round is solvable.

import { wordsOfLength } from './words.js';

/** Scrabble-style weight of each letter, A to Z. */
export const LETTER_WEIGHTS = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

/** Weight of one letter, case-insensitive. */
export function letterWeight(letter) {
  return LETTER_WEIGHTS[letter.toUpperCase()] ?? 0;
}

/** Weight of a whole word: the sum of its letters' weights. */
export function wordWeight(word) {
  let total = 0;
  for (const letter of word.toUpperCase()) total += letterWeight(letter);
  return total;
}

/** A tiny deterministic PRNG (mulberry32) so screenshot scenes are repeatable. */
export function makeRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates shuffle of a copy, driven by `random`. */
export function shuffle(items, random) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

const RACK_SIZE = 7;
const FILLER_LETTERS = 'AEIOURSTLN';

/**
 * Build one round: pick an answer word of 4 to 7 letters, fill its letters up
 * to a 7-letter rack with common filler letters, shuffle the rack, and set the
 * target weight to the answer word's weight. The answer is always playable,
 * so the round is always winnable.
 */
export function buildRound(random) {
  const length = 4 + Math.floor(random() * 4); // 4..7
  const candidates = wordsOfLength(length);
  const answer = candidates[Math.floor(random() * candidates.length)];
  const letters = answer.toUpperCase().split('');
  while (letters.length < RACK_SIZE) {
    letters.push(FILLER_LETTERS[Math.floor(random() * FILLER_LETTERS.length)]);
  }
  const rack = shuffle(letters, random).map((letter, index) => ({
    id: index,
    letter,
    weight: letterWeight(letter),
    used: false,
  }));
  return { rack, target: wordWeight(answer), answer };
}
