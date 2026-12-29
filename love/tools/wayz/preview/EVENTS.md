# Event and timeline port

These modules compile as part of the Love drive package. The deployment builder injects the browser adapter from `events.js` into LoveDrive and applies `events.patch(assets, page)` in memory. Source files in the Wayz checkout stay unchanged. The patcher checks its source anchors and fails on a changed upstream handler.

## Division of work

| Love source | Behavior |
| --- | --- |
| event_journal.blood | Accept or ignore records, order history, route changes, approval state and assignment decisions |
| event_crew.blood | Replay mood, departures, gear, pauses, captions, active work and cards |
| event_motion.blood | Map wheel, drag, pinch, momentum, reduced motion and key actions |
| event_timeline.blood | Linear and curved time projection, inverse, replay, windowing and scrolling |
| event_tracks.blood | Classify events, combine multipart requests, order progress and maintain per-waypoint spans and cycle times |
| event_controls.blood | Map marks, driver and waypoint hit tests, timeline cell selection, secondary canvas movement, keyboard actions and stepping |
| event_paint.blood | Assign timeline tracks, project and clip intervals, group and prioritize markers, separate agent traces and calculate progress paths |
| event2_clock.blood | Gate frame updates, pin the live clock, reconstruct the animation cache on seek, normalize ranges and decide loop and preview behavior |
| event2_tape.blood | Reduce timeline taps, scroll, scrubbing, overview handles, brush and pinch. Calculate histogram heights and dock geometry |
| event2_stops.blood | Reconstruct stop status, classify waiting and quiet groups, select live stops by box, process contacts and calculate highlight geometry |
| event2_delivery.blood | Dispatch live messages, determine reconnect and idle behavior, handle card changes, order pending questions and find overlapping assignments |
| event2_view.blood | Animate waypoint coordinates, fade deleted stops, fit the three map worlds and choose project, activity or example camera bounds |
| event2_report.blood | Clip review ranges, order cycle durations, count distinct workers, merge waiting periods and summarize per-agent activity |
| event2_navigation.blood | Route keys by focus and modifiers, handle map centering and camera mode changes, vary idle timeout and ease long jumps |
| event2_history.blood | Fold history, project the visible range, glide between time windows and handle wheel, pinch, overview handles and hit priority |
| event2_camera_plan.blood | Rank camera targets, preempt for critical work, rotate through peers and calculate lens bounds |
| event2_routes.blood | Combine multiple drives, reduce placement changes, assign active actors and compute synchronized replay and progress |
| event2_playback.blood | Advance time in tour and elapsed modes, detect long idle spans, keep the live window aligned, place the cursor and filter timeline results |

Browser code still reads user input, owns focus and DOM, preserves strings and event references, maps effects onto objects, and issues the Canvas2D calls. Browser code also owns the network connection, form submission, panel markup, styles and text measurement. It obtains DOM coordinates, maintains object identity, performs graph lookups, measures and draws timeline labels, and renders the report. This is a mixed-language application.

## Reproduction

Use Node with WebAssembly, Python 3 and the original Wayz page scripts. Point PAGE at the directory containing app.js, timeline.js and live.js. The default is ~/Creations/agentwayz/agentwayz/page. DRIVE_WASM optionally overrides the drive.wasm file beside the tests.

```sh
node test-events.cjs
node test-controls.cjs
node test-runtime.cjs
node test-stops.cjs
node test-tape.cjs
node test-delivery.cjs
node test-map-view.cjs
node test-review.cjs
node test-navigation.cjs
node test-history.cjs
node test-camera-plan.cjs
node test-shared-routes.cjs
node test-playback.cjs
node test-controls.cjs --timing
node test-review.cjs --timing
```

The first test replays gestures, projections and synthetic event streams against the original code. The second runs the original and transformed handlers over the same seeded fixtures. It compares cyclic timeline models by event index, captures actual canvas commands through a recording context, and checks every tested marker and pointer result. The recording context provides deterministic text widths. It cannot verify display pixels, font rendering, GPU behavior or browser input delivery.

The remaining tests compare original handlers against the patched source, compiled with the same Wasm module. Runtime checks cover seek, follow-live, pause, frame gates and playhead state. The stop and tape suites drive pointer handlers with synthetic events. The delivery suite substitutes an in-memory EventSource and a recording timer, with no real network requests or agent launches. The map view suite compares frame state and camera targets across the three map styles. Review tests use overlapping intervals, equal timestamps and duplicate route labels.

Navigation checks focus, modifiers, idle timing, camera commands and the long-distance approach. The history suite covers quiet-period folding and replay across input devices. Camera plans are compared at dwell and priority boundaries. The shared-route suite drives three simultaneous sources and checks actor order, layers, keyframes, movement, clicking and reopening a previously reached stop. Playback tests exercise gap boundaries, loops, manual speed, tour speed, return to live, pane focus and filtering.

The controls timing pass uses two ordinary V8 function contexts, six warm-up pairs and twelve measured pairs with alternating execution order. Both variants include the browser adapter or original object processing in their measured work. A model round reconstructs a 2,800-event journal. A map round performs 2,000 waypoint and 2,000 driver selections. A tape round captures commands and checks timeline hits over a projected replay. The same checks run before timing. Results are per-process synthetic measurements and may change with CPU load. Validate separately in real browsers and on each supported platform before making performance claims.

The review timing pass measures the complete review for a synthetic 5,000-event journal with 27 agent names. It alternates execution order for eight warmup pairs and sixteen measured pairs, and checks both full report equivalence and per-round summaries. Run these diagnostics with the same Node build and compiled Wasm artifact. They exclude browser rendering and network costs.
