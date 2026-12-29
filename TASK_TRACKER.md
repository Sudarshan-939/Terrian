# Persistent development ledger

Only VERIFIED counts. Dependencies are the preceding gate unless specified. Acceptance criteria and detailed scope are in DEVELOPMENT_PLAN.md under the same phase. Empty metrics mean unmeasured.

|ID|Task|Priority|Depends on|Status|Files|Evidence and cost|Outstanding|Checkpoint|
|---|---|---|---|---|---|---|---|---|
|0.1|Complete repository audit|P0|—|VERIFIED|Audit, architecture, issues, plan, baseline, tracker, foundation.mjs|Launch, atlas, shore, traffic and wheel checks passed. No production change|Hardware separate|audit-6dca98e|
|0.2|Engine performance foundation|P0|0.1|VERIFIED|src/chunks.js, visibility.js, performance.js, main.js and probes|Synthetic uploads down 14.2%, 1600 camera moves passed|4 camera probes passed, target GPU separate|p0-engine|
|0.3|Third-person gameplay foundation|P0|0.2|IN PROGRESS|src/play.js, locomotion.js, cameras.js, roads.js, materials.js, npcs.js, main.js, engine.js, minimap.js, serve.mjs, index.html|Six gameplay states passed. See third.log|Full geometry, animation and hardware gates remain|walk-candidate|
|1.1|Geographical master planning|P1|0.3|BLOCKED|—|—|Await prerequisite|—|
|1.2|Terrain reconstruction|P1|1.1|BLOCKED|—|—|Await prerequisite|—|
|1.3|Transportation infrastructure|P1|1.2|BLOCKED|—|—|Await prerequisite|—|
|2.1|Architecture and city development|P2|1.3|BLOCKED|—|—|Await prerequisite|—|
|2.2|Vegetation and biome development|P2|2.1|BLOCKED|—|—|Await prerequisite|—|
|2.3|Water system development|P2|2.2 + water GPU validation|BLOCKED|—|—|Await prerequisite|—|
|2.4|Street-level environmental details|P2|2.3|BLOCKED|—|—|Await prerequisite|—|
|3.1|Physically based materials|P3|2.4|BLOCKED|—|—|Await prerequisite|—|
|3.2|Lighting and reflections|P3|3.1|BLOCKED|—|—|Await prerequisite|—|
|3.3|Dynamic weather and atmosphere|P3|3.2|BLOCKED|—|—|Await prerequisite|—|
|4.1|Vehicle physics and controls|P4|3.3|BLOCKED|—|—|Await prerequisite|—|
|4.2|Traffic intelligence|P4|4.1|BLOCKED|—|—|Await prerequisite|—|
|4.3|Pedestrians and character realism|P4|4.2|BLOCKED|—|—|Await prerequisite|—|
|4.4|Wildlife and environmental interactions|P4|4.3|BLOCKED|—|—|Await prerequisite|—|
|4.5|Spatial audio|P4|4.4|BLOCKED|—|—|Await prerequisite|—|
|5.1|Gameplay interface|P5|4.5|BLOCKED|—|—|Await prerequisite|—|
|5.2|Final optimization|P5|5.1|BLOCKED|—|—|Await prerequisite|—|
|5.3|Final quality assurance|P5|5.2|BLOCKED|—|—|Await prerequisite|—|
|5.4|Release packaging|P5|5.3|BLOCKED|—|—|Await prerequisite|—|
|GPU|1080p moving camera and phase 1 water|P0|Physical GPU|BLOCKED|—|—|No /dev/dri|—|
