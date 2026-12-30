---
name: love-flow
description: Design, simulate, trace, hot-swap or recover services in the Love language's local Flow runtime. Use for .love event plans, paired mocks, XO state, Core and View changes, and agent-owned Flow incidents. Excludes LÖVE games and unrelated workflow tools.
---

# Love Flow

## Choose the right artifact

- Use [Flow](../../love/flow/README.md) for executable `.love` plans. The native Love engine parses this bounded event language. The general compiler accepts `.blood` source. For compiler and package work follow [Blood](../blood/SKILL.md) with this fork's `lovec` and matching standard store.
- Use the [XO lab](../../love/lab/README.md) for string-valued graph plans, World cases and a mock producer on a graph edge. [Workbench](../../love/workbench/README.md) links those plans to editable XO bindings. This is a different input format from Flow.
- The sibling **Love Flow Runtime** directory supplies the local host, examples and [host protocol](../../../Love%20Flow%20Runtime/HOST.md). If only the source tree is present, run the native tests or build locally. Do not infer a running service from the presence of this skill.

## Embed a preview in an independent tool

Load the sibling runtime files `preview.mjs` and `flow.wasm` into the client bundle. Call `await createPreview(wasmBytes)` once and then `preview(source, {name: "add", value: 8})` or `preview(source, {action: "check"})`. Every invocation is isolated. Read `plan.requests`, `plan.purposes` and `plan.routes` separately from `trace` and `frame`. Inspect `ok` even if JSON decoding succeeded. The offline export cannot activate or change a live environment. Run `node preview-tests.mjs` on a supported native host to compare the two builds.

## Design before implementing

Write `request add Keep the total when changing the design` to state what the user expects of input `add`. Give each service a `purpose`. Preserve author intent and distinguish your own inferred requirements. Declare inputs and state before process groups. Record test expectations before replacing the implementation.

Start from `mock.love`. Make a service concrete alongside its mock by keeping its name, process, trigger and output ports (`set` vs `emit` matters). For example, inside `process Core` keep `mock count on add` and add a sibling `service count on add` with `set xo.count = xo.count + value`. Implement `paint` as in `stock.love` and add `test add 8 -> screen 8` to distinguish implementation from mock. A paired mock is selected for simulation, while checks use the concrete service. A standalone mock keeps activation blocked.

For a persistent display declare `view paint` on its own line. The service must subscribe to state, avoid writes and emit only terminal outputs. A display channel has one view owner. Read `plan.views` and the current `frame` separately from event history. Swap and rollback recompute the frame against current state without sending an input. A faulty projection can block an otherwise tested swap.

Read `plan.requests`, `purposes` and `routes` for the intended architecture. An empty sender denotes external input and an empty receiver a terminal signal. Read `trace` to find what actually ran. A route behind a guard may never fire. A `process` groups services and does not by itself spawn an OS process.

## Run locally

From **Love Flow Runtime** with Python 3.9+ run `python3 -B server.py --port 0` in the foreground with its matching native engine. Use the printed loopback URL. For an isolated experiment, use a fresh process and synthetic input. Keep source and traces private. With an existing instance inspect first and respect its authority boundaries. No user identity is authenticated by a local owner label.

From a second terminal in that directory, set `BASE` to the printed URL without its final slash. Inspect and rehearse without activating anything.

```sh
curl -q --noproxy '*' -fsS -H "Origin: $BASE" -H 'Content-Type: application/json' \
  -D /dev/stderr -d '{"action":"inspect"}' "$BASE/command"
python3 -c 'import json,pathlib; print(json.dumps(dict(action="simulate",source=pathlib.Path("mock.love").read_text(),name="add",value=8)))' |
  curl -q --noproxy '*' -fsS -H "Origin: $BASE" -H 'Content-Type: application/json' \
    --data-binary @- "$BASE/command"
```

