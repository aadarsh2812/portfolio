# Interactive portfolio review

Open index.html directly in a modern browser or serve the repository root with a static server. No build, API keys or deployment workflow. The existing GitHub Pages project path works through relative URLs. Main and Pages settings are outside the review scope.

## Editing

The single index.html contains the existing professional archive, map and three lab sections. Landing styles live in landing.css, with shared reading and navigation rules in overview.css. Hash navigation works without a router. The illustrated map uses a 1200 × 800 SVG so it scales without WebGL. The navigation directory and evidence links enhance the static sections. Use the overview without motion or game input. The original Bootstrap archive still uses its existing third-party typography and icon resources.

## Evidence and boundaries

- MORPH uses [the source repository](https://github.com/aadarsh2812/Morph), its annotated KLayout image, RTL and stress bench. The 16 three-frame examples are register snapshots. The small behavioral model operates on completed writes and clock edges. It does not model serial timing. The Icarus compiler emitted runnable files but exited abnormally on this machine. Both RTL benches ran under vvp. A clean compiler run remains desirable.
- Run `node assets/silicon-extract.cjs PATH_TO_V0.gds` from the root to regenerate assets/silicon-paths.js from OS0001_MORPH_05122026_V0.gds. The extractor checks SHA-256 before decoding. It reads 14,247 PATH records on layers 8 and 10 in morph_top, grouped by 1,356 labels. Geometry loads on demand. Highlight outlines are widened for legibility. No cell bodies, vias, pad routing, electrical continuity guarantee or switching inference. Tiny Tapeout Explorer uses Apache 2.0. Its process-specific extraction assumptions have not been validated for SCL CP8D. This viewer is independent.
- MENTO uses the team’s prototype photograph and field-test account. The body and signals illustrate interaction. No measured telemetry, clinical efficacy or benchmark is implied.
- FPGA Pong is a browser adaptation. The cache model demonstrates accesses, dirty evictions and refills. The diagrams refer to the controller RTL. Neither demo runs synthesized hardware.
- The [IEEE paper](https://doi.org/10.1109/ICPECTS62210.2024.10780365) is separate from the ongoing sleep experiments. There are no completed model comparisons or raw EEG samples here. Parcel tracking shows a demonstration workflow.
- The world is an illustrated map with three interactive sites and a directory, without free-roaming 3D movement or audio. Additional environments, physical extraction and validated research data remain future work.

## Browser checks

Use Node 24 and Edge or Chrome. Set EDGE_PATH if the browser is outside the standard Windows locations. Run `node qa.cjs`. Set OFFLINE=1 for local checks with external requests blocked. Set SHOTS to an existing directory to retain screenshots there. The test uses Chromium DevTools directly because a Playwright installation was unavailable. It opens an ephemeral loopback server and checks local links, section anchors, lab interactions, focus, layout and JavaScript exceptions. It never submits the contact form. External links, production delivery, live form delivery and physical devices need separate testing.

## Local review results

Headless Edge passed at 1440×900, 375×812, 320×640 and 768×1024 with external requests blocked. DOMContentLoaded measured 344, 94, 76 and 101 ms respectively in one sequential local run with a shared browser cache. These are not production performance measurements. No broken local references, missing fragment targets, document overflow or runtime exceptions were observed. The directory, keyboard focus, map hit areas, sticky navigation, GDS loading, replay, node selection, Pong start/reset, cache repeated access and research/parcel controls were exercised. Reduced motion was emulated. This is not an accessibility certification.
