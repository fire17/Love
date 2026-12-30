# Love portable SDK

Download **love-windows-x86_64** or **love-macos-arm64** from a successful **Love portable** run on the `love` branch. Use the artifact for your own machine. Extract it into a fresh short path such as `C:\Love`. Both compilers are optimized native builds without a publisher signature. Windows x64 remains experimental. The archives do not install tools or change global settings.

Each kit contains `bin/lovec`, its matching `std-store`, an upstream Blood control in `baseline/`, editable examples in `sources/love`, and agent guides in `sources/skills`. Executables end with `.exe` on Windows. `source.tar.gz` is the full Love checkout at the revision recorded in `BUILD.txt`. Both compilers inherit Blood's version banner. Check the build revisions and paths to tell them apart.

## Windows x64

Install PowerShell 7.4 or newer, Clang 16 or newer with `lld-link.exe`, and Visual Studio Build Tools with Desktop development with C++ and the Windows 10 or 11 SDK. Some files inside the sealed standard store have paths longer than 260 characters. Use PowerShell 7.4 or newer to unpack the artifact into a new directory. From your download directory run

```powershell
[IO.Compression.ZipFile]::ExtractToDirectory((Resolve-Path love-windows-x86_64.zip).Path, 'C:\Love')
Set-Location C:\Love
```

In the extracted SDK root, these commands verify file integrity, activate Love only for this shell, and test the live graph and Agent Wayz engine.

```powershell
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
Get-Content SHA256SUMS | ForEach-Object {
    $hash, $path = $_ -split '  ', 2
    if ((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne $hash) { throw "Corrupt file $path" }
}
$env:PATH = "$PWD\bin;$env:PATH"
$env:BLOOD_STD_STORE = (Resolve-Path std-store).Path
$env:BLOOD_CPU = 'x86-64'
Set-Location sources/love
lovec test core drive dispatch --timeout 480
lovec run studio.main
```

## Apple silicon

Use macOS 15 or newer and Xcode command line tools. Start in the extracted SDK root. ZIP extraction can clear executable bits.

```sh
shasum -a 256 -c SHA256SUMS &&
chmod +x bin/lovec baseline/bin/blood &&
export PATH="$PWD/bin:$PATH" BLOOD_STD_STORE="$PWD/std-store" &&
cd sources/love &&
lovec test core drive dispatch --timeout 480 &&
lovec run studio.main
```

The demo should print `Before 14, after 22, pending 0`. It replaces a handler while the graph runs. The engine tests cover logic shared with Agent Wayz. The interactive map has its own distribution.

## Share a project or compare a change

Keep your work in Git outside this SDK. Sync sources, manifests and assets across computers. Rebuild native outputs on the destination. Never merge the two standard stores. For updates, extract the next SDK into a new directory, use a fresh shell and rerun your project tests. Keep the previous directory available until the new one passes.

Use Node.js 22 or newer and run from the extracted root to compare on that computer. On macOS drop the two `.exe` suffixes. Use a fresh results filename for every trial.

```powershell
node sources/love/compare/run.cjs --love bin/lovec.exe --love-std std-store --blood baseline/bin/blood.exe --blood-std baseline/std-store --out results.json
```

The separate `measurements-*` artifacts come from hosted CI runners. Use the measured workload, outputs, trial counts and machine details when reporting results. Equal timings and Blood wins are valid outcomes. A CI smoke test gives no evidence of a speed advantage on a friend's computer.

## Rebuild from source

The workflow in `.github/workflows/love-portable.yml` runs on pushes to `love` and supports manual dispatch. It verifies an upstream seed against `.github/release/seed.json`, builds both releases with identical settings and generates each standard store from its own compiler. The exact upstream source is [Blood 347a5d8](https://github.com/anomalyco/blood/tree/347a5d8c46006fc84a95affff73a202f941c3ba5).

For a local Windows rebuild, download the Windows x64 archive from [Blood v0.0.26](https://github.com/anomalyco/blood/releases/tag/v0.0.26). In the Love Git checkout or extracted `source.tar.gz` root, run this block in PowerShell 7.4 or newer. Give the ZIP path when prompted. It refuses a reused destination. Use at least 10 GB of free disk space for the compiler and build cache.

```powershell
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$zip = Read-Host 'Full path to blood-0.0.26-windows-x86_64.zip'
$pin = Get-Content -Raw .github/release/seed.json | ConvertFrom-Json
if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $pin.sha256.'windows-x86_64') { throw 'Seed checksum mismatch' }
$dest = Join-Path $PWD target/love-sdk
New-Item -ItemType Directory $dest | Out-Null
[IO.Compression.ZipFile]::ExtractToDirectory((Resolve-Path -LiteralPath $zip).Path, "$dest/seed")
$seed = @(Get-ChildItem -Recurse "$dest/seed" -File -Filter blood.exe)
if ($seed.Count -ne 1) { throw 'Expected one seed compiler' }
$env:BLOOD_CPU = 'x86-64'
$env:BLOOD_STD_STORE = '0'
$env:BLOOD_CACHE_DIR = "$dest/cache"
$env:BLOOD_WIN_DIRECT_LLD = '1'
New-Item -ItemType Directory "$dest/bin" | Out-Null
& $seed[0].FullName build blood.drive.main -o "$dest/bin/lovec.exe"
& "$dest/bin/lovec.exe" build --std-store "$dest/std-store"
$env:BLOOD_STD_STORE = "$dest/std-store"
Set-Location love
& "$dest/bin/lovec.exe" run studio.main
```

The PowerShell example builds only Love. CI also builds and tests the matching Blood control. `SHA256SUMS` checks file integrity within the kit. Download only from a trusted workflow run.

## Keep a project portable

Separate editable source from generated files. Keep the project workspace manifest, package manifests, .blood files, assets and tests in version control. Use relative asset paths and rebuild native executables on the destination. Check for case-only filenames and host-specific system calls before moving between platforms. Browser projects can share matching WebAssembly assets. A macOS binary, a .command launcher or an absolute Homebrew path will not run on Windows.

Start with the typed XO example in sources/love/demo and its dependencies. Run `lovec run studio.main` from sources/love. For a working copy that receives updates, clone the [Love branch](https://github.com/fire17/Love/tree/love) and [Agent Wayz Love](https://github.com/fire17/agent-wayz-love) into separate folders. The commands below work in a development shell on either OS.

```sh
git clone --branch love https://github.com/fire17/Love.git
git clone https://github.com/fire17/agent-wayz-love.git
git -C Love switch -c my-feature
```

Commit your work to a topic branch. To update a clean checkout, switch to its release branch (love or main) and use `git pull --ff-only`. Keep any previous SDK alongside the new one and switch compiler and standard store together. Run the checks before porting local changes. Never overwrite an edited source tree by unzipping a kit on top of it.

The [benchmark](../compare/README.md) builds its own temporary paired workspaces and tests the two native trials with `--check`. Its comparison directory is a fixture for the runner, outside the default application workspace. The agent entry points are in sources/.agents/skills, with full [Love Ways](../../skills/love-ways/SKILL.md) and [Agent Wayz](../../skills/agent-wayz/SKILL.md) guides in sources/skills.
