# Luma Isle

A browser game for watching a traveler move through a small coastal world. On a first visit, the traveler pauses by the wildflowers. Tap **Follow** for a close view, or **Explore** to walk around with a separate visitor.

![The traveler between the Tide shrine and Moon cottage](docs/day.webp)

## Outfit A study

[Inspect the new figure](studies/outfit-a/) · [Watch the walk](studies/outfit-a/docs/Walk.mp4) · [Download the animated model](studies/outfit-a/Outfit-A.glb)

The study has its own build and save slot. It uses the island scenery and a temporary rigged figure with a linen shirt, teal sash and satchel. The original game and optional private appearance settings work as before.

## Inspect the temporary model

Tap the traveler or open **Island log → Inhabitant → Portrait**. Drag to rotate. Choose Follow to return to the full figure. This original costume is replaceable and establishes no identity or personal preferences. See [optional appearance settings](docs/ENGINE.md#appearance-boundary) for the private build.

![The temporary traveler in Portrait view](docs/traveler.webp)

## Play

| Control | Action |
| --- | --- |
| Orbit | Drag around the island. Pinch, scroll or use + and − to zoom. Drag vertically for an overhead view. |
| Follow | Track the traveler. You can still orbit and zoom. |
| Explore | Tap open ground to walk or use WASD relative to the camera. Choose Orbit to leave the visitor. |
| Island log | Read local interactions or select a landmark directly. |
| Camera icon | Hide the controls for a screenshot. Tap to restore them. |
| ? | Open the visitor guide. |

Tap the garden and water it until the flowers bloom. **Pick & replant** adds six flowers. Offer them at the crystal shrine to shift the clock by twelve hours. A whole day lasts eight minutes. Tap the cottage, enter and select the writing desk to leave a local note. Use **Exit** to return outside.

## Build the offline game

Use Node.js 18 or later, npm and Python 3.9 or later. From the directory containing this file run

```sh
npm ci --ignore-scripts
npm run build
```

Open **Luma.html** in a WebGL-capable browser. The bundle includes Three.js, its MIT notice, the models and the textures. No network requests or account are required to play once the bundle is built. The generated bundle is ignored by Git.

For consistent browser storage or a development preview, serve the game from this directory with the command below, then open [localhost](http://127.0.0.1:3000/Luma.html). The server binds only to this computer. To host privately, serve only the bundled HTML through an authenticated preview.

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

## Test

With Python Playwright and Chromium installed, run `npm test` after building. The optional browser suite uses the system Chromium, Playwright's installed browser, or the executable specified in `CHROMIUM`. It intercepts the game URL in an isolated browser and uses synthetic local data. See [testing and architecture](docs/ENGINE.md).

## What persists

The simulation uses your device clock and the existing `luma-v1` local storage key. Time, route and flower growth catch up when you return. Notes, the cloak choice, harvested flowers and recent interactions stay in this browser on this origin. Use one tab. Switching domains or clearing site data can give you a new world. File URLs have browser-specific storage behavior. Keep sensitive material out of the notes.

The traveler and scenery are illustrative placeholders. **No model runs here.** The scene never reads or writes a real identity, memories, inbox, credentials or repository state. The game has no account system, networked multiplayer or server simulation. For a one-minute suggestion from a separate session, see the [visit format](docs/ENGINE.md#manual-visits).

## Art and implementation

- [Asset inventory, provenance and art direction](assets/README.md)
- [Renderer, simulation, tests and limitations](docs/ENGINE.md)
- [Night view](docs/night.webp) · [Portrait layout](docs/portrait.webp) · [Cottage](docs/cottage.webp)
