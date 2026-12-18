<!-- webwriter:metadata:start -->
# Music Score (`@webwriter/music-score@1.3.0`)
[License: MIT](LICENSE) · Version 1.3.0 · `npm install @webwriter/music-score`

Import, edit, and play scores in a WebWriter document.
<!-- webwriter:metadata:end -->

<!-- webwriter:manual:start -->
## Authoring guide

Set `no-reader-editing` for a reference score that must stay as written; leave it off when learners should complete or vary the music. Import a long or complex score from a MusicXML file in WebWriter instead of writing it by hand.

### Writing MusicXML

The score lives in a JSON script with `slot="data"` and `data-music-score`. Give its `musicXML` field one complete `<score-partwise version="4.0">` document. Use `JSON.stringify({ musicXML })` and escape `<` as `\u003c` in the serialized text before embedding it in HTML. The XML declaration and `<!DOCTYPE>` are optional. Older raw XML and alphaTab JSON scores stay in their original format until the first edit.

The widget reads the following MusicXML features through alphaTab and writes them back in its own form.

- **Titles:** `<work><work-title>`, a `<credit>` with `<credit-type>subtitle</credit-type>` and `<credit-words>`, and `<identification><creator type="composer">`.
- **Parts:** one `<score-part>` per instrument. Its sound needs a `<score-instrument id="P1-I1">` and a `<midi-instrument id="P1-I1">` with `<midi-program>`, counted from 1 (1 piano, 25 nylon guitar, 26 steel guitar, 41 violin, 74 flute, 75 recorder). Without the `<score-instrument>`, the part plays piano.
- **Measures:** `<duration>` counts `<divisions>` per quarter note. The first `<attributes>` hold `<key>`, `<time>` and `<clef>`, and the notes of each voice fill their measure. A pickup is `<measure number="0" implicit="yes">` with only its notes. Tempo is a `<direction>` in the measure where it starts, with `<sound tempo="96"/>` or a `<metronome>` (`<beat-unit>quarter</beat-unit><per-minute>96</per-minute>`) or both; the metronome also prints it. A `<sound tempo>` placed directly in `<measure>` is ignored, and the score plays at 120. Repeats are `<barline>` elements with `<repeat direction="forward"/>` or `"backward"`, voltas `<ending>`.
- **Staves and voices:** a piano part has `<staves>2</staves>`, `<clef number="1">` and `<clef number="2">`, and `<staff>` on each note. Another voice follows a `<backup>` with its own `<voice>` number; `<chord/>` stacks a note on the previous one.
- **Lyrics:** one `<lyric number="1"><syllabic>single</syllabic><text>moon</text></lyric>` inside each sung `<note>`, as its last child (after `<notations>`). A word sung over several notes puts one syllable on each, `begin`, `middle`, `end`: `<syllabic>begin</syllabic><text>sun</text>` on one note, `<syllabic>end</syllabic><text>shine</text>` on the next. Write the syllables without hyphens; `begin` and `middle` draw the hyphen. `number` is the verse.
- **Dynamics:** a `<direction>` with `<dynamics><p/></dynamics>` holds until the next one. A score without any shows none.
- **Guitar:** write guitar parts an octave above sounding pitch, as guitar music is printed, with `<transpose><chromatic>0</chromatic><octave-change>-1</octave-change></transpose>`; the open low E is written E3. `type="guitar-tab"` finds strings and frets itself. For your own fingering, add `<staff-details>` with `<staff-lines>6</staff-lines>` and one `<staff-tuning line="…">` per string (line 1 the lowest), and `<technical><string>` (1 the highest) and `<fret>` to each note.
- **Drums:** a part with `<clef><sign>percussion</sign></clef>` and `<unpitched>` notes. `<display-step>` and `<display-octave>` place a note on the staff and on the drum tab's six lines: E4 or F4 kick, C5 snare, G5 hi-hat and cymbals. Its `<instrument id>` names a `<score-instrument>` whose `<midi-instrument>` has `<midi-unpitched>`, the General MIDI drum number plus 1 (36 or 37 kick, 39 snare, 43 closed hi-hat, 47 open hi-hat, 50 crash, 52 ride); the part needs no `<midi-program>`. Hits that sound together stack with `<chord/>` in one voice. `<notehead>x</notehead>` draws a cymbal head.

Chord symbols (`<harmony>`), chord diagrams (`<frame>`), grace notes, tuplets, slurs, articulations, ornaments, fermatas, hairpins, octave lines, text directions and sustain pedal marks are kept as well. Lost when the widget saves: bends, vibrato and simile marks, the album, custom bar numbers and tempo text; D.C. and D.S. al Fine or al Coda become plain D.C. and D.S.

### Editing

Select a note, rest or text and type to enter pitches (`f#4`), durations (`/8`), ties, slurs, clefs, keys, meters, tuplets, grace notes, marks, dynamics and instruments; drag a note to change its pitch. Drum notes cannot be added in the editor. When editing is available, every note, rest, beat and text is a tab stop: Enter or Space selects it, arrow keys move, and typing opens the entry field. The score prints without controls.

### License

