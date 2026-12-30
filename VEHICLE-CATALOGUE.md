# Game_Vehicles catalogue integration
Source: https://github.com/Sudarshan-939/Game_Vehicles/tree/1fce5fa8f33633f56013e6a21e5bde27ecd1eaf6
Base: Terrian 4d3589c49e0ac75540b6fee343dc780caa2a713b. All changes on the dedicated vehicles branch. Do not merge automatically.

## Source accounting
- 142 HTML files, of which two are empty (girlypop/v4/disco_sparkle.html and powerful/v4/car4.html).
- 140 nonempty files; flight/v1 contains five aircraft, flight/v2 contains two distinct floatplane documents. Total 145 source vehicle models.
- Four additional train-coach meshes extracted from the source train compositions, for 149 game-ready catalogue entries.
- 127 road models, 10 aircraft, 3 military models, 4 train designs plus four coach variants, and one airboat.
- All nonempty supported source models are represented in vehicle-catalogue-inventory.json. The source viewer pages, rendering loops, audio, and interactive simulation/weapon controls are not embedded in the game.

## Integration
- Road traffic uses the source mesh catalogue, with near/mid/far vertex-color mesh LODs, instancing, deterministic assignment and fit to pre-existing route/collision envelopes. Every road entry is assigned to active traffic when the city initializes. No change to underlying traffic simulation, player movement, bridge elevation sampling or collision response.
- Parked aircraft use the airport terminal apron bays; source military models are static visual vehicles within Fort Calder. The existing rail paths use source train bodies/coaches; the existing moving launch routes use the source airboat mesh while retaining wake physics.
- Original large cargo ships remain as existing scenery because the catalogue contains no comparable large vessel. The two empty source files cannot produce a vehicle.
- This is an optimized source-geometry import, not an embedding of every standalone interactive showcase: near-view LODs sample original diffuse-map and material colors where possible; full texture maps, source shaders and detailed articulated wheel/door/rotor animations are not retained in the flattened generated LODs. Existing vehicle motion, collision, and brake/lighting feedback are preserved. The fixed road/safety envelopes are preserved, not a redesign of each vehicle's handling.

## Reproduction
With the Game_Vehicles source checkout at the exact reference revision, run:
```
node tools/import-game-vehicles.mjs path/to/Game_Vehicles vehicle-import
node tools/build-vehicle-catalogue.mjs vehicle-import
node vehicle-catalogue.test.mjs
node pack.mjs --textures
node vehicle-catalogue-browser.test.mjs
```
The importer uses the project's Three.js version and local headless Chromium, isolates catalogue viewers from external network access, extracts the actual geometry, normalizes it and creates compact LODs. Source-viewer construction and missing-markup errors are repaired inside the import transformation only. Backside-only interior shells are omitted during mesh flattening to prevent exterior z-fighting; a before/after diagnostic render verified the Speedster correction. The source repository is unchanged. To retry problematic source entries with software WebGL, set VEHICLE_REAL=1 and VEHICLE_FILTER to pipe-separated file substrings; the builder accepts multiple output directories in increasing precedence. The generated category geometry modules are committed so the game does not depend on the source checkout or on any CDN vehicle viewer. Draw-call and hardware FPS claims require a separate measurement; no RTX benchmark was performed.

Tests: vehicle-catalogue.test.mjs validates every LOD, shape bounds, all road entries, 3,100 instances and reset. Existing traffic, bridge deck, ramp clearance, impact and locomotion tests were run. Browser smoke exercises normal game loading, placement categories, driving, exact deck support, collision and reversal.

To preview this isolated branch beside the existing GTA server in Windows PowerShell:

    $env:PORT = "8052"
    node pack.mjs --textures
    node serve.mjs

Open http://127.0.0.1:8052/?local . The default server port remains 8027.
