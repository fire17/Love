# Love Studio engine

A Plan describes one synthetic World. The engine validates the graph before forcing its selected output. An invalid reference, duplicate path or cycle rejects the rehearsal. Inputs and mocks have no dependencies. A mock stands in for a missing producer. A report keeps its name visible even if the check passes.

```json
{
  "name": "Visible project",
  "parts": [
    {"path":"policy","kind":"input","value":"allow","inputs":[]},
    {"path":"owner","kind":"input","value":"","inputs":[]},
    {"path":"wiki","kind":"mock","value":"Noor","inputs":[]},
    {"path":"best","kind":"first","value":"","inputs":["owner","wiki"]},
    {"path":"screen","kind":"visible","value":"","inputs":["policy","best"]}
  ],
  "output":"screen",
  "expected":"Noor"
}
```

Replace the wiki part with a `first` part that reads a new input from an authoritative record. The two consumers keep their definitions. Set the policy to `deny` and expect an empty string to test the hidden case. This gate models display logic. It cannot protect secrets in a client-side program.

| Kind | Meaning |
| --- | --- |
| input | A supplied string |
| mock | A simulation-only string for a service that has yet to be built |
| first | The first nonempty argument in declared order |
| last | The last nonempty argument in declared order |
| visible | Reveal the second argument if the first is exactly `allow` |

All formula inputs are explicit. Key order in the source has no effect on scheduling. The engine allows 128 parts, 16 dependencies per part, path lengths up to 128 bytes and values up to 4,096 bytes. A World is a finite test case. A passing example makes no statement about untested inputs.

## Running the modules

From the Love workspace, with a matching compiler, standard library and wasm-ld, run

```sh
lovec test core lab
lovec build lab --release --target wasm32-unknown --emit cdylib -o studio.wasm
```

The two exported procedures are `love_plan` and `love_replay`. The first accepts a Plan. The second accepts an array of up to 128 [memory service commands](../README.md#try-a-running-change). Each replay starts from a fresh environment. It shares the exact memory package with the Unix process. This makes a history repeatable while keeping simulated traffic isolated. The browser does not write to the Unix process.

Each call receives two disjoint pointer-length pairs of bytes, input followed by output. Use the module's `blood_alloc(size,16)` and `blood_free(pointer,size)` as described in [the WebAssembly host guide](../../docs/guide/ffi.md#webassembly). Initialize constructors once if exported. The response is a byte count of UTF-8 JSON. Zero indicates an invalid buffer, invalid encoding or an excessive size. Input is limited to 64 KiB. Reserve 1 MiB for the reply. Check for an error field on a Plan response and verify the exact reply count for a replay.

The visual client is packaged separately from the language tree. Its examples use synthetic facts. The heavy example supplies inactive branches to demonstrate laziness. It does not measure a real heavy user's workload.
