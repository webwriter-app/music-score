<!-- webwriter:metadata:start -->
# Music Score (`@webwriter/music-score@1.2.0`)
[License: MIT](LICENSE) · Version 1.2.0 · `npm install @webwriter/music-score`

Import, edit, and play scores in a WebWriter document.
<!-- webwriter:metadata:end -->

<!-- webwriter:manual:start -->
## Authoring guide

Set `no-reader-editing` for a reference score that must stay as written; leave it off when learners should complete or vary the music. Import a long or complex score from a MusicXML file in WebWriter instead of writing it by hand.

### Writing MusicXML

The data block holds one `<score-partwise version="4.0">` document; the XML declaration and `<!DOCTYPE>` are optional. It must be well-formed XML: one stray or unclosed tag makes the widget show a read error instead of the score. The widget reads it with alphaTab's importer and writes it back in its own form after the first edit. It reads these well:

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
`<script type="application/xml" slot="data" data-music-score>` holding a MusicXML 4.0 `score-partwise` document
(what the widget reads well is in the authoring guide); without it the widget shows one empty 4/4 bar. `type` only
changes how the same score is drawn. Authors can also import a MusicXML file (`.musicxml`, `.xml`, `.mxl`, up to
8 MiB), which replaces the whole score, and export the score as MIDI or Guitar Pro 7.

| Name (Attribute Name) | Type | Description | Default |
| :-- | :-- | :-- | :-- |
| `lang` | `string` | Language of the controls and instrument names, such as "de" or "pt-BR". Defaults to the nearest `lang` of an ancestor; the score content itself is not translated. | - |
| `type` | `"standard" \| "guitar-tab" \| "drum-tab" \| "jianpu"` | "standard" staff notation, "guitar-tab" guitar tablature instead (stored strings and frets, or found for a six-string guitar in standard tuning), "drum-tab" tablature for percussion parts, "jianpu" numbered notation. Staves that cannot be shown so stay standard, and a notice says so. | `"standard"` |
| `size` | `"compact" \| "normal" \| "spacious"` | Scale of the engraving: "compact" (70 %), "normal" (80 %, default) or "spacious" (100 %). Unknown values mean "normal". | `"normal"` |
| `no-reader-editing` | `boolean` | Present: readers can only view and play the score; only authors edit it. Absent (default): readers can also edit the notes on their page. | - |

**Data block `script[type="application/xml"][slot="data"][data-music-score]`:** The score as MusicXML 4.0 `score-partwise` text. Older documents hold alphaTab JSON (`type="application/json"`, `{"format":"alphatab-1",…}`) or mark the block `data-musical-score`; the widget still reads them and writes MusicXML into the same element on the next edit. Format: https://raw.githubusercontent.com/w3c/musicxml/v4.0/schema/musicxml.xsd.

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
- `options`: The side-panel controls WebWriter shows for this widget: `type`, `size` and reader editing, labeled in the widget's language.
- `allowReaderEditing`: Whether readers can edit this score (default true). The inverse of the `no-reader-editing` attribute, which setting it toggles.
- `actions`: The toolbar action WebWriter offers: `importMusicXML`, a file picker for `.musicxml`, `.xml` and `.mxl`.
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
- `importMusicXML([file])`: Handler of the `importMusicXML` toolbar action: replaces the score with the first MusicXML file (at most 8 MiB). Does nothing without score editing, or when the score changes while the file is read. Rejects and shows a notice when the file cannot be read.
- `importScoreFile(file)`: `convertFrom` handler for MusicXML (at most 8 MiB). Parses the whole file first and resolves to a function that replaces the score, or to null without a file. Rejects with a localized message when the file cannot be read.
- `exportMidiFile()`: `convertTo` handler for `audio/midi`: a standard MIDI file named after the score title, with notes, tempo, instruments and repeats. Engraving, lyrics and text are lost. Null while no score is loaded.
- `exportGuitarProFile()`: `convertTo` handler for `.gp`: a Guitar Pro 7 file named after the score title. Null while no score is loaded.

