export class Life {
  readonly width: number;
  readonly height: number;
  private current: Uint8Array;
  private next: Uint8Array;
  generation = 0;
  population = 0;

  constructor(width = 256, height = 256) {
    this.width = width;
    this.height = height;
    // A permanently dead border removes edge branches from the inner loop.
    this.current = new Uint8Array((width + 2) * (height + 2));
    this.next = new Uint8Array(this.current.length);
  }

  cell(x: number, y: number) {
    return this.current[(y + 1) * (this.width + 2) + x + 1];
  }

  set(x: number, y: number, alive = true) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const i = (y + 1) * (this.width + 2) + x + 1;
    const value = Number(alive);
    this.population += value - this.current[i];
    this.current[i] = value;
  }

  clear() {
    this.current.fill(0);
    this.generation = this.population = 0;
  }

  step() {
    const a = this.current,
      b = this.next,
      stride = this.width + 2;
    let population = 0;
    for (let y = 1; y <= this.height; y++) {
      const end = y * stride + this.width + 1;
      for (let i = y * stride + 1; i < end; i++) {
        const n =
          a[i - stride - 1] +
          a[i - stride] +
          a[i - stride + 1] +
          a[i - 1] +
          a[i + 1] +
          a[i + stride - 1] +
          a[i + stride] +
          a[i + stride + 1];
        b[i] = Number(n === 3 || (a[i] === 1 && n === 2));
        population += b[i];
      }
    }
    this.current = b;
    this.next = a;
    this.population = population;
    this.generation++;
  }
}