Music Score bundles alphaTab 1.9.0 under the Mozilla Public License 2.0 (https://www.mozilla.org/MPL/2.0/); `scripts/alphatab.mjs` reproduces the changes made to that release.
<!-- webwriter:manual:end -->

<!-- webwriter:reference:start -->
## Usage
Each widget is a custom element with a script. From a CDN:

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/@webwriter/music-score/dist/widgets/webwriter-music-score.js"></script>
<webwriter-music-score></webwriter-music-score>
```

With a bundler, run `npm install @webwriter/music-score` and import `@webwriter/music-score/widgets/webwriter-music-score.js`.

## `WebwriterMusicScore` (`<webwriter-music-score>`)

Engraved sheet music that readers play back with instrument sounds and, unless `no-reader-editing` is set, edit in
place: a melody to sing or play, a passage to analyze, a guitar riff, a drum groove or a jianpu tune. It has no
answer key and publishes no value. The score is one child
`<script type="application/json" slot="data" data-music-score>` with a `musicXML` string containing the score.
Without a score the widget shows one empty 4/4 bar. `type` only changes how the same score is drawn. Authors
can replace the score by importing MusicXML (`.musicxml`, `.xml`, `.mxl`, up to 8 MiB) and export MIDI or Guitar Pro 7.

| Name (Attribute Name) | Type | Description | Default |
| :-- | :-- | :-- | :-- |
| `lang` | `string` | Language of the controls and instrument names, such as "de" or "pt-BR". Defaults to the nearest `lang` of an ancestor; the score content itself is not translated. | - |
| `type` | `"standard" \| "guitar-tab" \| "drum-tab" \| "jianpu"` | "standard" staff notation, "guitar-tab" guitar tablature instead (stored strings and frets, or found for a six-string guitar in standard tuning), "drum-tab" tablature for percussion parts, "jianpu" numbered notation. Staves that cannot be shown so stay standard, and a notice says so. | `"standard"` |
| `size` | `"compact" \| "normal" \| "spacious"` | Scale of the engraving: "compact" (70 %), "normal" (80 %, default) or "spacious" (100 %). Unknown values mean "normal". | `"normal"` |
| `no-reader-editing` | `boolean` | Present: readers can only view and play the score; only authors edit it. Absent (default): readers can also edit the notes on their page. | - |

**Data block `script[type="application/json"][slot="data"][data-music-score]`:** A MusicXML 4.0 `score-partwise` document in the `musicXML` field. Legacy raw XML, alphaTab JSON and the `data-musical-score` marker are still read. The first edit saves the new format in the same element.

<details>
<summary>JSON Schema</summary>

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://cdn.jsdelivr.net/npm/@webwriter/music-score@1/schemas/score.schema.json",
  "title": "Music Score",
  "type": "object",
  "required": [
    "musicXML"
  ],
  "properties": {
    "musicXML": {
      "type": "string",
      "contentMediaType": "application/vnd.recordare.musicxml+xml",
      "description": "A complete MusicXML 4.0 score-partwise document."
    }
  }
}
```

</details>

**Data block `script[type="application/json"][slot="data"][data-music-score-labels]`:** Translations of the title, subtitle, composer and part names of an inserted example, used by the snippets only. Removed on the first edit; leave it out of new content.

<details>
<summary>JSON Schema</summary>

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://cdn.jsdelivr.net/npm/@webwriter/music-score@1/schemas/score-labels.schema.json",
  "title": "Music Score example labels",
  "description": "Translations of the visible labels of an inserted example score. Each label in `labels` replaces the score's own text only while that text still equals the label in `source`. The widget removes this block when the score is first edited, after keeping the shown labels in the score.",
  "type": "object",
  "properties": {
    "source": {
      "$ref": "#/$defs/labels",
      "description": "The labels as the score itself writes them."
    },
    "labels": {
      "$ref": "#/$defs/labels",
      "description": "The labels to show instead, usually in the document's language."
    }
  },
  "$defs": {
    "labels": {
      "type": "object",
      "properties": {
        "title": {
          "type": "string",
          "description": "The title of the score (MusicXML work-title)."
        },
        "subTitle": {
          "type": "string",
          "description": "The subtitle of the score (MusicXML credit of type subtitle)."
        },
        "artist": {
          "type": "string",
          "description": "The composer (MusicXML creator of type composer)."
        },
        "tracks": {
          "type": "array",
          "description": "The parts of the score, in the order of the MusicXML part-list.",
          "items": {
            "type": "object",
            "properties": {
              "name": {
                "type": "string",
                "description": "The name of the part (MusicXML part-name)."
              },
              "shortName": {
                "type": "string",
                "description": "The abbreviated name of the part (MusicXML part-abbreviation)."
              }
            }
          }
        }
      }
    }
  }
}
```

</details>

**Properties:**
- `options`: The drawer combines notation, size and reader editing with MusicXML import and MIDI and Guitar Pro 7 exports.
- `allowReaderEditing`: Whether readers can edit this score (default true). The inverse of the `no-reader-editing` attribute, which setting it toggles.
- `type`: The notation in effect: the `type` attribute when it is a known value, otherwise "standard". Read-only: set the attribute to change it.
- `size`: The scale in effect: the `size` attribute when it is a known value, otherwise "normal". Read-only: set the attribute to change it.

**Events:**
- `optionschange`: Bubbles when the interface language changes, so that the editor reloads the localized `options`.

**CSS parts:**
- `sheet`: The paper the score is engraved on (a white sheet with black ink).
- `notice`: The status line that reports an unreadable score or a notation change.

**CSS properties:**
- `--ww-text-color`: Text color of the controls and the status line (default: inherited).
- `--ww-font-family`: Font of the controls and the status line (default: system-ui).
- `--ww-theme-accent-1`: Color of the selection, the playback cursor and the focus ring; it is drawn on white, so give it enough contrast.

**Methods:**
- `focus(options)`: Focuses the first note or beat when score editing is available, else the play button once the score is ready, else the score surface.
- `importMusicXML([file])`: Prepares the first MusicXML file (at most 8 MiB) and returns the function that replaces the score. Does nothing without score editing, or when the score changes while the file is read. Rejects and shows a notice when the file cannot be read.
- `exportMidiFile()`: Returns a MIDI file with notes, tempo, instruments and repeats, or null while no score is loaded. MIDI omits engraving, lyrics and text.
- `exportGuitarProFile()`: Returns a Guitar Pro 7 file named after the score title, or null while no score is loaded.

**Editing config:** `label: Music Score`

## Examples
Markup from the package's snippets: the most complete example of each widget variant, and one from each snippet. `…` marks a data URL shortened to its media type. Copy the structure and attribute encoding, then replace the content.

<details>
<summary>Practice phrase: <code>&lt;webwriter-music-score&gt;</code></summary>

```html
<webwriter-music-score>
  <script type="application/json" slot="data" data-music-score="">{"musicXML":"\u003c!DOCTYPE score-partwise PUBLIC \"-//Recordare//DTD MusicXML 4.0 Partwise//EN\" \"http://www.musicxml.org/dtds/partwise.dtd\">\n\u003cscore-partwise version=\"4.0\">\n  \u003cwork>\u003cwork-title>Practice phrase\u003c/work-title>\u003c/work>\n  \u003cpart-list>\n    \u003cscore-part id=\"P1\">\u003cpart-name>Piano\u003c/part-name>\u003cpart-abbreviation>Piano\u003c/part-abbreviation>\u003cscore-instrument id=\"P1-I1\">\u003cinstrument-name>Piano\u003c/instrument-name>\u003c/score-instrument>\u003cmidi-instrument id=\"P1-I1\">\u003cmidi-program>1\u003c/midi-program>\u003cvolume>93.75\u003c/volume>\u003cpan>0\u003c/pan>\u003c/midi-instrument>\u003c/score-part>\n  \u003c/part-list>\n  \u003cpart id=\"P1\">\n    \u003cmeasure number=\"1\">\n      \u003cbarline location=\"left\">\u003crepeat direction=\"forward\"/>\u003c/barline>\n      \u003cattributes>\u003cdivisions>1\u003c/divisions>\u003ckey>\u003cfifths>0\u003c/fifths>\u003cmode>major\u003c/mode>\u003c/key>\u003ctime>\u003cbeats>4\u003c/beats>\u003cbeat-type>4\u003c/beat-type>\u003c/time>\u003cclef>\u003csign>G\u003c/sign>\u003cline>2\u003c/line>\u003c/clef>\u003c/attributes>\n      \u003cdirection placement=\"above\">\u003cdirection-type>\u003cmetronome>\u003cbeat-unit>quarter\u003c/beat-unit>\u003cper-minute>112\u003c/per-minute>\u003c/metronome>\u003c/direction-type>\u003cvoice>1\u003c/voice>\u003csound tempo=\"112\"/>\u003c/direction>\n      \u003cnote>\u003cpitch>\u003cstep>C\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>quarter\u003c/type>\u003c/note>\n      \u003cnote>\u003crest/>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>quarter\u003c/type>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>E\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>quarter\u003c/type>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>G\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003ctie type=\"start\"/>\u003cvoice>1\u003c/voice>\u003ctype>quarter\u003c/type>\u003cnotations>\u003ctied type=\"start\"/>\u003c/notations>\u003c/note>\n    \u003c/measure>\n    \u003cmeasure number=\"2\">\n      \u003cnote>\u003cpitch>\u003cstep>G\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003ctie type=\"stop\"/>\u003cvoice>1\u003c/voice>\u003ctype>quarter\u003c/type>\u003cnotations>\u003ctied type=\"stop\"/>\u003c/notations>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>F\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>quarter\u003c/type>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>C\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>2\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>half\u003c/type>\u003c/note>\n      \u003cbarline location=\"right\">\u003crepeat direction=\"backward\"/>\u003c/barline>\n    \u003c/measure>\n  \u003c/part>\n\u003c/score-partwise>\n"}</script>
  <script type="application/json" slot="data" data-music-score-labels="">{"source":{"title":"Practice phrase","subTitle":"","artist":"","tracks":[{"name":"Piano","shortName":"Piano"}]},"labels":{"title":"Practice phrase","subTitle":"","artist":"","tracks":[{"name":"Piano","shortName":"Piano"}]}}</script>