**Editing config:** `label: Music Score` · `importFormats: .musicxml, .mxl, .xml` · `exportFormats: audio/midi, .gp`

## Examples
Markup from the package's snippets: the most complete example of each widget variant, and one from each snippet. `…` marks a data URL shortened to its media type. Copy the structure and attribute encoding, then replace the content.

<details>
<summary>Practice phrase: <code>&lt;webwriter-music-score&gt;</code></summary>

```html
<webwriter-music-score>
  <script type="application/xml" slot="data" data-music-score=""><!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="4.0">
  <work><work-title>Practice phrase</work-title></work>
  <part-list>
    <score-part id="P1"><part-name>Piano</part-name><part-abbreviation>Piano</part-abbreviation><score-instrument id="P1-I1"><instrument-name>Piano</instrument-name></score-instrument><midi-instrument id="P1-I1"><midi-program>1</midi-program><volume>93.75</volume><pan>0</pan></midi-instrument></score-part>
  </part-list>
  <part id="P1">
    <measure number="1">
      <barline location="left"><repeat direction="forward"/></barline>
      <attributes><divisions>1</divisions><key><fifths>0</fifths><mode>major</mode></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>
      <direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>112</per-minute></metronome></direction-type><voice>1</voice><sound tempo="112"/></direction>
      <note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type></note>
      <note><rest/><duration>1</duration><voice>1</voice><type>quarter</type></note>
      <note><pitch><step>E</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type></note>
      <note><pitch><step>G</step><octave>4</octave></pitch><duration>1</duration><tie type="start"/><voice>1</voice><type>quarter</type><notations><tied type="start"/></notations></note>
    </measure>
    <measure number="2">
      <note><pitch><step>G</step><octave>4</octave></pitch><duration>1</duration><tie type="stop"/><voice>1</voice><type>quarter</type><notations><tied type="stop"/></notations></note>
      <note><pitch><step>F</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type></note>
      <note><pitch><step>C</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice><type>half</type></note>
      <barline location="right"><repeat direction="backward"/></barline>
    </measure>
  </part>
</score-partwise>
</script>
  <script type="application/json" slot="data" data-music-score-labels="">{"source":{"title":"Practice phrase","subTitle":"","artist":"","tracks":[{"name":"Piano","shortName":"Piano"}]},"labels":{"title":"Practice phrase","subTitle":"","artist":"","tracks":[{"name":"Piano","shortName":"Piano"}]}}</script>
</webwriter-music-score>
```

</details>

<details>
<summary>Bach · Prelude in C major: <code>&lt;webwriter-music-score&gt;</code></summary>

