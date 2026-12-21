# Genius Captions

Turn a word-timed transcript into short captions for vertical video. Preview the active word in a browser or export a plain SRT file for your editor. The tool runs locally with no dependencies, accounts or API keys.

## Create subtitles

With Node.js 18 or newer, run these commands from this directory.

```sh
node cli.mjs example.json > captions.srt
node --test
```

The example starts with this cue.

```srt
1
00:00:00,000 --> 00:00:01,300
Watch the sky.
```

## Preview on your computer

Run `python3 -m http.server 8000 --bind 127.0.0.1` from this folder, then open [the demo](http://127.0.0.1:8000/demo.html). On Windows, use `py -m http.server 8000 --bind 127.0.0.1`. Press Play or drag the time slider. Choose Open JSON to load your own transcript. Save SRT downloads the grouped text and timing.

The preview is silent. The highlight is available in the JavaScript player. Standard SRT exports contain one text block per cue.

## Bring your own words

Use UTF-8 JSON with a top-level array or a `words` array. The tool expects existing timestamps in seconds. It does not transcribe audio.

```json
[
  {"text":"Watch", "start":0, "end":0.45, "line":0},
  {"text":"the", "start":0.45, "end":0.7, "line":0},
  {"text":"sky.", "start":0.7, "end":1.3, "line":0}
]
```

- Supply words in time order. Each end must follow its start, without overlap, after rounding to milliseconds.
- Optional `raw` overrides `text` to preserve original punctuation. A change in the optional `line` value starts a new cue.
- By default a cue holds up to three words and 16 Unicode code points including spaces. A single longer word stays intact.
- Punctuation such as a comma or period ends the current cue. A pause longer than 0.4 seconds starts a new one.

## Use in a renderer

```js
import { groupWords, captionAt, toSrt } from './captions.mjs'

const cues = groupWords([
  { text: 'Lift', start: 0, end: 0.4 },
  { text: 'off!', start: 0.4, end: 1 }
], { maxWords: 2, maxChars: 20, maxGap: 0.3 })

const state = captionAt(cues, 0.6)
console.log(state.cue.text, state.active) // Lift off! 1
console.log(toSrt(cues))
```

Group once, then call `captionAt(cues, seconds)` for each frame. It returns `null` outside a cue. Inside a cue, `active` is the zero-based word index or `-1` during a short gap. Each interval includes its start and excludes its end. Use `textContent` when displaying transcript text in a browser.

## Contributing

For a timing bug, please include a short fictional JSON example, the expected cues and the actual output. Keep private recordings and transcripts out of issue reports. Run `node --test` before submitting changes.

## License

[ISC](LICENSE)
