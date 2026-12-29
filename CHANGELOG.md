# Development history

* 6dca98e — preserved Promenade source and separate standalone hash.
* 83cb1c1 — P0.1 audit, coverage ledger, architecture and browser baseline.
* 20fbb45 — P0.2 coarse terrain retained, fine index residency pooled, asynchronous prefetch, partial instance uploads, FOV invalidation, developer CPU and GPU instrumentation, spatial collision primitives.
* Third-person candidate — P0.3 normal camera, controls, player, animation, movement and minimap integration. First integration failed because spawn lacked its character import. Fixed before first successful render. The first six-view test destructured a live module property before changing modes, giving an obsolete human value at exit. The corrected probe samples the module after input and asserts both mode flags. First images showed excessive velocity blur and a sidewalk-end start. Adjusted the position and shader tap distance. The reference and first-pass evidence remain in the package.
