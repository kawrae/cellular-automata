import assert from "node:assert/strict";
import test from "node:test";
import { Life } from "../src/life.ts";
import { StartingField } from "../src/patterns.ts";

function snapshot(board) {
  return Array.from({ length: board.height }, (_, y) =>
    Array.from({ length: board.width }, (_, x) => board.cell(x, y)),
  );
}

test("seeded fields replay the chosen seed across pattern changes", () => {
  const field = new StartingField(() => 17);
  const board = new Life(32, 32);
  field.select("Seeded field");
  field.customSeed = 0;
  field.reset(board);
  const initial = snapshot(board);
  field.customSeed = 4294967295;
  field.reset(board);
  assert.notDeepEqual(snapshot(board), initial);
  field.customSeed = 0;
  field.select("Random field");
  field.reset(board);
  field.select("Seeded field");
  field.reset(board);
  assert.deepEqual(snapshot(board), initial);
});

test("reset restores every starting cell after edits and playback", () => {
  const field = new StartingField(() => 42);
  const board = new Life(32, 32);
  field.reset(board);
  const initial = snapshot(board);
  const population = board.population;
  board.step();
  board.set(0, 0);
  field.reset(board);
  assert.deepEqual(snapshot(board), initial);
  assert.equal(board.generation, 0);
  assert.equal(board.population, population);
});

test("a new random field takes a fresh seed and can replay it", () => {
  let seed = 17;
  const field = new StartingField(() => seed++);
  const board = new Life(32, 32);
  field.reset(board);
  const first = snapshot(board);
  field.select("Random field");
  field.reset(board);
  const second = snapshot(board);
  assert.notDeepEqual(second, first);
  board.step();
  field.reset(board);
  assert.deepEqual(snapshot(board), second);
});