</webwriter-music-score>
```

</details>

<details>
<summary>Bach · Prelude in C major: <code>&lt;webwriter-music-score&gt;</code></summary>

```html
<webwriter-music-score>
  <script type="application/json" slot="data" data-music-score="">{"musicXML":"\u003c!DOCTYPE score-partwise PUBLIC \"-//Recordare//DTD MusicXML 4.0 Partwise//EN\" \"http://www.musicxml.org/dtds/partwise.dtd\">\n\u003cscore-partwise version=\"4.0\">\n  \u003cwork>\u003cwork-title>Prelude in C major, BWV 846\u003c/work-title>\u003c/work>\n  \u003cidentification>\u003ccreator type=\"composer\">Johann Sebastian Bach\u003c/creator>\u003c/identification>\n  \u003cpart-list>\n    \u003cscore-part id=\"P1\">\u003cpart-name>Piano\u003c/part-name>\u003cpart-abbreviation>Piano\u003c/part-abbreviation>\u003cscore-instrument id=\"P1-I1\">\u003cinstrument-name>Piano\u003c/instrument-name>\u003c/score-instrument>\u003cmidi-instrument id=\"P1-I1\">\u003cmidi-program>1\u003c/midi-program>\u003cvolume>93.75\u003c/volume>\u003cpan>0\u003c/pan>\u003c/midi-instrument>\u003c/score-part>\n  \u003c/part-list>\n  \u003cpart id=\"P1\">\n    \u003cmeasure number=\"1\">\n      \u003cattributes>\u003cdivisions>4\u003c/divisions>\u003ckey>\u003cfifths>0\u003c/fifths>\u003cmode>major\u003c/mode>\u003c/key>\u003ctime>\u003cbeats>4\u003c/beats>\u003cbeat-type>4\u003c/beat-type>\u003c/time>\u003cstaves>2\u003c/staves>\u003cclef number=\"1\">\u003csign>G\u003c/sign>\u003cline>2\u003c/line>\u003c/clef>\u003cclef number=\"2\">\u003csign>F\u003c/sign>\u003cline>4\u003c/line>\u003c/clef>\u003c/attributes>\n      \u003cdirection placement=\"above\">\u003cdirection-type>\u003cmetronome>\u003cbeat-unit>quarter\u003c/beat-unit>\u003cper-minute>60\u003c/per-minute>\u003c/metronome>\u003c/direction-type>\u003cvoice>1\u003c/voice>\u003cstaff>1\u003c/staff>\u003csound tempo=\"60\"/>\u003c/direction>\n      \u003cnote>\u003crest/>\u003cduration>2\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>eighth\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>G\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>C\u003c/step>\u003coctave>5\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>E\u003c/step>\u003coctave>5\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>G\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>C\u003c/step>\u003coctave>5\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>E\u003c/step>\u003coctave>5\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003crest/>\u003cduration>2\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>eighth\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>G\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>C\u003c/step>\u003coctave>5\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>E\u003c/step>\u003coctave>5\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>G\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>C\u003c/step>\u003coctave>5\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>E\u003c/step>\u003coctave>5\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cbackup>\u003cduration>16\u003c/duration>\u003c/backup>\n      \u003cnote>\u003crest/>\u003cduration>1\u003c/duration>\u003cvoice>5\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>2\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>E\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>3\u003c/duration>\u003ctie type=\"start\"/>\u003cvoice>5\u003c/voice>\u003ctype>eighth\u003c/type>\u003cdot/>\u003cstem>up\u003c/stem>\u003cstaff>2\u003c/staff>\u003cnotations>\u003ctied type=\"start\"/>\u003c/notations>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>E\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>4\u003c/duration>\u003ctie type=\"stop\"/>\u003cvoice>5\u003c/voice>\u003ctype>quarter\u003c/type>\u003cstem>up\u003c/stem>\u003cstaff>2\u003c/staff>\u003cnotations>\u003ctied type=\"stop\"/>\u003c/notations>\u003c/note>\n      \u003cnote>\u003crest/>\u003cduration>1\u003c/duration>\u003cvoice>5\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>2\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>E\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>3\u003c/duration>\u003ctie type=\"start\"/>\u003cvoice>5\u003c/voice>\u003ctype>eighth\u003c/type>\u003cdot/>\u003cstem>up\u003c/stem>\u003cstaff>2\u003c/staff>\u003cnotations>\u003ctied type=\"start\"/>\u003c/notations>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>E\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>4\u003c/duration>\u003ctie type=\"stop\"/>\u003cvoice>5\u003c/voice>\u003ctype>quarter\u003c/type>\u003cstem>up\u003c/stem>\u003cstaff>2\u003c/staff>\u003cnotations>\u003ctied type=\"stop\"/>\u003c/notations>\u003c/note>\n      \u003cbackup>\u003cduration>16\u003c/duration>\u003c/backup>\n      \u003cnote>\u003cpitch>\u003cstep>C\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>8\u003c/duration>\u003cvoice>6\u003c/voice>\u003ctype>half\u003c/type>\u003cstem>down\u003c/stem>\u003cstaff>2\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>C\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>8\u003c/duration>\u003cvoice>6\u003c/voice>\u003ctype>half\u003c/type>\u003cstem>down\u003c/stem>\u003cstaff>2\u003c/staff>\u003c/note>\n    \u003c/measure>\n    \u003cmeasure number=\"2\">\n      \u003cnote>\u003crest/>\u003cduration>2\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>eighth\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>A\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>D\u003c/step>\u003coctave>5\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>F\u003c/step>\u003coctave>5\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>A\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>D\u003c/step>\u003coctave>5\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>F\u003c/step>\u003coctave>5\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003crest/>\u003cduration>2\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>eighth\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>A\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>D\u003c/step>\u003coctave>5\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>F\u003c/step>\u003coctave>5\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>A\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>D\u003c/step>\u003coctave>5\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>F\u003c/step>\u003coctave>5\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>1\u003c/staff>\u003c/note>\n      \u003cbackup>\u003cduration>16\u003c/duration>\u003c/backup>\n      \u003cnote>\u003crest/>\u003cduration>1\u003c/duration>\u003cvoice>5\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>2\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>D\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>3\u003c/duration>\u003ctie type=\"start\"/>\u003cvoice>5\u003c/voice>\u003ctype>eighth\u003c/type>\u003cdot/>\u003cstem>up\u003c/stem>\u003cstaff>2\u003c/staff>\u003cnotations>\u003ctied type=\"start\"/>\u003c/notations>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>D\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>4\u003c/duration>\u003ctie type=\"stop\"/>\u003cvoice>5\u003c/voice>\u003ctype>quarter\u003c/type>\u003cstem>up\u003c/stem>\u003cstaff>2\u003c/staff>\u003cnotations>\u003ctied type=\"stop\"/>\u003c/notations>\u003c/note>\n      \u003cnote>\u003crest/>\u003cduration>1\u003c/duration>\u003cvoice>5\u003c/voice>\u003ctype>16th\u003c/type>\u003cstaff>2\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>D\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>3\u003c/duration>\u003ctie type=\"start\"/>\u003cvoice>5\u003c/voice>\u003ctype>eighth\u003c/type>\u003cdot/>\u003cstem>up\u003c/stem>\u003cstaff>2\u003c/staff>\u003cnotations>\u003ctied type=\"start\"/>\u003c/notations>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>D\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>4\u003c/duration>\u003ctie type=\"stop\"/>\u003cvoice>5\u003c/voice>\u003ctype>quarter\u003c/type>\u003cstem>up\u003c/stem>\u003cstaff>2\u003c/staff>\u003cnotations>\u003ctied type=\"stop\"/>\u003c/notations>\u003c/note>\n      \u003cbackup>\u003cduration>16\u003c/duration>\u003c/backup>\n      \u003cnote>\u003cpitch>\u003cstep>C\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>8\u003c/duration>\u003cvoice>6\u003c/voice>\u003ctype>half\u003c/type>\u003cstem>down\u003c/stem>\u003cstaff>2\u003c/staff>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>C\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>8\u003c/duration>\u003cvoice>6\u003c/voice>\u003ctype>half\u003c/type>\u003cstem>down\u003c/stem>\u003cstaff>2\u003c/staff>\u003c/note>\n      \u003cbarline location=\"right\">\u003cbar-style>light-heavy\u003c/bar-style>\u003c/barline>\n    \u003c/measure>\n  \u003c/part>\n\u003c/score-partwise>\n"}</script>
  <script type="application/json" slot="data" data-music-score-labels="">{"source":{"title":"Prelude in C major, BWV 846","subTitle":"","artist":"Johann Sebastian Bach","tracks":[{"name":"Piano","shortName":"Piano"}]},"labels":{"title":"Prelude in C major, BWV 846","subTitle":"","artist":"Johann Sebastian Bach","tracks":[{"name":"Piano","shortName":"Piano"}]}}</script>
