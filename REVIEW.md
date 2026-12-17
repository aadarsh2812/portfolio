# Interactive portfolio review

Open index.html directly in a modern browser or serve the repository root with a static server. No build, API keys or deployment workflow. The existing GitHub Pages project path works through relative URLs. Main and Pages settings are outside the review scope.

## Editing

The single index.html contains the existing professional archive, map and three lab sections. Landing styles live in landing.css, with shared reading and navigation rules in overview.css. Hash navigation works without a router. The illustrated map uses a 1200 × 800 SVG so it scales without WebGL. The navigation directory and evidence links enhance the static sections. Use the overview without motion or game input. The original Bootstrap archive still uses its existing third-party typography and icon resources.

## Evidence and boundaries

- MORPH uses [the source repository](https://github.com/aadarsh2812/Morph), its annotated KLayout image, RTL and stress bench. The 16 three-frame examples are register snapshots. The small behavioral model operates on completed writes and clock edges. It does not model serial timing. The Icarus compiler emitted runnable files but exited abnormally on this machine. Both RTL benches ran under vvp. A clean compiler run remains desirable.
- Run `node assets/silicon-extract.cjs PATH_TO_V0.gds` from the root to regenerate assets/silicon-paths.js from OS0001_MORPH_05122026_V0.gds. The extractor checks SHA-256 before decoding. It reads 14,247 PATH records on layers 8 and 10 in morph_top, grouped by 1,356 labels. Geometry loads on demand. Highlight outlines are widened for legibility. No cell bodies, vias, pad routing, electrical continuity guarantee or switching inference. Tiny Tapeout Explorer uses Apache 2.0. Its process-specific extraction assumptions have not been validated for SCL CP8D. This viewer is independent.
- MENTO uses the team’s prototype photograph and field-test account. The body and signals illustrate interaction. No measured telemetry, clinical efficacy or benchmark is implied.
- FPGA Pong is a browser adaptation. The cache model demonstrates accesses, dirty evictions and refills. The diagrams refer to the controller RTL. Neither demo runs synthesized hardware.
- The [IEEE paper](https://doi.org/10.1109/ICPECTS62210.2024.10780365) is separate from the ongoing sleep experiments. The sleep explorer computes accuracy, macro-F1, Cohen’s kappa and per-stage metrics from four pooled test matrices. GRU and Transformer each cover ten ISRUC-Sleep folds and twenty Sleep-EDF-39 folds. All 100 matrix entries were checked against the aggregate of 60 fold files. No raw EEG or subject identifiers are included. CNN and SNN coverage differs, so a four-model ranking is unsupported. Parcel tracking shows a demonstration workflow.
- The map includes an optional 2D boat with keyboard and pointer steering, plus direct navigation. Shorelines do not block motion. There is no free-roaming 3D environment or audio.
- The 3D view shows actual GDS path footprints with illustrative vertical separation. The routed Verilog inspector links the D drivers and Q loads of 110 DFCL11 registers to source lines. Neither view simulates transistor activity. The netlist and layout are separate evidence sources.
- Memory Lane uses the existing photos. The viewer supports arrow keys and Escape. The dated MORPH countdown has been retired. The submission is documented without assuming a shortlisting outcome.

## Browser checks

Use Node 24 and Edge or Chrome. Set EDGE_PATH if the browser is outside the standard Windows locations. Run `node qa.cjs`. Set OFFLINE=1 for local checks with external requests blocked. On the review machine, set QA_DEBUG=1 to inherit browser output. Some Edge launches timed out during navigation without this flag. Set SHOTS to an existing directory to retain screenshots there. The test uses Chromium DevTools directly because a Playwright installation was unavailable. It opens an ephemeral loopback server and checks local links, section anchors, lab interactions, focus, layout and JavaScript exceptions. It never submits the contact form. External links, production delivery, live form delivery and physical devices need separate testing.

## Local review results

Headless Edge passed at 1440×900, 375×812, 320×640 and 768×1024 with external requests blocked. DOMContentLoaded measured 648, 310, 172 and 229 ms in one sequential local run with a shared cache. These are local observations only. The checks covered 113 links, local files, navigation, gallery controls, MORPH replay, sleep metrics, MENTO node selection, cache and Pong interactions. The clean preview also passed the 3D view switch and all 110 netlist selections at each size. Keyboard and touch checks covered boat docking. Reduced motion was emulated. Live forms, external resources and physical devices were not tested.
