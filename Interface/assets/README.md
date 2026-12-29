# Luma Isle asset inventory

The art direction is an original coastal fantasy setting inspired by early 2000s console role-playing games. Ivory stone, saturated blue-green roofs and brass trim tie the shrine to the cottage. Pink blossom clusters frame the path. Warm windows and cyan crystal light distinguish interactive landmarks at night.

The five raster textures were generated for this project with OpenAI image generation, then encoded as WebP. The geometry, shaders, cloth simulation, hair strands and interface symbols are authored in code. No assets were extracted from commercial games. These designs belong to the prototype and do not establish the inhabitant’s identity or preferences.

| Source | Runtime use | Editing notes |
| --- | --- | --- |
| [sky.webp](sky.webp) | Painted cloudscape, distant floating islands, sea, window view | Keep the horizon near the vertical midpoint. The dome uses mirrored horizontal wrapping. Water samples this same sky. |
| [surfaces.webp](surfaces.webp) | Four opaque material tiles | Top row is meadow and limestone. Bottom row is glazed shingles and timber. Keep equal quadrants. |
| [grove.webp](grove.webp) | Four transparent plant cutouts | Top row is blossom and leaf canopies. Bottom row is hibiscus and meadow flowers. Preserve alpha. |
| [portrait.webp](portrait.webp) | Painted facial features | Projected onto a profiled skull with separate geometry for the jaw, nose and eye sockets. Keep the face centered. |
| [regalia.webp](regalia.webp) | Garment materials | Ivory and indigo in the upper quadrants, embossed brass and wave-patterned silk below. |
| [island.js](island.js) | Terrain, trees, flowers, buildings, furniture, shrine, ocean, waterfall and atmospheric effects | Deterministic mesh generation. Keep landmark transforms aligned with movement bounds and stops. |
| [traveler.js](traveler.js) | Articulated traveler and visitor, sculpted head, layered hair, asymmetric costume and contact shadow | Each actor has a root, torso, head, hips, knees, shoulders, elbows and cloth pivots. The temporary model supports three hair silhouettes, four color settings and an optional mantle. See the [rendered close-up](../docs/traveler.webp). |
| [render.js](../render.js) | Shared geometry, materials, atlas sampling, sky shader and lighting | The atlas loader insets each tile by five source pixels and samples it onto a 512 × 512 canvas. |
| [index.html](../index.html) | Inline vector icons, layout and controls | Uses system fonts and SVG paths. No external icon service. |

There is no separate FBX, GLB or motion-capture file. The source for the 3D models is the JavaScript above. The mesh builders run once at startup and keep animated pieces separate from packed static geometry.

## Replacing artwork

1. Keep the filenames and layout, or update the loader and bundler together. Avoid adding private pictures to a public repository.
2. Rebuild with `npm run build`. Compare the first view, a close follow view and the cottage in both lighting states.
3. Inspect cutout edges at a low angle and check for texture seams, missing files, depth overlap and a visible ocean boundary. Check the [portrait reference](../docs/portrait.webp).
4. Commit the source asset and update this inventory. Keep generated builds outside version control.

Three.js 0.160.1 is the sole runtime dependency. Its MIT license is included in the generated file and available in the installed package. The screenshots under [docs](../docs/) show the rendered game with a controlled clock.
