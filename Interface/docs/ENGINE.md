# Luma Isle implementation notes

## Files and lifecycle

[Build script](../build.py) embeds Three.js, five local WebP textures and four scripts in a single HTML document. The unbundled [entry point](../index.html) also works via a local HTTP server after npm install. Load order matters because the scripts share browser globals.

1. [Renderer](../render.js) creates the WebGL canvas, perspective camera, lighting, textures and geometry helpers.
2. [Scenery](../assets/island.js) constructs the outdoor world and the cottage cutaway. The terrain and footsteps share a height function.
3. [Actors](../assets/traveler.js) builds separate movable figures. Walking phase depends on distance traveled. The idle pose, sash, mantle and head use periodic motion.
4. [Simulation](../island.js) restores browser state, computes the route, maps camera-relative input and renders each frame. There is no background process.

The eight-minute clock changes light, sky, fog and water color. An offering toggles a half-day offset. Growth reaches maturity after 120 seconds and watering advances it by 20 seconds. A repeating route uses 16-second stops with a seven-second transit. Camera position, the visitor’s location and open panels are transient.

## Manual visits

From **Island log → Inhabitant → Import decision**, paste a single JSON object like this

```json
{"visit":"shrine"}
```

Allowed destinations are `shore`, `garden`, `shrine`, `home` and `meadow`. The traveler walks from the current position to that destination and resumes the local routine after 60 seconds. The interface labels this as imported. It does not authenticate the author. No commands, model calls, repository writes or remote links are executed from imported text.

## Storage boundary

The browser stores one JSON record in `localStorage` under `luma-v1`. It contains start and planting times in Unix seconds, harvest count, optional dusk and red-cloak switches, up to 20 log entries, up to 10 desk notes and an optional imported visit with its start point and time. Notes are local plaintext. The game uses text content for messages. There is no automatic export, synchronization or cross-tab conflict resolution.

## Visual tradeoffs

- Foliage uses crossed alpha-tested planes. Thin angles and close inspection can reveal the planes.
- Water uses animated displacement, a procedural foam edge and a sky sample. It does not reflect nearby geometry.
- The model uses a joint hierarchy and procedural animation. Hands, hair and facial expressions remain stylized. No inverse kinematics or physics engine is installed.
- Static meshes are combined by material. Pixel density is capped, and the sun shadow map refreshes periodically. The camera hides certain obstructing buildings and trees. Some scenery can still clip, particularly at extreme zoom.
- The world is a single island with a separate cottage cutaway. Distant scenery is decorative. Tap-to-walk uses simple collision bounds. Tap an intermediate point to steer around obstacles.

## Verification

[check.py](../check.py) exercises the bundled document with Playwright and Chromium. It uses a fixed clock, advances frames explicitly and loads an earlier-format save. Checks cover layout widths of 320, 390, 844 and 1200 CSS pixels, touchscreen input, movement, camera modes including Portrait, harvesting, light changes, cottage entry and exit, notes, input validation, reload and elapsed-time growth. This tests behavior and layout, not frame rate or actual iPhone Safari compatibility.

For manual QA, drag around a full turn in Orbit, pinch to zoom, open the guide, tap the crystal, visit the desk, reload the same URL, and compare [day](day.webp) and [night](night.webp). Make sure the visitor remains separate from the simulated traveler and that imported visits return to the normal route.

## Appearance boundary

The ordinary build embeds an empty override object. The renderer supplies a fallback costume, with a separate visitor palette. A browser cloak switch applies only when the private file leaves the coat color undecided. Neither mode writes anything to Git.

After the Phase 1 files are present, the inhabitant can edit `World/appearance.json` during a supervised private session. The owner can explicitly build the private variant with `python3 build.py --appearance` from Interface. It validates that one JSON file with the Phase 1 allowlist before embedding it. It accepts `hair`, `coat`, `skin` and `sash` as six-digit hex colors, `style` as swept, tied or cropped, and `mantle` as a boolean. Skin is a tint, and the fabric textures affect the final colors. Leave any key out to defer that choice. The avatar image pointer in canonical state is independent of the 3D model.

Keep the generated Luma-private.html local. It contains the selected values. Rebuild and reopen it after an approved change. There is no live synchronization. A new body mesh or a face texture replacement is an engineering change. The ordinary build deliberately ignores personal records.
