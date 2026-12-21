import { readFile } from 'node:fs/promises'
import { groupWords, toSrt } from './captions.mjs'

const [, , file, ...extra] = process.argv
if (!file || extra.length || file === '--help') {
  console.error('Usage: node cli.mjs timeline.json > captions.srt')
  process.exitCode = file === '--help' ? 0 : 2
} else {
  try {
    const data = JSON.parse(await readFile(file, 'utf8'))
    const words = Array.isArray(data) ? data : data?.words
    process.stdout.write(toSrt(groupWords(words)))
  } catch (error) {
    console.error('Cannot create captions:', error.message)
    process.exitCode = 1
  }
}
