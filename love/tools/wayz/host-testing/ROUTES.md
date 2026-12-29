# Shared routes from a single drive

The installed main dashboard combines selected conversations. This native host instead derives separate **agent tracks within the bound drive**. Each track contains the waypoints its actor was assigned or worked on. When two actors worked on one waypoint, both tracks show it, with each actor's own progress. Counts refer to per-track waypoints and may include the same stop twice.

## Try it

Open the map, select the drive title or **Route**, then select **Routes**. Choose agents under **Agents on this map** and click **Show on map**. Try **Fit all**, **Replay together** and **Return to drive**. The drive itself is also listed as a local choice. The installed viewer polls the selected tracks, normally once every 1.5 seconds while visible. Reopen the picker to discover newly added actors.


## Integration

The arm64 macOS executable uses the existing native host arguments. It needs an absolute path to the generated static viewer, one explicitly selected drive and the viewer and Studio port numbers.

```sh
./wayz-host "$SITE" "$DRIVE_HOME" "$MAP" "$PORT" "$STUDIO_PORT"
```

The executable already includes the routes extension. To rebuild from the native viewer sources, use the packaged `app/` tree as the native workspace. The delta from the reviewed viewer is confined to `host/routes.blood`, `host/routes_tests.blood`, `host/main.blood`, `host/http.blood` and `host/events.blood`. The platform host owns one cache, HTTP dispatch checks request headers and the SSE capability includes `routes`. The host changes the picker's existing “Selected conversations” heading to “Agents on this map” when serving the two copies of shared-routes.js. No files in a source checkout are rewritten. The route algorithm lives in native Love. The existing picker and canvas remain browser code including Love WebAssembly in the instrumented pane.

From the `app` directory with the matching Love compiler and SDK configured, run the following.

```sh
export BLOOD_JOBS=1
lovec check host
lovec lint host
lovec test host
lovec build host -o ../wayz-host
```

Run `./verify.sh` in the package directory with Node.js 22 or later. For the installed camera-file compatibility check set `WAYZ_DIR` to a read-only source checkout and `PYTHON` to a compatible interpreter. For the browser test set `SITE` to the prepared viewer directory, `PLAYWRIGHT_CORE` to an installed playwright-core module and `CHROME` to the browser executable. The test launches separate temporary local drives under `tmp/`. It does not accept an existing map as a test target. Saved checks are in `verified.log` with two screenshots of synthetic data.

## HTTP contract

Both panes use absolute GET requests with the page key in `X-Wayz-Key`. The exact loopback authority is required. If present, Origin must match and Sec-Fetch-Site must be same-origin. A key in the query alone is refused.

- `/routes/catalog` returns `groups` and `labels`. Groups contain up to twelve route keys in order of first appearance.
- `/routes/f-<24 hex digits>?known=<version>` returns a label, status, version and gap indicator. When the version differs, `rows` contains the full filtered history. The version is shared across the bound journal, so an edit on either track invalidates both. Pausing the binding updates status without resending rows.
- The client receives timing, sequence, allowlisted waypoint operations, local numeric waypoint IDs, filtered labels and actor names. Transcript and action text, session payloads, tool events, original waypoint identifiers, external links and per-agent captions are excluded. Public waypoint titles and actor labels can still be identifying. Use trusted local content.
- The cache checks inode, length and modification time. A changed journal is rebuilt on demand. Only complete newline-terminated records are read. Gaps or malformed events are flagged. The file must be a regular file owned by the current user with a single link. The binding is rechecked on every request.

## Boundaries

No sibling drives, cross-project stacks or remote readers are discovered. There is no action or write endpoint for routes. Existing camera writes remain scoped as described in SERVER.md. Map edits and session control belong to the installed service. The catalog supports up to 48 actors, 65,536 relevant records, a 16 MiB source journal, 4 MiB per projected lane and 16 MiB of combined projected data. The endpoint returns unavailable if those bounds are exceeded. Snapshot rebuilds run on the host event loop and can delay other requests. Only the local synthetic cases in the test report were verified.
