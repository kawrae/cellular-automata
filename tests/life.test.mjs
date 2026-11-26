import test from "node:test";
import assert from "node:assert/strict";
import { Life } from "../src/life.ts";

function check(initial, steps, expected) {
  const life = new Life(8, 8);
  for (const [x, y] of initial) life.set(x, y);
  for (let i = 0; i < steps; i++) life.step();
  assert.equal(life.generation, steps);
  assert.equal(life.population, expected.length);
  for (const [x, y] of expected) assert.equal(life.cell(x, y), 1);
}
test("block stays still", () => {
  const block = [
    [2, 2],
    [2, 3],
    [3, 2],
    [3, 3],
  ];
  check(block, 1, block);
});
test("blinker rotates and returns", () => {
  const line = [
    [2, 3],
    [3, 3],
    [4, 3],
  ];
  check(line, 1, [
    [3, 2],
    [3, 3],
    [3, 4],
  ]);
  check(line, 2, line);
});
test("glider travels one diagonal cell", () => {
  const glider = [
    [2, 1],
    [3, 2],
    [1, 3],
    [2, 3],
    [3, 3],
  ];
  check(
    glider,
    4,
    glider.map(([x, y]) => [x + 1, y + 1]),
  );
});
test("cells beyond the edge stay dead", () => {
  check(
    [
      [0, 1],
      [0, 2],
      [0, 3],
    ],
    1,
    [
      [0, 2],
      [1, 2],
    ],
  );
});