```html
<webwriter-music-score>
  <script type="application/xml" slot="data" data-music-score=""><!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="4.0">
  <work><work-title>Prelude in C major, BWV 846</work-title></work>
  <identification><creator type="composer">Johann Sebastian Bach</creator></identification>
  <part-list>
    <score-part id="P1"><part-name>Piano</part-name><part-abbreviation>Piano</part-abbreviation><score-instrument id="P1-I1"><instrument-name>Piano</instrument-name></score-instrument><midi-instrument id="P1-I1"><midi-program>1</midi-program><volume>93.75</volume><pan>0</pan></midi-instrument></score-part>
  </part-list>
  <part id="P1">
    <measure number="1">
      <attributes><divisions>4</divisions><key><fifths>0</fifths><mode>major</mode></key><time><beats>4</beats><beat-type>4</beat-type></time><staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef></attributes>
      <direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>60</per-minute></metronome></direction-type><voice>1</voice><staff>1</staff><sound tempo="60"/></direction>
      <note><rest/><duration>2</duration><voice>1</voice><type>eighth</type><staff>1</staff></note>
      <note><pitch><step>G</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note><pitch><step>E</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note><pitch><step>G</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note><pitch><step>E</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note><rest/><duration>2</duration><voice>1</voice><type>eighth</type><staff>1</staff></note>
      <note><pitch><step>G</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note><pitch><step>E</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note><pitch><step>G</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note><pitch><step>E</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <backup><duration>16</duration></backup>
      <note><rest/><duration>1</duration><voice>5</voice><type>16th</type><staff>2</staff></note>
      <note><pitch><step>E</step><octave>4</octave></pitch><duration>3</duration><tie type="start"/><voice>5</voice><type>eighth</type><dot/><stem>up</stem><staff>2</staff><notations><tied type="start"/></notations></note>
      <note><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration><tie type="stop"/><voice>5</voice><type>quarter</type><stem>up</stem><staff>2</staff><notations><tied type="stop"/></notations></note>
      <note><rest/><duration>1</duration><voice>5</voice><type>16th</type><staff>2</staff></note>
      <note><pitch><step>E</step><octave>4</octave></pitch><duration>3</duration><tie type="start"/><voice>5</voice><type>eighth</type><dot/><stem>up</stem><staff>2</staff><notations><tied type="start"/></notations></note>
      <note><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration><tie type="stop"/><voice>5</voice><type>quarter</type><stem>up</stem><staff>2</staff><notations><tied type="stop"/></notations></note>
      <backup><duration>16</duration></backup>
      <note><pitch><step>C</step><octave>4</octave></pitch><duration>8</duration><voice>6</voice><type>half</type><stem>down</stem><staff>2</staff></note>
      <note><pitch><step>C</step><octave>4</octave></pitch><duration>8</duration><voice>6</voice><type>half</type><stem>down</stem><staff>2</staff></note>
    </measure>
    <measure number="2">
      <note><rest/><duration>2</duration><voice>1</voice><type>eighth</type><staff>1</staff></note>
      <note><pitch><step>A</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note><pitch><step>D</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note><pitch><step>F</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note><pitch><step>A</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note><pitch><step>D</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note><pitch><step>F</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note><rest/><duration>2</duration><voice>1</voice><type>eighth</type><staff>1</staff></note>
      <note><pitch><step>A</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note><pitch><step>D</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note><pitch><step>F</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note><pitch><step>A</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note><pitch><step>D</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <note><pitch><step>F</step><octave>5</octave></pitch><duration>1</duration><voice>1</voice><type>16th</type><staff>1</staff></note>
      <backup><duration>16</duration></backup>
      <note><rest/><duration>1</duration><voice>5</voice><type>16th</type><staff>2</staff></note>
      <note><pitch><step>D</step><octave>4</octave></pitch><duration>3</duration><tie type="start"/><voice>5</voice><type>eighth</type><dot/><stem>up</stem><staff>2</staff><notations><tied type="start"/></notations></note>
      <note><pitch><step>D</step><octave>4</octave></pitch><duration>4</duration><tie type="stop"/><voice>5</voice><type>quarter</type><stem>up</stem><staff>2</staff><notations><tied type="stop"/></notations></note>
      <note><rest/><duration>1</duration><voice>5</voice><type>16th</type><staff>2</staff></note>
      <note><pitch><step>D</step><octave>4</octave></pitch><duration>3</duration><tie type="start"/><voice>5</voice><type>eighth</type><dot/><stem>up</stem><staff>2</staff><notations><tied type="start"/></notations></note>
      <note><pitch><step>D</step><octave>4</octave></pitch><duration>4</duration><tie type="stop"/><voice>5</voice><type>quarter</type><stem>up</stem><staff>2</staff><notations><tied type="stop"/></notations></note>
      <backup><duration>16</duration></backup>
      <note><pitch><step>C</step><octave>4</octave></pitch><duration>8</duration><voice>6</voice><type>half</type><stem>down</stem><staff>2</staff></note>
      <note><pitch><step>C</step><octave>4</octave></pitch><duration>8</duration><voice>6</voice><type>half</type><stem>down</stem><staff>2</staff></note>
      <barline location="right"><bar-style>light-heavy</bar-style></barline>
    </measure>
  </part>
</score-partwise>
</script>
  <script type="application/json" slot="data" data-music-score-labels="">{"source":{"title":"Prelude in C major, BWV 846","subTitle":"","artist":"Johann Sebastian Bach","tracks":[{"name":"Piano","shortName":"Piano"}]},"labels":{"title":"Prelude in C major, BWV 846","subTitle":"","artist":"Johann Sebastian Bach","tracks":[{"name":"Piano","shortName":"Piano"}]}}</script>
</webwriter-music-score>
```

