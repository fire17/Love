# Playback preview

This is an alternative to the measured client. It moves the tour clock, idle-gap search, loop advancement and playback transitions into Love. It passed 49 native tests and the paired visual suite. The release benchmarks are for the main kit only. The native profile executable is instrumented, so never compare its timings with a production build.

Use Open Native Lens.command on this Mac. The comparison runs on port 54296. Its Native Lens button opens the profiler on port 54297. Keep the regular viewer running for its Studio link. Visit the map or change the zoom to drive activity. Lens shows native block increments from the compiler profile. The third pane of the map shows Wasm boundary calls from the browser, including operations that do not require the server.

For manual setup run from the parent folder with a matching llvm-profdata on PATH and MAP set to an existing followed identifier.

    python3 -B preview.py
    LOVE_ON_DEMAND=1 LOVE_PORT=54297 node lens.cjs ./wayz-profile "$PWD/preview-site" "$HOME/.agentwayz/following/$MAP" "$MAP" 54296 63912

The source overlay goes on top of the measured source tree. Rebuild the profile host with the native project's release build and --pgo=generate. Demand mode reads counters only on /samples requests and on process exit. The profiled code itself still records LLVM counters. Program instrumentation is separate from sampling.
