# FlowFrame (Spatial Prompting Studio)

FlowFrame is a focused web app for spatial prompting on still images for AI image-to-video planning.

## Tech Stack

- React + TypeScript
- Vite
- Tailwind CSS
- Konva (`react-konva`)
- Local autosave via browser storage

## Features

- Upload image (`PNG`, `JPG`, `WEBP`)
- Tools: `Select`, `Text`, `Arrow`, `Box`, `Pin`, `Draw`
- Smooth zoom/pan:
  - wheel zoom
  - `Space` + drag pan
  - middle mouse drag pan
  - fit / reset / zoom controls
- Edit annotations:
  - select, move, resize (box), arrow endpoint editing
  - inline text editing
- Keyboard shortcuts:
  - delete/backspace, escape
  - undo/redo (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Y`, `Ctrl/Cmd+Shift+Z`)
  - copy/paste (`Ctrl/Cmd+C`, `Ctrl/Cmd+V`)
  - nudge with arrow keys (`Shift` = 10px)
  - tool hotkeys (`V`, `T`, `A`, `B`, `P`, `D`)
- Layer ordering controls
- Export:
  - flattened annotated PNG
  - clean original image
- Save/restore:
  - autosave and restore latest project
  - new project + clear annotations

## Local Development

```bash
npm install
npm run dev
```

Validation:

```bash
npm run lint
npm run build
```

## Deploy to weirdai.art/tools/flowframe

`vite.config.ts` is already configured with:

```ts
base: '/tools/flowframe/'
```

Deploy the built `dist/` folder so the app is served at:

- `https://weirdai.art/tools/flowframe/`

Your host/CDN should rewrite unknown paths under that base to `index.html` (SPA fallback).

## Key Files

- App orchestration: [`src/App.tsx`](src/App.tsx)
- Canvas interactions: [`src/components/WorkspaceCanvas.tsx`](src/components/WorkspaceCanvas.tsx)
- Toolbar: [`src/components/TopToolbar.tsx`](src/components/TopToolbar.tsx)
- Properties panel: [`src/components/PropertiesPanel.tsx`](src/components/PropertiesPanel.tsx)
- Undo/redo history: [`src/hooks/useAnnotationHistory.ts`](src/hooks/useAnnotationHistory.ts)
- Export logic: [`src/utils/export.ts`](src/utils/export.ts)
- Autosave logic: [`src/utils/storage.ts`](src/utils/storage.ts)
