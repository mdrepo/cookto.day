# The village's models

Every model here is by [Quaternius](https://quaternius.com), released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/): free to use, change and share, with no credit required. We credit them anyway. Each was downloaded from its page on Poly Pizza, which lists the maker and the licence (checked 12 Dec 2026).

| File | Model | Page |
|---|---|---|
| `house-gable.glb` | Fantasy House | https://poly.pizza/m/BH2XHWUNmF |
| `house-dormer.glb` | Fantasy House | https://poly.pizza/m/dcPho4SUA3 |
| `stable.glb` | Fantasy Stable | https://poly.pizza/m/qhNQSOGGbi |
| `blacksmith.glb` | Blacksmith | https://poly.pizza/m/bV52eTG1Aj |
| `inn.glb` | Fantasy Inn | https://poly.pizza/m/x3ZcGn3jr4 |
| `sawmill.glb` | Fantasy Sawmill | https://poly.pizza/m/alxTTFjKDM |
| `bell-tower.glb` | Bell Tower | https://poly.pizza/m/ux44tbeQvj |
| `mill.glb` | Mill | https://poly.pizza/m/89dsFYAoX1 |
| `stone-house.glb` | Fantasy House | https://poly.pizza/m/he3p42mUTH |
| `market-stand.glb` | Market Stand | https://poly.pizza/m/DGIM5HGISb |
| `pine.glb` | Pine | https://poly.pizza/m/79gmlLnweB |
| `tree.glb` | Tree | https://poly.pizza/m/qZtx0AHhcy |
| `bushes.glb` | Bushes | https://poly.pizza/m/J2h3HrO356 |
| `bush-flowers.glb` | Bush with Flowers | https://poly.pizza/m/U1ymDy8tbY |
| `bush.glb` | Bush | https://poly.pizza/m/92EytlU1El |
| `flowers.glb` | Flower Bushes | https://poly.pizza/m/1X06RgvSr6 |
| `bush-berries.glb` | Bush with Berries | https://poly.pizza/m/TSbIxkDtxF |
| `fence.glb` | Fence | https://poly.pizza/m/U7g0Wxpt63 |
| `hedge.glb` | Hedge | https://poly.pizza/m/df8uCl1YpK |

## How they were made smaller

The downloads come to 11 MB; these 19 come to 1.3 MB. Two steps, run by hand once, with nothing added to the repo:

1. **Textures** (the trees, bushes and hedge only): each picture shrunk to 256 px (128 px for the hedge) with macOS's `sips`, and normal maps dropped.
2. **Every model:** `bunx gltfpack@0.24.0 -i <download>.glb -o <name>.glb -cc -km`. This compresses the meshes (meshopt) and keeps the material names, which the page uses for the windows (`Windows`) and the roofs (`RoofTiles`). The page decodes them with three.js's `MeshoptDecoder`.