</details>

<details>
<summary>Guitar tab: <code>&lt;webwriter-music-score type="guitar-tab"&gt;</code></summary>

```html
<webwriter-music-score type="guitar-tab">
  <script type="application/xml" slot="data" data-music-score=""><!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="4.0">
  <work><work-title>Guitar phrase</work-title></work>
  <part-list>
    <score-part id="P1"><part-name>Guitar</part-name><part-abbreviation>Guitar</part-abbreviation><score-instrument id="P1-I1"><instrument-name>Guitar</instrument-name></score-instrument><midi-instrument id="P1-I1"><midi-program>26</midi-program><volume>93.75</volume><pan>0</pan></midi-instrument></score-part>
  </part-list>
  <part id="P1">
    <measure number="1">
      <attributes><divisions>1</divisions><key><fifths>0</fifths><mode>major</mode></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef><staff-details><staff-lines>6</staff-lines><staff-tuning line="6"><tuning-step>E</tuning-step><tuning-octave>4</tuning-octave></staff-tuning><staff-tuning line="5"><tuning-step>B</tuning-step><tuning-octave>3</tuning-octave></staff-tuning><staff-tuning line="4"><tuning-step>G</tuning-step><tuning-octave>3</tuning-octave></staff-tuning><staff-tuning line="3"><tuning-step>D</tuning-step><tuning-octave>3</tuning-octave></staff-tuning><staff-tuning line="2"><tuning-step>A</tuning-step><tuning-octave>2</tuning-octave></staff-tuning><staff-tuning line="1"><tuning-step>E</tuning-step><tuning-octave>2</tuning-octave></staff-tuning></staff-details><transpose><chromatic>0</chromatic><octave-change>-1</octave-change></transpose></attributes>
      <direction placement="above"><direction-type><metronome print-object="no"><beat-unit>quarter</beat-unit><per-minute>120</per-minute></metronome></direction-type><voice>1</voice><sound tempo="120"/></direction>
      <direction placement="below"><direction-type><dynamics><f/></dynamics></direction-type><voice>1</voice></direction>
      <note><pitch><step>E</step><octave>3</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type><notations><technical><string>6</string><fret>0</fret></technical></notations></note>
      <note><pitch><step>F</step><alter>1</alter><octave>3</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type><notations><technical><string>6</string><fret>2</fret></technical></notations></note>
      <note><pitch><step>B</step><octave>3</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type><notations><technical><string>5</string><fret>2</fret></technical></notations></note>
      <note><pitch><step>D</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type><notations><technical><string>4</string><fret>0</fret></technical></notations></note>
    </measure>
    <measure number="2">
      <note><pitch><step>E</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type><notations><technical><string>4</string><fret>2</fret></technical></notations></note>
      <note><pitch><step>B</step><octave>3</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type><notations><technical><string>5</string><fret>2</fret></technical></notations></note>
      <note><pitch><step>F</step><alter>1</alter><octave>3</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type><notations><technical><string>6</string><fret>2</fret></technical></notations></note>
      <note><pitch><step>E</step><octave>3</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type><notations><technical><string>6</string><fret>0</fret></technical></notations></note>
    </measure>
  </part>
</score-partwise>
</script>
  <script type="application/json" slot="data" data-music-score-labels="">{"source":{"title":"Guitar phrase","subTitle":"","artist":"","tracks":[{"name":"Guitar","shortName":"Guitar"}]},"labels":{"title":"Guitar phrase","subTitle":"","artist":"","tracks":[{"name":"Guitar","shortName":"Guitar"}]}}</script>
</webwriter-music-score>
```

