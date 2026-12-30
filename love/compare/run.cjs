// Node is the portable process host and independent judge. Both measured
// workloads and the monotonic timers live in the native trial executable.
'use strict'
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const { createHash } = require('node:crypto')
const { spawnSync } = require('node:child_process')
const { parseArgs } = require('node:util')
const assert = require('node:assert/strict')

const protocol = {
  warmups: 3, pairs: 30, orderSeed: 4242, bootstrapSeed: 911, resamples: 10000,
  build: ['build', 'trial.main', '--release', '-o', process.platform === 'win32' ? 'trial-run.exe' : 'trial-run'],
  ratio: 'Blood ns / Love ns, median of paired ratios, percentile bootstrap 95% interval',
  scope: 'Local native runtime only. Each process runs graph then roads. Excludes build, startup and printing.'
}
const digest = data => createHash('sha256').update(data).digest('hex')
const hashFile = file => digest(fs.readFileSync(file))

function inputs(check = false) {
  const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8').replaceAll('\r\n', '\n')
  const stripExport = (text, symbol) => {
    const annotation = '@export("' + symbol + '")\n'
    assert.equal(text.split(annotation).length, 2, 'Expected one export for ' + symbol)
    return text.replace(annotation, '')
  }
  const stock = read('measurements/stock.blood')
  const love = read('probe/entry.blood')
  // Fail on drift outside the five expressions under comparison.
  assert.equal(love
    .replace('bind xo.display(render)', 'xo.bind("display", render)')
    .replace('derive xo.total(', 'xo.derive("total", ')
    .replace('watch xo.total -> xo.display', 'xo.watch("total", "display")')
    .replace('put xo.input(q)', 'xo.put("input", q)')
    .replace('read xo.view', 'xo.read("view")'), stock, 'XO and stock graph trials have diverged')
  const common = {
    'workspace.blood': 'Workspace { members: ["core", "probe", "drive", "trial"] }\n',
    'drive/roads.blood': stripExport(read('drive/roads.blood'), 'wayz_roads'),
    'trial/package.blood': read('compare/package.blood'),
    'trial/trial.blood': read('compare/trial.blood')
  }
  for (const file of ['core/package', 'core/graph', 'core/orders', 'core/releases', 'drive/package', 'probe/package']) {
    common[file + '.blood'] = read(file + '.blood')
  }
  if (check) common['trial/trial_tests.blood'] = read('compare/trial_tests.blood')
  const project = source => ({ ...common, 'probe/entry.blood': stripExport(source, 'love_run') })
  return { love: project(love), blood: project(stock) }
}

// Independent arithmetic expectations, with no calls to either compiler.
function expected() {
  let graph = 0, roads = 0
  for (let i = 0; i < 8192; i++) graph += 3 * (i % 997 + 1)
  for (let k = 64; k < 96; k++) {
    const n = 3 * k + 1
    roads += n * n // sole destination
    for (let j = 1; j <= k; j++) {
      const join = j * 3
      roads += (join * 2 - 1) * (2 * j - 1) + (join + 1) * (2 * j)
      // Four visible dependencies (3) and one hidden (1) per diamond.
      const hidden = join * n + join - 2
      roads += hidden + 3 * (4 * hidden - 3 * n + 3)
    }
  }
  return { graph, roads }
}

function parseOutput(text) {
  const fields = /^(\d+) (\d+) (\d+) (\d+)\r?\n$/.exec(text)
  assert(fields, 'Expected two checksum/time pairs')
  const [graph, graphNs, roads, roadsNs] = fields.slice(1).map(Number)
  assert.deepEqual({ graph, roads }, expected(), 'Native trial returned incorrect results')
  assert([graphNs, roadsNs].every(ns => Number.isSafeInteger(ns) && ns > 0), 'Invalid clock reading')
  return { graphNs, roadsNs }
}

function randomIndex(seed) {
  return n => {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return Math.floor((seed >>> 0) / 4294967296 * n)
  }
}
function order() {
  const rand = randomIndex(protocol.orderSeed)
  const first = Array.from({ length: protocol.pairs }, (_, i) => i % 2 ? 'love' : 'blood')
  for (let i = first.length - 1; i > 0; i--) {
    const j = rand(i + 1)
    ;[first[i], first[j]] = [first[j], first[i]]
  }
  return first
}
const numeric = (a, b) => a - b
function median(values) {
  const sorted = [...values].sort(numeric)
  return (sorted[(sorted.length - 1) >> 1] + sorted[sorted.length >> 1]) / 2
}
function summary(rows, field) {
  assert.equal(rows.length, protocol.pairs)
  const love = rows.map(row => row.love[field])
  const blood = rows.map(row => row.blood[field])
  const ratios = blood.map((ns, i) => ns / love[i])
  const rand = randomIndex(protocol.bootstrapSeed)
  const samples = Array.from({ length: protocol.resamples },
    () => median(ratios.map(() => ratios[rand(ratios.length)]))).sort(numeric)
  return { loveMedianNs: median(love), bloodMedianNs: median(blood), medianRatio: median(ratios),
    interval95: [samples[249], samples[9749]] }
}

function command(file, args, context) {
  const run = spawnSync(file, args, { ...context, encoding: 'utf8', timeout: 300000, windowsHide: true })
  if (run.error) throw run.error
  if (run.status !== 0) throw Error([path.basename(file), run.signal || run.status, run.stderr, run.stdout].join(' '))
  return run.stdout
}

