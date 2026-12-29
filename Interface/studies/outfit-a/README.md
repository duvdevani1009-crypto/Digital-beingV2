# Luma Isle • Outfit A

This standalone study tests an original island outfit with a woven accent on the sash. It uses a temporary figure. The project leaves the inhabitant's identity and preferences open. No live AI or repository connection is involved.

[Walk video](docs/Walk.mp4) · [Animated GLB](Outfit-A.glb) · [Close-up](docs/Portrait.webp) · [Gameplay distance](docs/Island-View.webp) · [Game guide](../../README.md)

![Outfit A on the island path in the browser study](docs/Figure.webp)

## Inspect the model

Build the study with the commands below and open the resulting **Luma.html** in a WebGL browser. Everything needed to play is embedded in that file. Drag to orbit. Pinch, scroll or use the zoom buttons. The camera icon hides the controls. Tap the view to restore them.

- **Figure** shows the silhouette in daylight.
- **Portrait** frames the face, collar, necklace and strap.
- **Walk** plays four seconds of travel down the stone path. Press it again to replay.
- **Island** switches to the timed island simulation. Use **Outfit A** to return to the study.

Island mode uses the isolated browser key `luma-look-a`. It does not access the regular game's save slot, notes, private wardrobe, memory or journal. The simulated routine is a demonstration.

## Build and verify

With Node.js 18+, npm and Python 3.9+ installed, run these commands from the repository root. The study shares the game’s pinned Three.js dependency and island scenery.

```sh
cd Interface
npm ci --ignore-scripts
cd studies/outfit-a
python3 build.py
```

Stay in the study directory for the optional tests. Install Python Playwright and put Chromium on your PATH or set `CHROMIUM` to its executable. The tests intercept requests locally.

```sh
python3 -m pip install playwright
python3 check.py
python3 export.py
```

Running the exporter replaces **Outfit-A.glb** with a fresh export and writes a local verification screenshot. It reloads the GLB, checks the skeleton, samples both clips and checks the bounds. The WebGL build generates the character from source, so it runs without the GLB.

## Asset notes

| File | Contents |
| --- | --- |
| [assets/traveler.js](assets/traveler.js) | Character mesh generation, rig, skin weights, hair, apparel, bag, fingers, gait and secondary motion |
| [assets/portrait.webp](assets/portrait.webp) | Generated painted face texture projected onto a shaped head |
| [Shared textures](../../assets/README.md) | Generated island sky, foliage and surface maps from the island project |
| [Shared scenery](../../assets/island.js) | Island geometry, landscape, buildings and weather |
| [render.js](render.js) | Three.js scene, material helpers, sky and lighting |
| island.js | Input, camera, study modes and timed route |
| index.html | Layout, icons and controls |
| build.py | Offline HTML bundler |
| check.py | Browser checks for skin weights, replay, controls, layouts, island features and isolated storage |
| export.py | Generates and reimports the portable glTF binary with the Three.js add-ons |

The screenshots and silent eight-second video were captured from the browser scene. The GLB may look darker under other lighting.

The actor faces positive Z with positive Y up. Its 15 bones drive seven skinned surfaces and rigid attachments. The bag and two sash ends have their own animation tracks. The binary includes a four-second **Idle** and a 1.2-second **Walk** loop sampled at 30 Hz. Both clips are in place. Translate the root in the host application to move it. The GLB embeds its textures and uses standard materials. The game's custom rim lighting, ground shadow, environment and browser controls are separate.

The model has a fixed facial expression, painted eyes and no facial rig. The sash and bag follow procedural motion. There is no cloth collision solver, finger rig or terrain foot locking. Some angles can show small overlaps. A production version would benefit from joint cleanup, eyelid and gaze controls, fabric collision tests, and a lighter mesh for distant views. Device frame rates have not been benchmarked.
