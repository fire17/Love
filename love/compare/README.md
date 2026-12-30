# Run Love and Blood on this computer

Use a matched pair of trusted SDKs built with the same bootstrap and target options. The reference Blood commit is `347a5d8c46006fc84a95affff73a202f941c3ba5`. Check the SDK release manifest for provenance. An executable hash and version alone cannot prove ancestry.

Use native Node.js 22 or newer and Clang 16 or newer on PATH. On Windows x64 use the VS developer shell with C++ tools, Windows SDK and `lld-link.exe`. On Apple Silicon use the native ARM64 tools. Leave the machine on power and close competing workloads.

From the extracted SDK root on Windows, run

```powershell
node sources/love/compare/run.cjs --love bin/lovec.exe --love-std std-store --blood baseline/bin/blood.exe --blood-std baseline/std-store --out results.json
```

On macOS, run

```sh
node sources/love/compare/run.cjs --love bin/lovec --love-std std-store --blood baseline/bin/blood --blood-std baseline/std-store --out results.json
```

Use a new output path for every run. The host never uploads the report. A failure returns a nonzero exit status. A failed report may contain local paths from compiler diagnostics. Check it before sharing. In a source checkout drop the `sources/` prefix and supply your own compiler and store paths.

Add `--check` to run native checks, lint and two routing tests with both toolchains before measuring. Test the host independently with `node --test sources/love/compare/run.test.cjs`.

## What the report covers

* Each compiler receives a disposable workspace, a fresh cache and its own sealed standard library. Both use `--release`, the same host linker environment, two build jobs and generic x86-64 on x64 hosts. The driver preserves `BLOOD_CC` and `BLOOD_WIN_DIRECT_LLD=1` when set. The JSON includes compiler, sysroot index, source and executable SHA-256 hashes.
* The [graph probe](../probe/entry.blood) processes 8,192 updates with a derived value, callback, display read and cancellation. Love uses contextual XO syntax. [Stock Blood](../measurements/stock.blood) uses the corresponding methods. The host checks that only those five expressions differ.
* [Agent Wayz routing](../drive/roads.blood) uses the same code on both sides. It processes 32 fork-and-join maps of 193 to 286 stations, including redundant dependencies. Both copies omit only the native export annotations on the two entry functions so the trial can call them directly.
* Every fresh process runs graph then roads. The [native clocks](trial.blood) include construction, computation, checksum and teardown. They exclude compilation, startup and printing. The host checks both results independently, including warmups. Any wrong answer, invalid clock or failed process stops the trial.
* The JSON keeps three warmup pairs separately, then all 30 measured pairs. A seeded shuffle puts each compiler first 15 times. Each workload reports the median of the 30 paired ratios of Blood duration to Love duration, with a descriptive percentile interval from 10,000 paired bootstrap draws. Above one favors Love. Below one favors Blood. An interval crossing one leaves the direction uncertain.
* If the executables are byte-identical, all timing differences reflect noise. Distinct files can still contain the same code. This local trial covers two workloads. It cannot establish language-wide superiority, full UI speed, memory efficiency or performance on another computer.
