# Agent Wayz on Love

## Current comparison

Open **Open Agent Wayz Next.command** from the local Agent Wayz Next kit. The latest comparison runs at <http://127.0.0.1:54305/compare>. The viewer shows the active browser functions, the native server profile and the linked Studio project. This directory holds host adapters. Source assembly, the original browser checkout and binary artifacts stay outside this repository. See the matching kit for installation, verification and limitations.

## Earlier measured kit at 18f469d

Open **Open Agent Wayz.command** on this Mac, or go to <http://127.0.0.1:54295/compare> when the viewer is up. Both maps subscribe to the same local journal through the native Love server. The left pane runs the original browser client. The right map runs the port. The comparison injects the same zoom relay and frame meter into both clients. The live time and camera can differ by a frame. For controlled equality use the five deterministic captures in the evidence report.

## Follow an event through the engine

1. Press **Trace next input** in **Inside Love**. Zoom on the Love map. The ordered trace includes all exported calls during the next two animation callbacks. Concurrent journal work may appear there too.
2. Press **Hold**, seek in the chart, choose **Drawing** and pick a function. Open **View Love source**. **Compiler call graph** follows the pre-inlining edges of the exact compiled binary, including internal functions. Counts above it measure calls across the Wasm boundary.
3. **Time calls** adds timing overhead. Open **Host resources** to sample server CPU and peak RSS and see browser frame p95. The server's numbers exclude Chrome, the original Python service, voice, and Studio.
4. Click the architecture link for a model of this map. The local Studio hosts the request, five mock scenarios and implementation projections. Swaps there affect the local simulated flow. The map's journal stays read-only. The camera director can save preferences for the selected map.

The current client uses the fork's .blood source suffix. Love implements the route graph, compact scheduler, clocks, scene and camera choices, history, playback projections, journal and interaction reducers, road geometry, label collision, painting commands, timeline, several actors and observer aggregation. JavaScript still owns browser bindings and parts of the application, DOM, text measurement and drawing. The host-inputs.json inventory pins every original JS input and identifies the files adapted by the builder. A file being adapted does not mean every behavior in that file has moved. Layout currently bounds a single graph at 4096 vertices. A 1000-stop reversed chain is in the regression suite. Large graphs still have a quadratic reachability table.

## Source layout

This directory is the host integration source within the compiler fork. The separate Agent Wayz Native application kit contains the offline Python assembler, input inventory, benchmark against the installed Python server, links to the local studio, and compiled assets. Run the assembly and comparison commands below from that kit. The native executable serves the assembled site directly.

## Build and run locally

The macOS arm64 binaries are included. The assembler needs an installed Agent Wayz checkout, Python 3 and Node. Python runs during assembly. Node starts the local services and provides Studio and its voice bridge. The journal SSE streams and prepared assets are served by the native Love binary.

```sh
export WAYZ_DIR="$HOME/Creations/agentwayz"
export ATLAS_DIR="$PWD/atlas"
python3 -B inventory.py
node compile.cjs
python3 twin.py
python3 -B prepare.py site 63912
node start.cjs "$MAP" 54295 63912
```

Use an existing, locally followed drive identifier for MAP. No followed drive, camera key or journal is included in the zip. See host-testing/SERVER.md for service boundaries and operating limits. Use the separate editor workshop for writes to a new disposable drive. General journal mutation, desktop capture, file launch and project tracking still rely on the installed project.

## Reproduce

With the Love Lens kit on PATH, use a fresh BLOOD_DB per project or leave it unset. Build from this directory with `love build drive --release --target wasm32-unknown --emit cdylib` and `love build lens --release --target wasm32-unknown --emit cdylib`. Reassemble the site after rebuilding. From native, use `love build host -o ../wayz-host` when the service has stopped. Rebuilding can change the hashes. Run the full comparisons after changing any input.

Chrome tests require CHROME and PLAYWRIGHT_CORE or a local playwright-core installation. Use URL=http://127.0.0.1:54295/ and ORIGINAL=http://127.0.0.1:8407/ with the installed viewer running. The tests read the followed map and write local screenshots to the working directory. Share the screenshots only if the contents are appropriate.

```sh
love check drive && love test drive && love lint drive
for t in test-{events,controls,runtime,stops,tape,caption,delivery,map-view,review,navigation,history,camera-plan,shared-routes,capacity} drawing-node
do node "$t.cjs" || exit 1
done
node compare.cjs "$MAP" "$URL"
node visual.cjs "$MAP" "$ORIGINAL" "$URL"
for t in twin-test trace-test test-tree verify drawing-test
do node "$t.cjs" "$URL" || exit 1
done
for mode in 0 1
do FLUSH="$mode" ROUNDS=8 REPORT="results-$mode.json" node bench.cjs "$MAP" "$ORIGINAL" "$URL" || exit 1
done
( cd host-testing && HOST="$PWD/../wayz-host" sh verify.sh && HOST="$PWD/../wayz-host" ROUNDS=8 python3.14 -B hostbench.py "$MAP" )
```

Use bash or zsh for the brace expansion. The evidence folder retains full paired data and results of individual regressions, including an earlier build. Both browser modes replay a frozen journal per run with the same clock, random seed, inputs and view sizes. Sampling of heap and backing storage follows the timed work. Forced collection happens only after the first sample. Neither value is a browser RSS measurement. Server trials use a temporary copy of the same complete journal for both handlers. See the HTML evidence report next to this folder.

## Other views

The separate [playback preview](preview/README.md) includes the experimental timeline and the native server profile. Its executable and the measurement release have distinct purposes. For an interactive disposable journal with two viewers, see the sibling Agent Wayz Workshop directory. The included preview overlay can be assembled with python3 -B preview.py. On this Mac, the local-only launchers supply the current drive ID.

The fresh Chrome memory check uses resident.cjs with the same map and two origins as bench.cjs. It launches a fresh process tree for each trial and samples the RSS of Chrome processes listed by its own DevTools session after forced collection. Shared pages may be counted multiple times. The sample is neither a peak nor an OS estimate of uniquely owned memory.