</details>

<details>
<summary>Drum tab: <code>&lt;webwriter-music-score type="drum-tab"&gt;</code></summary>

```html
<webwriter-music-score type="drum-tab">
  <script type="application/xml" slot="data" data-music-score=""><!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="4.0">
  <work><work-title>Drum groove</work-title></work>
  <part-list>
    <score-part id="P1"><part-name>Drums</part-name><part-abbreviation>Drums</part-abbreviation><score-instrument id="P1-I1"><instrument-name>Drums</instrument-name></score-instrument><score-instrument id="P1-X1"><instrument-name>Acoustic Kick Drum</instrument-name></score-instrument><score-instrument id="P1-X2"><instrument-name>Charley</instrument-name></score-instrument><score-instrument id="P1-X3"><instrument-name>Snare</instrument-name></score-instrument><score-instrument id="P1-X4"><instrument-name>Charley</instrument-name></score-instrument><midi-instrument id="P1-I1"><midi-program>1</midi-program><volume>93.75</volume><pan>0</pan></midi-instrument><midi-instrument id="P1-X1"><midi-unpitched>36</midi-unpitched></midi-instrument><midi-instrument id="P1-X2"><midi-unpitched>43</midi-unpitched></midi-instrument><midi-instrument id="P1-X3"><midi-unpitched>39</midi-unpitched></midi-instrument><midi-instrument id="P1-X4"><midi-unpitched>47</midi-unpitched></midi-instrument></score-part>
  </part-list>
  <part id="P1">
    <measure number="1">
      <attributes><divisions>2</divisions><key><fifths>0</fifths><mode>major</mode></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>percussion</sign></clef></attributes>
      <direction placement="above"><direction-type><metronome print-object="no"><beat-unit>quarter</beat-unit><per-minute>120</per-minute></metronome></direction-type><voice>1</voice><sound tempo="120"/></direction>
      <direction placement="below"><direction-type><dynamics><f/></dynamics></direction-type><voice>1</voice></direction>
      <note><unpitched><display-step>E</display-step><display-octave>4</display-octave></unpitched><duration>1</duration><instrument id="P1-X1"/><voice>1</voice><type>eighth</type><notehead>normal</notehead></note>
      <note><chord/><unpitched><display-step>G</display-step><display-octave>5</display-octave></unpitched><duration>1</duration><instrument id="P1-X2"/><voice>1</voice><type>eighth</type><notehead>x</notehead></note>
      <note><unpitched><display-step>G</display-step><display-octave>5</display-octave></unpitched><duration>1</duration><instrument id="P1-X2"/><voice>1</voice><type>eighth</type><notehead>x</notehead></note>
      <note><unpitched><display-step>C</display-step><display-octave>5</display-octave></unpitched><duration>1</duration><instrument id="P1-X3"/><voice>1</voice><type>eighth</type><notehead>normal</notehead></note>
      <note><unpitched><display-step>G</display-step><display-octave>5</display-octave></unpitched><duration>1</duration><instrument id="P1-X2"/><voice>1</voice><type>eighth</type><notehead>x</notehead></note>
      <note><unpitched><display-step>E</display-step><display-octave>4</display-octave></unpitched><duration>1</duration><instrument id="P1-X1"/><voice>1</voice><type>eighth</type><notehead>normal</notehead></note>
      <note><unpitched><display-step>G</display-step><display-octave>5</display-octave></unpitched><duration>1</duration><instrument id="P1-X2"/><voice>1</voice><type>eighth</type><notehead>x</notehead></note>
      <note><unpitched><display-step>C</display-step><display-octave>5</display-octave></unpitched><duration>1</duration><instrument id="P1-X3"/><voice>1</voice><type>eighth</type><notehead>normal</notehead></note>
      <note><unpitched><display-step>G</display-step><display-octave>5</display-octave></unpitched><duration>1</duration><instrument id="P1-X4"/><voice>1</voice><type>eighth</type><notehead>circle-x</notehead></note>
    </measure>
  </part>
</score-partwise>
</script>
  <script type="application/json" slot="data" data-music-score-labels="">{"source":{"title":"Drum groove","subTitle":"","artist":"","tracks":[{"name":"Drums","shortName":"Drums"}]},"labels":{"title":"Drum groove","subTitle":"","artist":"","tracks":[{"name":"Drums","shortName":"Drums"}]}}</script>
</webwriter-music-score>
```