</webwriter-music-score>
```

</details>

<details>
<summary>Guitar tab: <code>&lt;webwriter-music-score type="guitar-tab"&gt;</code></summary>

```html
<webwriter-music-score type="guitar-tab">
  <script type="application/json" slot="data" data-music-score="">{"musicXML":"\u003c!DOCTYPE score-partwise PUBLIC \"-//Recordare//DTD MusicXML 4.0 Partwise//EN\" \"http://www.musicxml.org/dtds/partwise.dtd\">\n\u003cscore-partwise version=\"4.0\">\n  \u003cwork>\u003cwork-title>Guitar phrase\u003c/work-title>\u003c/work>\n  \u003cpart-list>\n    \u003cscore-part id=\"P1\">\u003cpart-name>Guitar\u003c/part-name>\u003cpart-abbreviation>Guitar\u003c/part-abbreviation>\u003cscore-instrument id=\"P1-I1\">\u003cinstrument-name>Guitar\u003c/instrument-name>\u003c/score-instrument>\u003cmidi-instrument id=\"P1-I1\">\u003cmidi-program>26\u003c/midi-program>\u003cvolume>93.75\u003c/volume>\u003cpan>0\u003c/pan>\u003c/midi-instrument>\u003c/score-part>\n  \u003c/part-list>\n  \u003cpart id=\"P1\">\n    \u003cmeasure number=\"1\">\n      \u003cattributes>\u003cdivisions>1\u003c/divisions>\u003ckey>\u003cfifths>0\u003c/fifths>\u003cmode>major\u003c/mode>\u003c/key>\u003ctime>\u003cbeats>4\u003c/beats>\u003cbeat-type>4\u003c/beat-type>\u003c/time>\u003cclef>\u003csign>G\u003c/sign>\u003cline>2\u003c/line>\u003c/clef>\u003cstaff-details>\u003cstaff-lines>6\u003c/staff-lines>\u003cstaff-tuning line=\"6\">\u003ctuning-step>E\u003c/tuning-step>\u003ctuning-octave>4\u003c/tuning-octave>\u003c/staff-tuning>\u003cstaff-tuning line=\"5\">\u003ctuning-step>B\u003c/tuning-step>\u003ctuning-octave>3\u003c/tuning-octave>\u003c/staff-tuning>\u003cstaff-tuning line=\"4\">\u003ctuning-step>G\u003c/tuning-step>\u003ctuning-octave>3\u003c/tuning-octave>\u003c/staff-tuning>\u003cstaff-tuning line=\"3\">\u003ctuning-step>D\u003c/tuning-step>\u003ctuning-octave>3\u003c/tuning-octave>\u003c/staff-tuning>\u003cstaff-tuning line=\"2\">\u003ctuning-step>A\u003c/tuning-step>\u003ctuning-octave>2\u003c/tuning-octave>\u003c/staff-tuning>\u003cstaff-tuning line=\"1\">\u003ctuning-step>E\u003c/tuning-step>\u003ctuning-octave>2\u003c/tuning-octave>\u003c/staff-tuning>\u003c/staff-details>\u003ctranspose>\u003cchromatic>0\u003c/chromatic>\u003coctave-change>-1\u003c/octave-change>\u003c/transpose>\u003c/attributes>\n      \u003cdirection placement=\"above\">\u003cdirection-type>\u003cmetronome print-object=\"no\">\u003cbeat-unit>quarter\u003c/beat-unit>\u003cper-minute>120\u003c/per-minute>\u003c/metronome>\u003c/direction-type>\u003cvoice>1\u003c/voice>\u003csound tempo=\"120\"/>\u003c/direction>\n      \u003cdirection placement=\"below\">\u003cdirection-type>\u003cdynamics>\u003cf/>\u003c/dynamics>\u003c/direction-type>\u003cvoice>1\u003c/voice>\u003c/direction>\n      \u003cnote>\u003cpitch>\u003cstep>E\u003c/step>\u003coctave>3\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>quarter\u003c/type>\u003cnotations>\u003ctechnical>\u003cstring>6\u003c/string>\u003cfret>0\u003c/fret>\u003c/technical>\u003c/notations>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>F\u003c/step>\u003calter>1\u003c/alter>\u003coctave>3\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>quarter\u003c/type>\u003cnotations>\u003ctechnical>\u003cstring>6\u003c/string>\u003cfret>2\u003c/fret>\u003c/technical>\u003c/notations>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>B\u003c/step>\u003coctave>3\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>quarter\u003c/type>\u003cnotations>\u003ctechnical>\u003cstring>5\u003c/string>\u003cfret>2\u003c/fret>\u003c/technical>\u003c/notations>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>D\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>quarter\u003c/type>\u003cnotations>\u003ctechnical>\u003cstring>4\u003c/string>\u003cfret>0\u003c/fret>\u003c/technical>\u003c/notations>\u003c/note>\n    \u003c/measure>\n    \u003cmeasure number=\"2\">\n      \u003cnote>\u003cpitch>\u003cstep>E\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>quarter\u003c/type>\u003cnotations>\u003ctechnical>\u003cstring>4\u003c/string>\u003cfret>2\u003c/fret>\u003c/technical>\u003c/notations>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>B\u003c/step>\u003coctave>3\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>quarter\u003c/type>\u003cnotations>\u003ctechnical>\u003cstring>5\u003c/string>\u003cfret>2\u003c/fret>\u003c/technical>\u003c/notations>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>F\u003c/step>\u003calter>1\u003c/alter>\u003coctave>3\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>quarter\u003c/type>\u003cnotations>\u003ctechnical>\u003cstring>6\u003c/string>\u003cfret>2\u003c/fret>\u003c/technical>\u003c/notations>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>E\u003c/step>\u003coctave>3\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>quarter\u003c/type>\u003cnotations>\u003ctechnical>\u003cstring>6\u003c/string>\u003cfret>0\u003c/fret>\u003c/technical>\u003c/notations>\u003c/note>\n    \u003c/measure>\n  \u003c/part>\n\u003c/score-partwise>\n"}</script>
  <script type="application/json" slot="data" data-music-score-labels="">{"source":{"title":"Guitar phrase","subTitle":"","artist":"","tracks":[{"name":"Guitar","shortName":"Guitar"}]},"labels":{"title":"Guitar phrase","subTitle":"","artist":"","tracks":[{"name":"Guitar","shortName":"Guitar"}]}}</script>
