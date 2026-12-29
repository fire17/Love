# Wayz Workshop

Edit a route in a disposable local workspace. The original Agent Wayz browser client and the Love WebAssembly client follow the same journal. Changes to the route travel through the native Love host and both event streams.

![Two viewers and the route editor after a synthetic test](workshop.png)

## Open it on Apple silicon

Keep the package in a writable folder. Double-click **Open Workshop.command** or run the following in this folder.

```sh
./Open\ Workshop.command
```

The launcher starts the included arm64 macOS executable, prints the URL and opens the default browser. Keep Terminal running. Control-C stops this workshop. The packaged host needs no compiler, Python, Node, existing server or Agent Wayz account.

## Try a change

1. Click **Build a sample route** to add the input, routing and drawing stages. Both maps should show revision 6. The controls above the maps pause or resume both viewers.
2. Enter `display` as the waypoint ID, `Show result` as its name, and `paint` under Follows. Click **Place**. A new waypoint appears on both maps.
3. Enter `display` and `Show final result`. Leave Follows empty and click **Change** to rename the waypoint without changing its links.
4. Under **Send an event**, select `display`, select **Drive**, then send. Select `display` again, choose **Arrive**, enter a description and send. Both sides should reach revision 10.
5. Try changing `tap` to follow `display`. The editor rejects the cycle. Return to the editor to see the unchanged revision.
6. Open **performance view** for the paired observers. Measurements are local to these browser frames and this run. They do not establish a performance advantage or complete application parity.

## Host and page addresses

For a terminal-only launch, run `WAYZ_NO_OPEN=1 ./Open\ Workshop.command`. To invoke the host directly, run these commands in the package folder.

```sh
mkdir -p sandbox
./wayz-lab "$PWD/site"
```

The host prints a fresh loopback address. Add one of these paths to that address.

| Path | Page |
| --- | --- |
| `/workshop` | Both maps and the route editor |
| `/compare` | Both maps and performance instrumentation |
| `/` | Love WebAssembly client |
| `/original/` | Original client connected to the same host |
| `/panel` | Route editor alone |

## What persists

Every launch creates a new `sandbox/own-…/` folder and stores its private map journal there. Restarting starts a new map. Older folders remain until you remove them. The host has no command-line option to attach an existing map or drive. Keep the supplied static site intact. Only use this tool with non-sensitive synthetic data on your own machine. Other local processes that can reach the loopback URL can also open the editor.

The host processes an explicit allowlist of route actions, validates the map, revision, loopback authority, same-origin POST and page key, and rejects stale edits. API clients can send a request ID for retries. It locks the isolated journal and validates the whole batch before replacement. Limits include 512 waypoints, 64 parents per waypoint, 48 operations per request, 8 KiB request bodies and a 4 MiB journal. This demo includes no agent control, voice integration, live-drive writes or publishing. Existing client controls that depend on those services remain unavailable.

## Source and verification

The server, route rules, form processing and rendering of the editor live in `app/host/`. The Love fork currently uses the `.blood` extension. `site/panel.tpl` provides the editor markup. The original viewer and the Wasm viewer still use browser JavaScript, HTML, CSS and Canvas. Love sources for the Wasm module are in `drive/`. This package includes a local snapshot of the user's Agent Wayz browser assets. Its Blood toolchain license and notices do not grant redistribution rights over those assets.

`verified.log` records the executed checks. To rerun the launcher, journal API and browser tests use Node.js 22 or later, Chrome and an installed copy of playwright-core.

```sh
PLAYWRIGHT_CORE=/absolute/path/to/playwright-core ./verify-workshop.sh
```

Set `CHROME` to override the executable location. Optionally set `WAYZ_DIR` to a local Agent Wayz source checkout and `PYTHON` to a compatible interpreter for the independent original board reader. Its test data directory is always under this package's temporary folder. Tests create disposable maps under `tmp/` and refresh `workshop.png`.

With the matching Love compiler and SDK configured, run the native checks and build in `app/`.

```sh
cd app
export BLOOD_JOBS=1
lovec check host
lovec lint host
lovec test host
lovec build host -o ../wayz-lab
```
