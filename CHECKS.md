# Reproduce the foundation checks

Use Node 22 or 24 and a local Chrome or Chromium. Set CHROME to the executable path if needed. In a clean source extraction run npm ci, then npm start. Visit http://127.0.0.1:8027/?local. Use another terminal in the same folder for tests. Do not use the committed Windows dependency tree on another platform.

```sh
node traffic.test.mjs
node coach.test.mjs
node visibility.test.mjs
node terrain-cache.test.mjs
node compaction.test.mjs
node monitor.test.mjs
node solids.test.mjs
node stream-benchmark.mjs
node foundation.mjs probe
node pack.mjs local-build.html
node offline-check.mjs local-build.html offline
```

For a browser where file navigation is restricted, LOOPBACK=1 runs only the standalone HTML through an ephemeral loopback server and rejects all additional HTTP requests. Direct file navigation is a separate test. On the target computer use HARDWARE=1 with offline-check.mjs for a headed 1920 × 1080 sample. On PowerShell set $env:HARDWARE='1' first. Confirm the adapter string and inspect sample scale and GPU query counts. A timer extension can be absent. The portable audit hook is available by appending ?audit to the standalone URL and calling window.cityAudit.report() in the console. A report with no valid GPU samples cannot establish a GPU budget.

STILLS=1 with foundation.mjs skips startup warmup and the live loop for explicit camera captures. Use only for visual inspection. The test script changes the served main module for this mode. Normal foundation.mjs executes the actual startup and four live frames before taking control of the camera. Raster readback time includes all queued work.

## Walk candidate probes

Run node locomotion.test.mjs for the synthetic terrain, wall and frequency probes. With the modular server on port 8027 run node gameplay.mjs third. It instruments the served main module to suppress the uncontrolled animation loop and first draw, advances the real update functions in fixed 1/60-second increments with key events and saves six frames from the actual renderer. It does not time normal gameplay. For a real standalone boot run LOOPBACK=1 node offline-check.mjs Terrian-walk.html walk from the extracted root after copying the HTML into city and running npm ci there. To sample developer camera transitions set the environment variable DEV=1. Normal gameplay hides atlas controls, so a hardware run should skip the developer buttons or select developer mode.