</webwriter-music-score>
```

</details>

<details>
<summary>Drum tab: <code>&lt;webwriter-music-score type="drum-tab"&gt;</code></summary>

```html
<webwriter-music-score type="drum-tab">
  <script type="application/json" slot="data" data-music-score="">{"musicXML":"\u003c!DOCTYPE score-partwise PUBLIC \"-//Recordare//DTD MusicXML 4.0 Partwise//EN\" \"http://www.musicxml.org/dtds/partwise.dtd\">\n\u003cscore-partwise version=\"4.0\">\n  \u003cwork>\u003cwork-title>Drum groove\u003c/work-title>\u003c/work>\n  \u003cpart-list>\n    \u003cscore-part id=\"P1\">\u003cpart-name>Drums\u003c/part-name>\u003cpart-abbreviation>Drums\u003c/part-abbreviation>\u003cscore-instrument id=\"P1-I1\">\u003cinstrument-name>Drums\u003c/instrument-name>\u003c/score-instrument>\u003cscore-instrument id=\"P1-X1\">\u003cinstrument-name>Acoustic Kick Drum\u003c/instrument-name>\u003c/score-instrument>\u003cscore-instrument id=\"P1-X2\">\u003cinstrument-name>Charley\u003c/instrument-name>\u003c/score-instrument>\u003cscore-instrument id=\"P1-X3\">\u003cinstrument-name>Snare\u003c/instrument-name>\u003c/score-instrument>\u003cscore-instrument id=\"P1-X4\">\u003cinstrument-name>Charley\u003c/instrument-name>\u003c/score-instrument>\u003cmidi-instrument id=\"P1-I1\">\u003cmidi-program>1\u003c/midi-program>\u003cvolume>93.75\u003c/volume>\u003cpan>0\u003c/pan>\u003c/midi-instrument>\u003cmidi-instrument id=\"P1-X1\">\u003cmidi-unpitched>36\u003c/midi-unpitched>\u003c/midi-instrument>\u003cmidi-instrument id=\"P1-X2\">\u003cmidi-unpitched>43\u003c/midi-unpitched>\u003c/midi-instrument>\u003cmidi-instrument id=\"P1-X3\">\u003cmidi-unpitched>39\u003c/midi-unpitched>\u003c/midi-instrument>\u003cmidi-instrument id=\"P1-X4\">\u003cmidi-unpitched>47\u003c/midi-unpitched>\u003c/midi-instrument>\u003c/score-part>\n  \u003c/part-list>\n  \u003cpart id=\"P1\">\n    \u003cmeasure number=\"1\">\n      \u003cattributes>\u003cdivisions>2\u003c/divisions>\u003ckey>\u003cfifths>0\u003c/fifths>\u003cmode>major\u003c/mode>\u003c/key>\u003ctime>\u003cbeats>4\u003c/beats>\u003cbeat-type>4\u003c/beat-type>\u003c/time>\u003cclef>\u003csign>percussion\u003c/sign>\u003c/clef>\u003c/attributes>\n      \u003cdirection placement=\"above\">\u003cdirection-type>\u003cmetronome print-object=\"no\">\u003cbeat-unit>quarter\u003c/beat-unit>\u003cper-minute>120\u003c/per-minute>\u003c/metronome>\u003c/direction-type>\u003cvoice>1\u003c/voice>\u003csound tempo=\"120\"/>\u003c/direction>\n      \u003cdirection placement=\"below\">\u003cdirection-type>\u003cdynamics>\u003cf/>\u003c/dynamics>\u003c/direction-type>\u003cvoice>1\u003c/voice>\u003c/direction>\n      \u003cnote>\u003cunpitched>\u003cdisplay-step>E\u003c/display-step>\u003cdisplay-octave>4\u003c/display-octave>\u003c/unpitched>\u003cduration>1\u003c/duration>\u003cinstrument id=\"P1-X1\"/>\u003cvoice>1\u003c/voice>\u003ctype>eighth\u003c/type>\u003cnotehead>normal\u003c/notehead>\u003c/note>\n      \u003cnote>\u003cchord/>\u003cunpitched>\u003cdisplay-step>G\u003c/display-step>\u003cdisplay-octave>5\u003c/display-octave>\u003c/unpitched>\u003cduration>1\u003c/duration>\u003cinstrument id=\"P1-X2\"/>\u003cvoice>1\u003c/voice>\u003ctype>eighth\u003c/type>\u003cnotehead>x\u003c/notehead>\u003c/note>\n      \u003cnote>\u003cunpitched>\u003cdisplay-step>G\u003c/display-step>\u003cdisplay-octave>5\u003c/display-octave>\u003c/unpitched>\u003cduration>1\u003c/duration>\u003cinstrument id=\"P1-X2\"/>\u003cvoice>1\u003c/voice>\u003ctype>eighth\u003c/type>\u003cnotehead>x\u003c/notehead>\u003c/note>\n      \u003cnote>\u003cunpitched>\u003cdisplay-step>C\u003c/display-step>\u003cdisplay-octave>5\u003c/display-octave>\u003c/unpitched>\u003cduration>1\u003c/duration>\u003cinstrument id=\"P1-X3\"/>\u003cvoice>1\u003c/voice>\u003ctype>eighth\u003c/type>\u003cnotehead>normal\u003c/notehead>\u003c/note>\n      \u003cnote>\u003cunpitched>\u003cdisplay-step>G\u003c/display-step>\u003cdisplay-octave>5\u003c/display-octave>\u003c/unpitched>\u003cduration>1\u003c/duration>\u003cinstrument id=\"P1-X2\"/>\u003cvoice>1\u003c/voice>\u003ctype>eighth\u003c/type>\u003cnotehead>x\u003c/notehead>\u003c/note>\n      \u003cnote>\u003cunpitched>\u003cdisplay-step>E\u003c/display-step>\u003cdisplay-octave>4\u003c/display-octave>\u003c/unpitched>\u003cduration>1\u003c/duration>\u003cinstrument id=\"P1-X1\"/>\u003cvoice>1\u003c/voice>\u003ctype>eighth\u003c/type>\u003cnotehead>normal\u003c/notehead>\u003c/note>\n      \u003cnote>\u003cunpitched>\u003cdisplay-step>G\u003c/display-step>\u003cdisplay-octave>5\u003c/display-octave>\u003c/unpitched>\u003cduration>1\u003c/duration>\u003cinstrument id=\"P1-X2\"/>\u003cvoice>1\u003c/voice>\u003ctype>eighth\u003c/type>\u003cnotehead>x\u003c/notehead>\u003c/note>\n      \u003cnote>\u003cunpitched>\u003cdisplay-step>C\u003c/display-step>\u003cdisplay-octave>5\u003c/display-octave>\u003c/unpitched>\u003cduration>1\u003c/duration>\u003cinstrument id=\"P1-X3\"/>\u003cvoice>1\u003c/voice>\u003ctype>eighth\u003c/type>\u003cnotehead>normal\u003c/notehead>\u003c/note>\n      \u003cnote>\u003cunpitched>\u003cdisplay-step>G\u003c/display-step>\u003cdisplay-octave>5\u003c/display-octave>\u003c/unpitched>\u003cduration>1\u003c/duration>\u003cinstrument id=\"P1-X4\"/>\u003cvoice>1\u003c/voice>\u003ctype>eighth\u003c/type>\u003cnotehead>circle-x\u003c/notehead>\u003c/note>\n    \u003c/measure>\n  \u003c/part>\n\u003c/score-partwise>\n"}</script>
  <script type="application/json" slot="data" data-music-score-labels="">{"source":{"title":"Drum groove","subTitle":"","artist":"","tracks":[{"name":"Drums","shortName":"Drums"}]},"labels":{"title":"Drum groove","subTitle":"","artist":"","tracks":[{"name":"Drums","shortName":"Drums"}]}}</script>