- A simulation starts from declared defaults. Expect the mock to emit `screen=1` on `add=8`. Compare with a real `check` using the draft's full source. Re-inspect to confirm the live generation, revision and state stayed unchanged.
- For an authorized change, inspect, check, then send `swap` with the same source and current generation. Retain previous tests, inputs, state and service ports. Read the returned generation before each `send`, `rollback`, `claim` or `resolve`. On stale generation re-inspect and reconsider the change. Give each mutation a fresh `X-Love-Request` ID. After a lost reply reuse that ID with the identical body only against the same server. If the receipt expired or the host restarted, inspect before considering another attempt.
- In a fresh instance, activate `stock.love` and send `add=1`. Swap to `next.love`. Before another input, verify count 1, `revision=1` and a fresh `frame` with `screen=1` and `tint=2`. Send `add=2` and verify count 5, `screen=5`, `tint=2` and two committed inputs. This exercises both the calculation and view logic. Verify pixels separately in the browser. When `canRollback` is true, try rollback here and verify the retained 5 and restored tint 1. Only Flow rules change between events. The engine binary and browser shell stay in place.

## Monitor and recover

For an authorized observation window use `X-Love-Records` from the preceding `inspect` response as `N`. Request `GET /changes?after=N` from the same origin. One wait lasts up to 12 seconds. When `changed` is true, inspect again and use its latest counter. Use one waiter, respect HTTP 429 and stop at the agreed limit. This signals a change, without preserving every trace.

Record the generation, revision, incident and owner alongside wave, process, service, topic, value, operation and line. For a live receipt or refresh, check `traceCommitted` and `traceError` before presenting effects. After `retry`, only the successful second attempt commits. Check `revision` even when the trace is empty. Preserve the relevant receipt privately before another input replaces it.

On the original command distinguish success (`ok`), a recorded change (`accepted`), fallback (`healed`) and outstanding responsibility (`open`). A failed send can record an incident. Inspect can succeed after a failed send. The first open incident keeps its checkpoint even if another fault follows. Keep the original `incidentSource`, `incidentStates` and `incidentInput` separate from the current version and latest trace. Use `X-Love-Restarts` and `X-Love-Replayed` for process recovery. The host replays only in-memory history while it remains alive.

- In a second disposable host, activate stock, send 1, swap to `fault.love`, then send 2. The candidate passes the one example but its View divides by zero at total 5. Verify a fault followed by retry, count 3 on the old rule and exactly two committed inputs. Without a working fallback expect the prior state and an open incident.
- If assigned, read the failure receipt, then re-inspect. Only `claim` if the same incident is open and unclaimed. Supply its `incident`, current `generation` and your `owner` label. Confirm ownership. Reproduce the failure against its saved state, correct the service and add a regression case. Check and swap when authorized. Both operations probe the outstanding checkpoint. A successful probe establishes that execution finishes, so assert the expected answer separately. Use `resolve` with the same owner, incident and current generation. Verify the probe succeeded and the incident closed without another committed input. If the owner differs, the probe fails or authorization is absent, report the remaining action to the responsible operator and leave it open.
- Report exact checks, observed outputs and outstanding limits. Distinguish a recovered engine process from a rule rollback and from an actual repaired implementation. An owner label does not contact a remote agent.

If the local kit includes `care.py`, the optional one-shot operator command is `python3 -B care.py --port PORT --owner atlas --once`. Replace PORT with the printed port and atlas with the assigned owner. Use it only with authorization to claim and probe an incident. Check its receipt and inspect again. A recovered fallback can permit closure while the failed implementation still needs repair. Omit `--once` to wait for future changes until stopped. It can claim an unassigned incident. Automatic resolution requires `incidentRecovered` and a successful probe. Failed or repeated faults need operator review. The helper cannot rewrite source.

## Native verification

From `Love/love` follow [the workspace guide](../../love/README.md) with a fresh `BLOOD_DB` per workspace and Clang 16+ via `BLOOD_CC`. Run `lovec test core flow lab workbench dispatch --timeout 300`. To test the engine alone, build it into an empty private directory. The native protocol requires all seven fields on a single line.

```sh
dir=$(mktemp -d "${TMPDIR:-/tmp}/love-flow.XXXXXX")
lovec build --dev supervisor.main -o "$dir/engine"
printf '%s\n' '{"action":"inspect","source":"","name":"","value":0,"generation":0,"owner":"","incident":0}' | "$dir/engine"
```

Keep a single engine process for a stateful sequence. Verify that the local HTTP host uses the tested build before reporting host behavior.
