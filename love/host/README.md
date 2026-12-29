# Native Love map host

Run `wayz-host SITE DRIVE_HOME MAP PORT STUDIO_PORT`. Use an absolute site path, an absolute path to a single followed drive, its identifier and two distinct loopback ports. The host binds 127.0.0.1 and prints the origin on stdout. The caller owns browser launch, capture and the separate Studio voice process.

The host serves the prepared site and its original viewer, paired view, metrics, authenticated event feeds, captured landmark previews, downloads and per-map camera preferences. A single nonblocking readiness queue sleeps when no clients are present. Each connected stream checks for complete new JSON lines every quarter second and public activity changes every half second. The common case reads only new bytes. A slow stream finishes its current response batch before reading another. An EventSource retry with Last-Event-ID skips entries the browser has already received.

A changed site/index.html timestamp changes the Love version on the stream. Install the complete release before touching this file. The browser shell opens a replacement frame and waits for its ready message. A restart generates a new page key, so a page open across a restart needs a fresh navigation.

## Boundaries

- The existing Agent Wayz process owns capture and all journal changes. No HTTP request starts another process, opens a desktop file, changes the board, runs a planner or activates a microphone.
- Only POST /view and /original/view allow writes. They require exact same-origin headers, the page key and the selected map in the request body. A read with no action is side-effect free. A change requires the current revision, as sent by the Wayz UI. A stale request or busy board returns 409.
- Rank, North Star, idle time, cue and clear changes use the original first-record signature and views/MAP.json layout. The host takes the shared map lock without blocking, writes a mode 0600 sibling, flushes, renames and syncs the directory. Directory traversal and symlinks are refused. Temporary cues expire on reads. A conservative filter redacts credential-shaped goal text. The camera API uses an 8 KiB request and 1 MiB settings limit. Target validation currently reads up to 32 MiB of journal data.
- Public activity uses a small activity.json snapshot and whitelisted fields, recent labels and expiry times. Unsafe or stale text is omitted. There is no desktop caption capture or discovery of other projects. The binding contributes the map, display name, runtime and pause state.
- The server requires an exact Host, rejects a foreign Origin and validates the key and map before opening a stream. Each directory for static, journal and landmark reads is opened without following links. Landmarks must match a recorded number, content type, safe name, owner, link count and digest. HTML previews are sandboxed. PDFs require a download or a separate image preview.
- Limits include 96 connections, 16 KiB request headers, 16 MiB per static file and 4 MiB journal batches. A single unterminated or oversized record cannot fill unbounded memory. Landmark lookup and object size are limited to 32 MiB each. Large file reads and validation happen in the event-loop thread.
- CPU and peak memory are for this process only. CPU comes from POSIX clock and memory from the Love standard library. The current binary was tested on macOS arm64.

## Rebuild and verify

Use the matching Love compiler and SDK. From the app directory run `lovec check host` and `lovec build host -o ../wayz-host`. Native source uses the SDK readiness-loop example as its starting point.

Run `lovec test host` and `lovec lint host` in app for the language tests and static checks. Then run `sh verify.sh` from its parent with Node, Python 3.14, lsof and an installed Agent Wayz source checkout. Set WAYZ_DIR to the checkout directory if it differs from ~/Creations/agentwayz. The shell script uses temporary synthetic drives only, including when exercising the original Wayz director for file compatibility.

Optionally pass SITE as the absolute path to a prepared viewer site. This adds a browser test on a synthetic two-stop journal. Set PLAYWRIGHT_CORE and CHROME for that test.


## On-map tracks

The Routes picker can load agent lanes from the bound drive using the native host. Read `love/tools/wayz/host-testing/ROUTES.md` for endpoint limits, scope and the synthetic fixture. The real journal and agent processes stay with the installed Agent Wayz service. Actor discovery in other drives is outside this implementation.
