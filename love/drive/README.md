# Agent Wayz in Love

The Love engine runs on a real followed drive. It has 140 observable WebAssembly exports plus two functions for processing the observer's own data. Source files use the fork's current `.blood` suffix. A separate executable Flow design in `wayz.love` maps four requests to three processes with five example tests.

## What runs where

| The operation | Love sources | Host responsibilities |
|---|---|---|
| Journal, agent status and replay | event2_*, event_journal, event_crew, time | Parse records, maintain browser objects, supply timestamps |
| Dependency graph and forecasting | sparse_roads, schedule | Look up identifiers and present the plan |
| Gesture, keyboard, selection and zoom | event_controls, event_motion, event3_session, camera | Browser listeners, pointer capture and focus |
| Timeline | event_timeline, event_tracks, event_paint, draw3_timeline | DOM, Canvas2D calls, labels and colors |
| Streets, Nest, Lines, Districts and Night | draw2_*, draw_geometry, draw_streets, draw_town, draw_tiles, draw_nest, draw_lines, balloon | Measure fonts, supply viewport data and rasterize drawing commands |
| Live observation | observatory | Count calls at the export boundary, supply a clock, store samples and open source |

The native Love host in ../host serves the prepared site, map journal, landmarks and camera preferences. An isolated editor is in ../tools/workshop/app. The DOM shell, some rendering and layout, and Atlas transport remain host code. The Flow design is a deliberately small model. Tests on this model cannot establish equivalence of the full app.

## Build and test

Run from the Love workspace using the matching compiler and SDK.

```sh
lovec check drive
lovec test drive
lovec lint drive
lovec build drive --target wasm32-unknown --release --emit cdylib
```

The portable Agent Wayz Next kit carries this same source, browser adapters, a compiled binary, a test runner and a local server. Its README describes the real-browser and differential checks. The original Agent Wayz checkout stays unchanged.

Exports use byte offsets into linear memory followed by element counts for each slice. Graphs have up to 4,096 stops, time columns up to 65,536 values. Prerequisites are acyclic. Cursor caching assumes rows are appended or backfilled with a change in length. See each operation and its tests for input columns and the exact ordering of ties.


## Sparse roads

The running map calls `wayz_sparse_roads`. It receives eight signed words per place, row offsets and an ordered list of prerequisite indices. The low 12 bits preserve each index. Bit 12 flags a visible road. Each prerequisite remains available for scheduling, even if another route makes the direct line redundant. The engine also rejects cycles and calculates reading order, depth and each map destination.

Storage grows with the number of places and actual edges. The algorithm can revisit ancestors at joins. An especially dense graph can use more memory than the old byte matrix. The browser limits inputs to 4,096 places and 16,777,216 dependencies. The dense export remains in the measurement fixture for parity checks.
