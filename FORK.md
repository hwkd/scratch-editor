# About this fork

This is a thin fork of [scratchfoundation/scratch-editor](https://github.com/scratchfoundation/scratch-editor).
It adds a floating, draggable YouTube player to the editor, replaces the Scratch logo, and lets a page that hosts
the editor put its own controls in the menu bar.
Everything else is upstream code.

The lessons website built around it, and the tutorial maker that records its video lessons, live in
[hwkd/lms](https://github.com/hwkd/lms), which pins a commit of this fork's `main` as its `editor/` submodule.

## What the fork changes

New code lives in its own folder:

| Path | What it is |
| --- | --- |
| `packages/scratch-gui/src/custom/youtube-panel/` | The floating panel, its menu button, the player wrapper, the YouTube API loader and link parsing |
| `packages/scratch-gui/src/custom/brand/` | Product name and logo (placeholders for now: `brand.js`, `logo.svg`) |
| `packages/scratch-gui/src/custom/host-ui/` | Lets a page that hosts the editor (the lessons website) put its own controls in menu bar slots and hide Tutorials, Video, Debug, File > New and File > Load |
| `packages/scratch-gui/test/unit/custom/` | Unit tests for the above |

Upstream files have only small edits. Each one is marked `fork:`, so this lists them all:

```bash
git grep -n "fork:" -- packages
```

| File | Edit |
| --- | --- |
| `packages/scratch-gui/src/components/gui/gui.jsx` | Imports the panel and renders `<YouTubePanel />` after the tutorial `<Cards />` |
| `packages/scratch-gui/src/components/menu-bar/menu-bar.jsx` | Takes the logo and name from `custom/brand`; adds the Video button after Tutorials; renders the three host slots (`menu-start`, `menu-center`, `menu-end`) and hides the Tutorials, Video and Debug group when the host asks |
| `packages/scratch-gui/src/components/menu-bar/file-menu.jsx` | Leaves out New and Load from your computer when the host asks |
| `packages/scratch-gui/src/index-standalone.tsx` | Exports `hostUi` so the hosting page can reach it |
| `packages/scratch-gui/webpack.config.js` | The standalone build finds its chunks and assets next to its own script, so a site can serve it from a folder |

Keep it that way: put new behaviour under `src/custom/` and touch upstream files with one-line hooks marked `fork:`.

## How the panel works

- **Video** in the menu bar opens and closes it. The panel can be dragged by its title bar, shrunk to the title bar or closed, and Escape closes it while focus is inside.
- A user pastes any common YouTube link (watch, youtu.be, embed, shorts, live) or an 11-character video ID.
- The player is the YouTube IFrame API on `youtube-nocookie.com`. It pauses when the panel is shrunk and is destroyed (playback stops) when the panel closes.
- The panel keeps its own small store (`panel-store.js`) rather than a redux reducer, so no upstream reducer files change.
- The panel is one layer below tutorial cards, so a tutorial opened on top stays readable.

## Branches and remotes

- `main`: our branch, the default. It is upstream's release tag `v15.4.0` plus our changes. hwkd/lms builds the
  editor from it.
- `develop`: upstream's branch as GitHub's fork copied it. We do not build from it.
- Add upstream as a remote to take its releases:

```bash
git remote add upstream https://github.com/scratchfoundation/scratch-editor.git
```

Follow upstream **release tags**, not `develop`. It gets 100+ commits a month, mostly automated dependency updates; releases come about monthly.

## Taking a new upstream release

```bash
git fetch upstream --tags
```

```bash
git merge v15.5.0
```

Conflicts can only happen at the `fork:` lines. Re-apply each one by hand. Then reinstall, rebuild and test (next section).

## Local setup

Use Node 24 (`.nvmrc`). The editor's sibling packages must be built before the GUI can run or be tested:

```bash
npm ci
```

```bash
for p in task-herder scratch-storage scratch-svg-renderer scratch-paint scratch-render scratch-vm; do NODE_ENV=production npm run build -w packages/$p; done
```

Run the editor at http://localhost:8601:

```bash
npm start
```

Unit tests and lint for the GUI:

```bash
npm run test:unit -w packages/scratch-gui
```

```bash
npm run test:lint -w packages/scratch-gui
```

A full production build is `npm run build` at the root. The editor's static site ends up in `packages/scratch-gui/build/`.

## Before going live

1. **Branding.** The Scratch name, logo, Scratch Cat, Gobo, Pico, Nano, Tera and Giga are Scratch Foundation trademarks (`TRADEMARK`). Still to replace:
   - the placeholder logo and name in `src/custom/brand/`
   - the page titles in `packages/scratch-gui/webpack.config.js` ("Scratch 3.0 GUI")
   - the favicon (`packages/scratch-gui/static/favicon.ico`)
   - the Scratch Cat in the default project and the trademarked characters in the sprite and costume libraries
   - "Scratch" in interface text
2. **Licence.** Most packages are AGPL-3.0-only (`scratch-blocks` is Apache-2.0). Anyone using the hosted editor must be able to get this fork's full source, for example from a public repository linked inside the app.
3. **Privacy.** The YouTube embed sends data to Google when a video plays, even on `youtube-nocookie.com`. If children use the app, review this against the privacy policy and local law.
4. **YouTube terms.** YouTube's API terms ask for a player of at least 200 × 200 px with nothing covering it. The player is about 390 × 219 px; keep it at least 200 px tall if the panel is restyled.
