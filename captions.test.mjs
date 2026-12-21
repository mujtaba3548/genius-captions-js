import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { groupWords, captionAt, toSrt } from './captions.mjs'

const timed = (...texts) => texts.map((text, i) => ({ text, start: i, end: i + 0.8 }))
const phrases = cues => cues.map(cue => cue.text)
const cli = file => spawnSync(process.execPath, ['cli.mjs', file], {
  cwd: new URL('.', import.meta.url), encoding: 'utf8'
})

test('empty timeline', () => {
  assert.equal(toSrt(groupWords([])), '')
  assert.equal(captionAt([], 1), null)
})
test('word count and spaces in the character budget', () => {
  assert.deepEqual(phrases(groupWords(timed('a','b','c','d'))), ['a b c','d'])
  assert.deepEqual(phrases(groupWords(timed('ab','c'), {maxChars:3})), ['ab','c'])
})
test('Unicode code points and intact long words', () => {
  assert.deepEqual(phrases(groupWords(timed('🚀','A','Vienna'), {maxChars:3})), ['🚀 A','Vienna'])
})
test('line changes and original punctuation', () => {
  const words = timed('Wir','gehen','jetzt','Los')
  words[0].line = 0
  words[1].raw = 'gehen!'
  assert.deepEqual(phrases(groupWords(words)), ['Wir','gehen!','jetzt Los'])
})
test('Arabic punctuation', () => {
  assert.deepEqual(phrases(groupWords(timed('كيف','حالك؟','بخير'))), ['كيف حالك؟','بخير'])
})
test('break only above the allowed gap', () => {
  assert.equal(groupWords(timed('a','b'), {maxGap:0.2}).length, 1)
  assert.equal(groupWords(timed('a','b'), {maxGap:0.19}).length, 2)
})
test('highlighting, silence, reverse seeking and exact ends', () => {
  const c = groupWords(timed('a','b','c','d'))
  assert.equal(captionAt(c, 3.8), null)
  assert.equal(captionAt(c, 3).cue.text, 'd')
  assert.equal(captionAt(c, 2.8), null)
  assert.equal(captionAt(c, 1).active, 1)
  assert.equal(captionAt(c, 0.8).active, -1)
  assert.equal(captionAt(c, 0).active, 0)
  assert.equal(captionAt(c, -1), null)
})
test('SRT timestamps carry into the next hour and blank lines are framed', () => {
  const c = groupWords([{text:'A.\n',start:3599.9999,end:3601},{text:'B',start:3601,end:3602}])
  assert.equal(toSrt(c),'1\n01:00:00,000 --> 01:00:01,000\nA.\n\n2\n01:00:01,000 --> 01:00:02,000\nB\n')
})
test('reject invalid words and timings', () => {
  for (const word of [null, {text:' '}, ...[-1,NaN,Infinity,'0',1,0.99999].map(start => ({text:'x',start,end:1}))]) {
    assert.throws(() => groupWords([word]))
  }
  assert.throws(() => groupWords([...timed('one'), ...timed('two')]), /Overlapping/)
})
test('reject invalid options', () => {
  for (const options of [{maxWords:0},{maxChars:1.5},{maxGap:-1}]) {
    assert.throws(() => groupWords([], options))
  }
})
test('CLI emits only subtitles on stdout', () => {
  const out = cli('example.json')
  assert.equal(out.status, 0)
  assert.equal(out.stderr, '')
  assert.match(out.stdout, /^1\n00:00:00,000 --> 00:00:01,300\nWatch the sky\./)
  assert.match(out.stdout, /Lift off!\n$/)
})
test('CLI rejects a missing words array', () => {
  const out = cli('package.json')
  assert.equal(out.status, 1)
  assert.equal(out.stdout, '')
  assert.match(out.stderr, /array/)
})
