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
