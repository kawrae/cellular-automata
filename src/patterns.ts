import type { Life } from "./life.ts";

export const patterns = {
  "Random field": [".x.x.", "xx..x", ".xx..", "x..xx", "..x.."],
  Glider: [".x.", "..x", "xxx"],
  Pulsar: [
    "..xxx...xxx..",
    ".............",
    "x....x.x....x",
    "x....x.x....x",
    "x....x.x....x",
    "..xxx...xxx..",
    ".............",
    "..xxx...xxx..",
    "x....x.x....x",
    "x....x.x....x",
    "x....x.x....x",
    ".............",
    "..xxx...xxx..",
  ],
  Blinker: ["xxx"],
  Block: ["xx", "xx"],
  "Seeded field": ["x.x.x", ".xx..", "x..xx", ".x.x.", "xx..x"],
};

export type Pattern = keyof typeof patterns;

export const descriptions: Record<Pattern, string> = {
  "Random field": "A fresh scatter of cells. Reset to replay the same field.",
  Glider: "The glider moves one cell diagonally every four generations.",
  Pulsar: "A symmetric oscillator with a three-generation cycle.",
  Blinker: "Three live cells rotate between two orientations.",
  Block: "Four cells form a still life. Try drawing a fifth.",
  "Seeded field":
    "Enter a seed to generate a board. Reuse it to replay the same field.",
};

export class StartingField {
  pattern: Pattern = "Random field";
  customSeed = 2026;
  private seed: number;
  private readonly nextSeed: () => number;

  constructor(nextSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]) {
    this.nextSeed = nextSeed;
    this.seed = nextSeed();
  }

  select(pattern: Pattern) {
    this.pattern = pattern;
    if (pattern === "Random field") this.seed = this.nextSeed();
  }

  reset(board: Life) {
    board.clear();
    if (this.pattern === "Random field" || this.pattern === "Seeded field") {
      let seed = this.pattern === "Random field" ? this.seed : this.customSeed;
      for (let y = 0; y < board.height; y++) {
        for (let x = 0; x < board.width; x++) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          if (seed < 0x50000000) board.set(x, y);
        }
      }
      return;
    }

    const rows = patterns[this.pattern];
    const left = Math.ceil((board.width - rows[0].length) / 2);
    const top = Math.ceil((board.height - rows.length) / 2);
    rows.forEach((row, y) => {
      Array.from(row).forEach((cell, x) => {
        if (cell === "x") board.set(left + x, top + y);
      });
    });
  }
}

