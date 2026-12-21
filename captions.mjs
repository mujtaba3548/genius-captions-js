// Inputs use seconds. Timings are rounded to the nearest millisecond.
function milliseconds(seconds) {
  const ms = Math.round(seconds * 1000)
  if (!Number.isFinite(seconds) || seconds < 0 || !Number.isSafeInteger(ms)) {
    throw new RangeError('Expected a non-negative time in seconds')
  }
  return ms
}

export function groupWords(words, { maxWords = 3, maxChars = 16, maxGap = 0.4 } = {}) {
  if (!Array.isArray(words)) throw new TypeError('Expected an array of timed words')
  if (![maxWords, maxChars].every(n => Number.isSafeInteger(n) && n > 0)) {
    throw new RangeError('maxWords and maxChars must be positive integers')
  }
  const gap = milliseconds(maxGap)
  const cues = []
  let previousEnd = 0
  let previousLine
  let current
  for (const [i, word] of words.entries()) {
    const raw = word?.raw ?? word?.text
    if (typeof raw !== 'string' || !raw.trim()) throw new TypeError('Missing text at word ' + i)
    const text = raw.trim().replace(/\s+/gu, ' ')
    const start = milliseconds(word.start)
    const end = milliseconds(word.end)
    if (end <= start || start < previousEnd) {
      throw new RangeError('Overlapping, unsorted or empty timing at word ' + i)
    }
    const joined = current ? current.text + ' ' + text : text
    if (!current || word.line !== previousLine || current.words.length >= maxWords ||
        start - previousEnd > gap || Array.from(joined).length > maxChars) {
      current = { start: start / 1000, end: end / 1000, text, words: [] }
      cues.push(current)
    } else {
      current.text = joined
      current.end = end / 1000
    }
    current.words.push({ text, start: start / 1000, end: end / 1000 })
    previousLine = word.line
    previousEnd = end
    if (/[.?!,;:…。！？،؟]["'»”’)]*$/u.test(text)) current = null
  }
  return cues
}

// Intervals include their start and exclude their end. Seeking works in either direction.
export function captionAt(cues, seconds) {
  if (!Number.isFinite(seconds)) throw new TypeError('Expected a time in seconds')
  let lo = 0
  let hi = cues.length
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2)
    if (cues[mid].start <= seconds) lo = mid + 1
    else hi = mid
  }
  const cue = cues[lo - 1]
  if (!cue || seconds >= cue.end) return null
  const active = cue.words.findIndex(w => w.start <= seconds && seconds < w.end)
  return { cue, active }
}

function timestamp(seconds) {
  const t = milliseconds(seconds)
  const pad = (n, width = 2) => String(n).padStart(width, '0')
  return [Math.floor(t / 3600000), Math.floor(t / 60000) % 60,
          Math.floor(t / 1000) % 60].map(n => pad(n)).join(':') + ',' + pad(t % 1000, 3)
}

export function toSrt(cues) {
  return cues.map(({ start, end, text }, i) =>
    [i + 1, timestamp(start) + ' --> ' + timestamp(end), text, ''].join('\n')
  ).join('\n')
}