</webwriter-music-score>
```

</details>

<details>
<summary>Jianpu: <code>&lt;webwriter-music-score type="jianpu"&gt;</code></summary>

```html
<webwriter-music-score type="jianpu">
  <script type="application/json" slot="data" data-music-score="">{"musicXML":"\u003c!DOCTYPE score-partwise PUBLIC \"-//Recordare//DTD MusicXML 4.0 Partwise//EN\" \"http://www.musicxml.org/dtds/partwise.dtd\">\n\u003cscore-partwise version=\"4.0\">\n  \u003cwork>\u003cwork-title>Practice phrase\u003c/work-title>\u003c/work>\n  \u003cpart-list>\n    \u003cscore-part id=\"P1\">\u003cpart-name>Piano\u003c/part-name>\u003cpart-abbreviation>Piano\u003c/part-abbreviation>\u003cscore-instrument id=\"P1-I1\">\u003cinstrument-name>Piano\u003c/instrument-name>\u003c/score-instrument>\u003cmidi-instrument id=\"P1-I1\">\u003cmidi-program>1\u003c/midi-program>\u003cvolume>93.75\u003c/volume>\u003cpan>0\u003c/pan>\u003c/midi-instrument>\u003c/score-part>\n  \u003c/part-list>\n  \u003cpart id=\"P1\">\n    \u003cmeasure number=\"1\">\n      \u003cbarline location=\"left\">\u003crepeat direction=\"forward\"/>\u003c/barline>\n      \u003cattributes>\u003cdivisions>1\u003c/divisions>\u003ckey>\u003cfifths>0\u003c/fifths>\u003cmode>major\u003c/mode>\u003c/key>\u003ctime>\u003cbeats>4\u003c/beats>\u003cbeat-type>4\u003c/beat-type>\u003c/time>\u003cclef>\u003csign>G\u003c/sign>\u003cline>2\u003c/line>\u003c/clef>\u003c/attributes>\n      \u003cdirection placement=\"above\">\u003cdirection-type>\u003cmetronome>\u003cbeat-unit>quarter\u003c/beat-unit>\u003cper-minute>112\u003c/per-minute>\u003c/metronome>\u003c/direction-type>\u003cvoice>1\u003c/voice>\u003csound tempo=\"112\"/>\u003c/direction>\n      \u003cnote>\u003cpitch>\u003cstep>C\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>quarter\u003c/type>\u003c/note>\n      \u003cnote>\u003crest/>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>quarter\u003c/type>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>E\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>quarter\u003c/type>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>G\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003ctie type=\"start\"/>\u003cvoice>1\u003c/voice>\u003ctype>quarter\u003c/type>\u003cnotations>\u003ctied type=\"start\"/>\u003c/notations>\u003c/note>\n    \u003c/measure>\n    \u003cmeasure number=\"2\">\n      \u003cnote>\u003cpitch>\u003cstep>G\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003ctie type=\"stop\"/>\u003cvoice>1\u003c/voice>\u003ctype>quarter\u003c/type>\u003cnotations>\u003ctied type=\"stop\"/>\u003c/notations>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>F\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>1\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>quarter\u003c/type>\u003c/note>\n      \u003cnote>\u003cpitch>\u003cstep>C\u003c/step>\u003coctave>4\u003c/octave>\u003c/pitch>\u003cduration>2\u003c/duration>\u003cvoice>1\u003c/voice>\u003ctype>half\u003c/type>\u003c/note>\n      \u003cbarline location=\"right\">\u003crepeat direction=\"backward\"/>\u003c/barline>\n    \u003c/measure>\n  \u003c/part>\n\u003c/score-partwise>\n"}</script>
  <script type="application/json" slot="data" data-music-score-labels="">{"source":{"title":"Practice phrase","subTitle":"","artist":"","tracks":[{"name":"Piano","shortName":"Piano"}]},"labels":{"title":"Practice phrase","subTitle":"","artist":"","tracks":[{"name":"Piano","shortName":"Piano"}]}}</script>
</webwriter-music-score>
```

</details>

## Snippets
Examples and templates that WebWriter inserts as they are: Practice phrase (`@webwriter/music-score/snippets/practice-phrase.html`), Bach · Prelude in C major (`@webwriter/music-score/snippets/bach-prelude.html`), Guitar tab (`@webwriter/music-score/snippets/guitar-tab.html`), Drum tab (`@webwriter/music-score/snippets/drum-tab.html`), Jianpu (`@webwriter/music-score/snippets/jianpu.html`).

*Attributes configure a widget in HTML; properties, methods and events are its JavaScript API. Editing config describes how [WebWriter](https://webwriter.app) treats the widget.*
<!-- webwriter:reference:end -->

---
*Generated with @webwriter/build@2.0.0*
