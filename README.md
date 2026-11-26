# Cellular Automata

An interactive Conway's Game of Life application built with TypeScript and Vite.

## Features

- 256 × 256 simulation board
- Pause, play, and single-step controls
- Adjustable simulation speed and zoom
- Draw and erase tools with configurable eraser sizes
- Random, glider, pulsar, blinker, block, and seeded patterns
- RGB display mode
- Light and dark themes
- Workspace and fullscreen views
- Keyboard-accessible board controls
- Optional, consent-based Vercel Web Analytics on `cbautomata.vercel.app`

## Getting started

### Requirements

- [Node.js](https://nodejs.org/) 18 or newer
- npm

### Installation

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, typically `http://localhost:5173`.

Vercel Web Analytics is loaded only after consent on the production hostname.
Enable Web Analytics for the Vercel project to receive analytics data.

## Controls

- **Play / Pause**: Start or stop the simulation.
- **Step**: Advance exactly one generation.
- **Speed**: Change the number of generations per second.
- **Zoom**: Change the visible portion of the board.
- **RGB Mode**: Display living cells using a generated color spectrum.
- **Draw / Erase**: Switch between adding and removing live cells.
- **Clear board**: Remove every live cell.
- **Pattern library**: Load a preset or generate a reproducible field from a seed.
- **Arrow keys**: Move the keyboard cursor while the board is focused.
- **Enter**: Apply the active draw or erase brush at the keyboard cursor.

## Game of Life rules

The board updates synchronously using Conway's rules:

1. A dead cell with exactly three live neighbours becomes alive.
2. A live cell with two or three live neighbours survives.
3. Every other live or dead cell becomes or remains dead.

## Scripts

```bash
npm run dev    # Start the Vite development server
npm run build  # Type-check and create a production build
npm test       # Run the Node test suite
```

## Project structure

- `index.html` - Page markup
- `src/main.ts` - Application behavior and canvas rendering
- `src/life.ts` - Game of Life simulation engine
- `src/patterns.ts` - Preset patterns and seeded field generation
- `src/style.css` - Layout, themes, and component styles
- `tests/` - Simulation and pattern tests

## Contributing

Contributions are welcome. Please open an issue to discuss significant changes, then submit a focused pull request with relevant tests.

## License

This project is released under the [Unlicense](LICENSE), placing it in the public domain.

