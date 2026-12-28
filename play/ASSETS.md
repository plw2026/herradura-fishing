# Third-party assets in play/

Every outside picture, model or sound used by the game is listed here with its source, author, license and what was changed.

| File | Source | Author | License | Changes |
|---|---|---|---|---|

No new third-party assets were added for the WAR graphics work (Duet, builds 52 to 57). Roads, ground, trenches, forest floor, ferns, wet banks, depth haze and colour grading are drawn in code, from textures that were already in play/.
Earlier textures in play/ (brick, concrete, plaster, gravel and others) came with the hand-off as CC0. Their sources should be added to the table above when known.

## Added in build 60 (Duet)

| File | Source | Author | License | Changes |
|---|---|---|---|---|
| wenv_park.webp | "park" HDRI in the npm package @pmndrs/assets 1.7.0 (https://www.npmjs.com/package/@pmndrs/assets), taken from Poly Haven (https://polyhaven.com/hdris) | Poly Haven artists, packaged by Poundbite (pmndrs) | CC0 1.0 | Decoded from EXR, averaged down to 256x128, stored as RGBE in a lossless webp (53 KB). Used only as sky light with ?warVisuals=1. |

## Added in build 62 (Duet): real trees on the High setting

| File | Source | Author | License | Changes |
|---|---|---|---|---|
| wtrees.bin, wtrees.json | Trees made with the ez-tree generator, npm package @dgreenheck/ez-tree 1.1.0 (https://github.com/dgreenheck/ez-tree), presets Oak Medium, Oak Large, Ash Medium, Aspen Medium, Pine Medium, Pine Large, Bush 1, Bush 2 | Daniel Greenheck | MIT | Generated offline with fewer pieces and fuller crowns, stored as small 16-bit meshes (1.6 MB) |
| wbark_oak_c/n.webp, wbark_birch_c/n.webp, wbark_pine_c/n.webp | Bark colour and normal maps shipped in the same package | Daniel Greenheck (package) | MIT | Resized from 1024 to 512, webp |
| wleaf_oak/ash/aspen/pine.webp | Leaf pictures shipped in the same package | Daniel Greenheck (package) | MIT | Resized from 1024 to 256, webp |

MIT License notice for ez-tree: Copyright (c) 2024 Daniel Greenheck. Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Drones (Duet)

No outside files. The kamikaze racing drone, the hunter, the six-motor bomber, the recon plane, the front of your own drone in the goggles, the propeller blur, the carbon weave and the goggles screen are all made in code in dronelook.js. Used only with ?warVisuals=1.

## Photo brick on village walls (Duet)

| File | Source | Author | License | Changes |
|---|---|---|---|---|
| walls2w.webp, walls2w_n.webp | The game's own wall sheet walls2 with one square replaced: "Large Red Bricks" from Poly Haven (https://polyhaven.com/a/large_red_bricks), as packed in the npm package fitout-assets 1.2.0 (https://www.npmjs.com/package/fitout-assets) | Rob Tuytel (Poly Haven) | CC0 1.0 | Colour, normal and shading maps taken out of the package's 512 px plane; shading baked into the colour, brightness matched to the old square. Used only with ?warVisuals=1 (add &pw=0 to compare with the old wall). |