// Release builds embed a different image ID for each compiler. Compare only
// the language version and full store vintage from the machine-readable CLI.
function compilerVersion(text) {
  const info = JSON.parse(text)
  assert.equal(info.ok, true, 'Compiler did not report a valid version')
  assert.match(info.version, /^\d+\.\d+\.\d+$/, 'Invalid compiler release')
  assert.match(info.store_vintage, /^[0-9a-f]{64}$/, 'Invalid store vintage')
  return { release: info.version, storeVintage: info.store_vintage }
}

function options(args) {
  const keys = ['love', 'love-std', 'blood', 'blood-std', 'out']
  const fields = Object.fromEntries(keys.map(k => [k, { type: 'string' }]))
  const { values } = parseArgs({ args, options: { ...fields, check: { type: 'boolean' } } })
  for (const key of keys) {
    assert(values[key], 'Required options: ' + keys.map(k => '--' + k + ' PATH').join(' '))
    values[key] = path.resolve(values[key])
  }
  return values
}

function run(config, root, report) {
  const hashes = { love: hashFile(config.love), blood: hashFile(config.blood) }
  assert.notEqual(hashes.love, hashes.blood, 'Expected two distinct compiler binaries')
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^BLOOD_/i.test(k)))
  const settings = { BLOOD_JOBS: '2' }
  if (process.arch === 'x64') settings.BLOOD_CPU = 'x86-64'
  if (process.env.BLOOD_WIN_DIRECT_LLD === '1') settings.BLOOD_WIN_DIRECT_LLD = '1'
  if (process.env.BLOOD_CC) env.BLOOD_CC = process.env.BLOOD_CC
  Object.assign(env, settings)
  report.environment = { os: os.platform(), release: os.release(), arch: os.arch(), cpu: os.cpus()[0]?.model,
    node: process.version, settings, clang: command(env.BLOOD_CC || 'clang', ['--version'], { env, cwd: root }).split(/\r?\n/)[0] }
  report.expected = expected()
  const sources = inputs(config.check)
  const programs = {}
  report.builds = {}
  for (const key of ['love', 'blood']) {
    const cwd = path.join(root, key, 'project')
    const store = config[key + '-std']
    const context = { cwd, env: { ...env, BLOOD_STD_STORE: store,
      BLOOD_DB: path.join(root, key, 'db'), BLOOD_CACHE_DIR: path.join(root, key, 'cache') } }
    const files = {}
    for (const [file, text] of Object.entries(sources[key])) {
      const dest = path.join(cwd, file)
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      fs.writeFileSync(dest, text)
      files[file] = digest(text)
    }
    const build = report.builds[key] = { compilerSha256: hashes[key], sysrootSha256: hashFile(path.join(store, 'sysroot.k2')),
      version: command(config[key], ['--version'], context).trim(), sourcesSha256: files }
    build.compatibility = compilerVersion(command(config[key], ['--version', '--json'], context))
    if (key === 'blood') assert.deepEqual(build.compatibility, report.builds.love.compatibility,
      'Expected matching compiler versions and store vintages')
    console.log('Building', key, build.compilerSha256)
    if (config.check) {
      for (const verb of ['check', 'lint', 'test']) command(config[key], [verb, 'trial/'], context)
      build.checks = 'passed'
    }
    command(config[key], protocol.build, context)
    const executable = path.join(cwd, protocol.build.at(-1))
    build.executableSha256 = hashFile(executable)
    programs[key] = () => parseOutput(command(executable, [], { env, cwd }))
  }
  report.identicalExecutables = report.builds.love.executableSha256 === report.builds.blood.executableSha256
  report.warmups = []
  report.pairs = []
  const pair = (list, first) => {
    const row = { first }
    list.push(row)
    row[first] = programs[first]()
    const second = first === 'love' ? 'blood' : 'love'
    row[second] = programs[second]()
  }
  if (process.platform !== 'win32') report.environment.loadAverage = os.loadavg()
  for (let i = 0; i < protocol.warmups; i++) pair(report.warmups, i % 2 ? 'blood' : 'love')
  for (const first of order()) pair(report.pairs, first)
  report.summary = { graph: summary(report.pairs, 'graphNs'), roads: summary(report.pairs, 'roadsNs') }
  report.interpretation = report.identicalExecutables
    ? 'Byte-identical executables. Timing variation is noise.'
    : 'Exploratory local results. Binary differences may be metadata. No general speed claim.'
}

function main(args) {
  const config = options(args)
  const fd = fs.openSync(config.out, 'wx', 0o600)
  const report = { schema_version: 1, started: new Date().toISOString(), protocol, status: 'failed' }
  let root
  try {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'love-trial-'))
    run(config, root, report)
    report.status = 'complete'
    console.log(report.summary, report.interpretation)
  } catch (error) {
    report.error = error.message
    throw error
  } finally {
    try { fs.writeFileSync(fd, JSON.stringify(report, null, 2) + '\n') }
    finally {
      fs.closeSync(fd)
      if (root) fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 })
    }
  }
}

if (require.main === module) {
  try { main(process.argv.slice(2)) }
  catch (error) { console.error(error.message); process.exitCode = 1 }
}
module.exports = { inputs, expected, parseOutput, order, summary, compilerVersion, main }
