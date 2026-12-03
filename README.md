# JSON to TypeScript Interface

Paste JSON and instantly generate clean, nested TypeScript interfaces (or type aliases) with optional renaming, readonly modifiers, and copy-to-clipboard export.

**Live:** [json-to-typescript-interface.itsjust.tools](https://json-to-typescript-interface.itsjust.tools)

## Features

- 100% client-side JSON → TypeScript generation with instant live output
- Nested objects become their own exported interfaces, deduplicated by identity
- Array element inference, mixed-element unions, empty-array `unknown` fallback
- Rename the root type, switch between `interface` and `type` alias output
- Optional `readonly` modifiers and `| null` unions on every property
- Sample presets, clear/reset, undo/redo, and copy-to-clipboard export
- Import/export and shareable URL state
- Real working keyboard shortcuts (no fake hotkeys) and 44x44px touch targets
- Dark mode, status bar, and image/PDF export of the result

## Keyboard shortcuts

| Key | Action                        |
| --- | ----------------------------- |
| `I` | Toggle interface / type alias |
| `R` | Toggle readonly properties    |
| `C` | Copy generated TypeScript     |

Shortcuts are ignored while you are typing in a text field.

## Development

```bash
npm install
npm run build -w @itsjust/core
npm run dev
npm test
```

## Deployment

```bash
docker build -t itsjust-json-to-typescript-interface .
```

## License

MIT © ItsJust