</details>

<details>
<summary>Jianpu: <code>&lt;webwriter-music-score type="jianpu"&gt;</code></summary>

```html
<webwriter-music-score type="jianpu">
  <script type="application/xml" slot="data" data-music-score=""><!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="4.0">
  <work><work-title>Practice phrase</work-title></work>
  <part-list>
    <score-part id="P1"><part-name>Piano</part-name><part-abbreviation>Piano</part-abbreviation><score-instrument id="P1-I1"><instrument-name>Piano</instrument-name></score-instrument><midi-instrument id="P1-I1"><midi-program>1</midi-program><volume>93.75</volume><pan>0</pan></midi-instrument></score-part>
  </part-list>
  <part id="P1">
    <measure number="1">
      <barline location="left"><repeat direction="forward"/></barline>
      <attributes><divisions>1</divisions><key><fifths>0</fifths><mode>major</mode></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>
      <direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>112</per-minute></metronome></direction-type><voice>1</voice><sound tempo="112"/></direction>
      <note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type></note>
      <note><rest/><duration>1</duration><voice>1</voice><type>quarter</type></note>
      <note><pitch><step>E</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type></note>
      <note><pitch><step>G</step><octave>4</octave></pitch><duration>1</duration><tie type="start"/><voice>1</voice><type>quarter</type><notations><tied type="start"/></notations></note>
    </measure>
    <measure number="2">
      <note><pitch><step>G</step><octave>4</octave></pitch><duration>1</duration><tie type="stop"/><voice>1</voice><type>quarter</type><notations><tied type="stop"/></notations></note>
      <note><pitch><step>F</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type></note>
      <note><pitch><step>C</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice><type>half</type></note>
      <barline location="right"><repeat direction="backward"/></barline>
    </measure>
  </part>
</score-partwise>
</script>
  <script type="application/json" slot="data" data-music-score-labels="">{"source":{"title":"Practice phrase","subTitle":"","artist":"","tracks":[{"name":"Piano","shortName":"Piano"}]},"labels":{"title":"Practice phrase","subTitle":"","artist":"","tracks":[{"name":"Piano","shortName":"Piano"}]}}</script>
</webwriter-music-score>
```

</details>

## Snippets
Examples and templates that WebWriter inserts as they are: Practice phrase (`@webwriter/music-score/snippets/practice-phrase.html`), Bach · Prelude in C major (`@webwriter/music-score/snippets/bach-prelude.html`), Guitar tab (`@webwriter/music-score/snippets/guitar-tab.html`), Drum tab (`@webwriter/music-score/snippets/drum-tab.html`), Jianpu (`@webwriter/music-score/snippets/jianpu.html`).

*Attributes configure a widget in HTML; properties, methods and events are its JavaScript API. Editing config describes how [WebWriter](https://webwriter.app) treats the widget.*
<!-- webwriter:reference:end -->

---
*Generated with @webwriter/build@1.16.0*
