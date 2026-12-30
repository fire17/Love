'use strict'
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { inputs, expected, parseOutput, order, summary, compilerVersion, main } = require('./run.cjs')

test('both projects are equivalent outside the contextual XO probe', () => {
  const { blood, love } = inputs(true)
  assert.deepEqual(Object.keys(love), Object.keys(blood))
  assert.deepEqual(Object.keys(love).filter(k => love[k] !== blood[k]), ['probe/entry.blood'])
  assert.match(love['probe/entry.blood'], /watch xo\.total -> xo\.display/)
  assert.match(blood['probe/entry.blood'], /xo\.watch\("total", "display"\)/)
  assert.match(love['trial/trial_tests.blood'], /assert route\(0\)/)
})

test('accepts the known graph and routing answers on both line endings', () => {
  assert.deepEqual(expected(), { graph: 12010380, roads: 1096619048 })
  for (const eol of ['\n', '\r\n']) assert.deepEqual(parseOutput('12010380 3 1096619048 4' + eol), { graphNs: 3, roadsNs: 4 })
})

test('rejects partial output, a wrong answer, invalid times and stray text', () => {
  for (const sample of ['12010380 3', '12010380 3 1096619049 4', '0 3 1096619048 4',
    '12010380 3 1096619048 0', '12010380 -1 1096619048 4', '12010380 9007199254740992 1096619048 4',
    '12010380 3 1096619048 4\nnoise']) assert.throws(() => parseOutput(sample + '\n'))
})

test('the two run orders are balanced and repeatable', () => {
  assert.deepEqual(order(), order())
  for (const key of ['love', 'blood']) assert.equal(order().filter(k => k === key).length, 15)
  assert.equal(order().length, 30)
})

test('ratios are paired even when process times vary, incomplete runs fail', () => {
  const data = order().map((first, i) => ({ first, love: { ns: i + 1 }, blood: { ns: 2 * (i + 1) } }))
  assert.deepEqual(summary(data, 'ns'), { loveMedianNs: 15.5, bloodMedianNs: 31, medianRatio: 2, interval95: [2, 2] })
  assert.throws(() => summary(data.slice(1), 'ns'))
})

test('a duplicate compiler fails and preserves the error report on retry', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'trial host '))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  const file = path.join(root, 'result.json')
  const args = ['--love', __filename, '--blood', __filename, '--love-std', root, '--blood-std', root, '--out', file]
  assert.throws(() => main(args), /distinct compiler/)
  const failed = fs.readFileSync(file, 'utf8')
  assert.equal(JSON.parse(failed).status, 'failed')
  assert.throws(() => main(args), /EEXIST/)
  assert.equal(fs.readFileSync(file, 'utf8'), failed)
})

test('optimized builds can differ by image ID while sharing the same release and vintage', () => {
  const info = { ok: true, version: '0.0.26', store_vintage: '3f21228b' + '0'.repeat(56), compiler: '' }
  const read = changes => compilerVersion(JSON.stringify({ ...info, ...changes }))
  const love = read({ compiler: '1c824a98' + 'a'.repeat(56) })
  assert.deepEqual(love, read({ compiler: 'b'.repeat(64) }))
  assert.deepEqual(love, read({}))
  assert.notDeepEqual(love, read({ version: '0.0.27' }))
  assert.notDeepEqual(love, read({ store_vintage: '3f21228b' + 'c'.repeat(56) }))
  for (const bad of [{ ok: false }, { version: '' }, { store_vintage: '3f21228b' }, { store_vintage: null }]) {
    assert.throws(() => read(bad))
  }
  assert.throws(() => compilerVersion('invalid'))
})
