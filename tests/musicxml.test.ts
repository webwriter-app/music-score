/// <reference types="mocha" />
import "mocha/mocha.js"
import { assert } from "chai"
import { getMochaConfig } from "@webwriter/build/test"
import practicePhrase from "../snippets/practice-phrase.html"
import bachPrelude from "../snippets/bach-prelude.html"
import guitarTab from "../snippets/guitar-tab.html"
import drumTab from "../snippets/drum-tab.html"
import jianpu from "../snippets/jianpu.html"
import legacyPhrase from "./fixtures/legacy-practice-phrase.json"
import legacyGuitar from "./fixtures/legacy-guitar-tab.json"
import legacyDrums from "./fixtures/legacy-drum-tab.json"
import phraseXml from "./fixtures/phrase.xml"
import { model } from "../src/assets/alphatab-core"
import {
  appendMeasure, applyTuplet, blankScore, changeDuration, cloneScore, enterNotes, findNote, importMusicXML,
  insertGraceNotes, localizeLabels, placeNote, readScore, scoreJson, serializeScore, setClef, setDynamic, setHeading,
  setKeySignature, setLyric, setMeter, setScoreText, setTempo, tupletPlans,
} from "../src/model/score-model"
import type { NoteAddress } from "../src/model/score-model"
import { setPlaybackInstrument } from "../src/model/score-instruments"
import { passageBetween, passageHairpinChanges, passageMarkChanges, passageNoteLinks, setPassageBeaming, setPassageNoteLinks } from "../src/model/score-passage"
import { musicalContent } from "./musical-content"

mocha.setup(getMochaConfig())

const { BeatBeamingMode, Clef, Duration, DynamicValue, KeySignatureType, NoteAccidentalMode } = model
const snippets: Record<string, string> = { "practice-phrase": practicePhrase, "bach-prelude": bachPrelude, "guitar-tab": guitarTab, "drum-tab": drumTab, jianpu }
const beats = (score: model.Score, bar = 0, staff = 0, voice = 0) => score.tracks[0].staves[staff].bars[bar].voices[voice].beats
const address = (beat: model.Beat) => [beat.voice.bar.staff.track.index, beat.voice.bar.staff.index, beat.voice.bar.index, beat.voice.index, beat.index] as [number, number, number, number, number]
// Older documents and alphaTab's importer use non-breaking spaces in titles; they show the same.
const plain = (value: unknown) => JSON.parse(JSON.stringify(value).replaceAll(" ", " "))

function snippetBlock(name: string): Element {
  const template = document.createElement("template")
  template.innerHTML = snippets[name]
  return template.content.querySelector("webwriter-music-score > script[data-music-score]")!
}

function parse(text: string): XMLDocument {
  const xml = new DOMParser().parseFromString(text, "application/xml")
  assert.isNull(xml.querySelector("parsererror"), "well-formed XML")
  return xml
}

function assertMusicXML(text: string) {
  const xml = parse(text)
  assert.strictEqual(xml.documentElement.localName, "score-partwise")
  assert.strictEqual(xml.documentElement.getAttribute("version"), "4.0")
  assert.strictEqual(xml.doctype?.publicId, "-//Recordare//DTD MusicXML 4.0 Partwise//EN")
  assert.notMatch(text, /<\/script/i)
  const parts = [...xml.querySelectorAll("part-list > score-part")].map(part => part.id)
  assert.deepEqual([...xml.querySelectorAll("score-partwise > part")].map(part => part.id), parts)
  const measures = new Set([...xml.querySelectorAll("score-partwise > part")].map(part => part.querySelectorAll(":scope > measure").length))
  assert.strictEqual(measures.size, 1, "every part has all measures")
}

// Stores the score as the widget does and reads it back: the music must stay the same, and storing it again must
// give the same text.
function assertStored(score: model.Score, label = "") {
  const expected = musicalContent(cloneScore(score))
  const text = serializeScore(score)
  assertMusicXML(text)
  const stored = readScore(text)
  assert.deepEqual(musicalContent(stored), expected, label)
  assert.strictEqual(serializeScore(stored), text, `${label} stores the same text again`)
  return stored
}

describe("MusicXML storage", function () {
  this.timeout(30000)

  it("snippets store MusicXML in JSON and retain the music through a round trip", function () {
    for (const name of Object.keys(snippets)) {
      const block = snippetBlock(name)
      assert.strictEqual(block.getAttribute("type"), "application/json", name)
      assert.strictEqual(block.getAttribute("slot"), "data", name)
      const { musicXML } = JSON.parse(block.textContent!)
      assert.notInclude(block.textContent!, "<", name)
      assertMusicXML(musicXML)
      const score = readScore(block.textContent!)
      assert.strictEqual(serializeScore(score), musicXML, name)
      assertStored(score, name)
    }
  })

  it("older alphaTab JSON blocks keep their music when converted to MusicXML", function () {
    for (const [name, data] of Object.entries({ legacyPhrase, legacyGuitar, legacyDrums })) {
      const original = readScore(JSON.stringify(data))
      const converted = readScore(serializeScore(original))
      assert.deepEqual(plain(musicalContent(converted)), plain(musicalContent(original)), name)
      assertStored(converted, name)
    }
    // The converted snippets are these scores.
    assert.deepEqual(plain(musicalContent(readScore(snippetBlock("practice-phrase").textContent!))), plain(musicalContent(readScore(JSON.stringify(legacyPhrase)))))
    assert.deepEqual(plain(musicalContent(readScore(snippetBlock("guitar-tab").textContent!))), plain(musicalContent(readScore(JSON.stringify(legacyGuitar)))))
    assert.deepEqual(plain(musicalContent(readScore(snippetBlock("drum-tab").textContent!))), plain(musicalContent(readScore(JSON.stringify(legacyDrums)))))
  })

  it("localized labels still apply to scores whose titles had non-breaking spaces", function () {
    const score = readScore(snippetBlock("practice-phrase").textContent!)
    const labels = { source: { title: "Practice phrase", tracks: [{ name: "Piano" }] }, labels: { title: "Übungsphrase", tracks: [{ name: "Klavier" }] } }
    localizeLabels(score, JSON.stringify(labels))
    assert.strictEqual(score.title, "Übungsphrase")
    assert.strictEqual(score.tracks[0].name, "Klavier")
  })

  it("keeps notes, rests, dotted values, chords, accidentals, ties, slurs, tuplets and grace notes the editor writes", function () {
    let score = blankScore()
    appendMeasure(score, 2)
    score = cloneScore(score)
    // Measure 1: a dotted quarter, an eighth, a B flat with a chord tone, and a natural sign.
    assert.ok(enterNotes(beats(score)[0], [{ pitch: 60 }], Duration.Quarter, 1))
    score = cloneScore(score)
    assert.ok(enterNotes(beats(score)[1], [{ pitch: 70, mode: NoteAccidentalMode.ForceFlat }, { pitch: 74 }], Duration.Eighth, 0))
    score = cloneScore(score)
    assert.ok(enterNotes(beats(score)[2], [{ pitch: 66, mode: NoteAccidentalMode.ForceSharp }], Duration.Quarter, 0))
    score = cloneScore(score)
    assert.ok(enterNotes(beats(score)[3], [{ pitch: 66, mode: NoteAccidentalMode.ForceFlat }], Duration.Quarter, 0))
    score = cloneScore(score)
    // A grace note before the first note.
    assert.ok(insertGraceNotes(beats(score)[0].notes[0], [{ pitch: 62 }, { pitch: 64 }]))
    score = cloneScore(score)
    // Measure 2: a triplet of quarters, then a tie across the bar line into measure 3, and a slur.
    const [plan] = tupletPlans(beats(score, 1)[0], beats(score, 1)[2])
    assert.ok(plan && applyTuplet(plan))
    score = cloneScore(score)
    for (const index of [0, 1, 2]) assert.ok(placeNote(beats(score, 1)[index], 6 + index))
    score = cloneScore(score)
    const last = beats(score, 1).at(-1)!
    assert.ok(placeNote(last, 4))
    score = cloneScore(score)
    assert.ok(placeNote(beats(score, 2)[0], 4))
    assert.ok(placeNote(beats(score, 2)[1], 2))
    score = cloneScore(score)
    const tie = passageNoteLinks(score, passageBetween(address(beats(score, 1).at(-1)!), address(beats(score, 2)[0])))!
    assert.ok(setPassageNoteLinks(tie.tie, "tie", true))
    const slur = passageNoteLinks(score, passageBetween(address(beats(score, 1)[0]), address(beats(score, 1)[2])))!
    assert.ok(setPassageNoteLinks(slur.slur, "slur", true))
    const stored = assertStored(score, "notes")
    assert.strictEqual(beats(stored, 1)[0].tupletNumerator, 3)
    assert.ok(beats(stored, 1).at(-1)!.notes[0].tieDestination)
    assert.deepEqual(beats(stored).slice(0, 2).map(beat => beat.graceType), [model.GraceType.OnBeat, model.GraceType.OnBeat])
  })

  it("keeps keys, meters, clefs, tempo and added measures", function () {
    let score = blankScore()
    appendMeasure(score, 3)
    score = cloneScore(score)
    assert.ok(setKeySignature(score.tracks[0].staves[0].bars[1], -3, KeySignatureType.Minor))
    assert.ok(setMeter(score, 2, 6, 8))
    assert.ok(setClef(score.tracks[0].staves[0].bars[3], Clef.F4))
    assert.ok(setTempo(score.masterBars[2], 72))
    score = cloneScore(score)
    assert.ok(placeNote(beats(score, 1)[0], 3))
    assert.ok(placeNote(beats(score, 3)[0], 5))
    const stored = assertStored(score, "attributes")
    assert.deepEqual(stored.tracks[0].staves[0].bars.map(bar => [bar.keySignature, bar.keySignatureType, bar.clef]),
      [[0, 0, Clef.G2], [-3, 1, Clef.G2], [-3, 1, Clef.G2], [-3, 1, Clef.F4]])
    assert.deepEqual(stored.masterBars.map(bar => bar.timeSignatureNumerator), [4, 4, 6, 6])
    assert.strictEqual(stored.masterBars[2].tempoAutomations[0].value, 72)
    for (const clef of [Clef.C3, Clef.C4]) {
      assert.ok(setClef(score.tracks[0].staves[0].bars[0], clef))
      assertStored(score, `clef ${clef}`)
    }
  })

  it("keeps dynamics, hairpins, marks, fermatas, text, lyrics and headings", function () {
    let score = blankScore()
    appendMeasure(score)
    score = cloneScore(score)
    for (const [index, step] of [[0, 4], [1, 5], [2, 6], [3, 7]]) assert.ok(placeNote(beats(score)[index], step))
    assert.ok(placeNote(beats(score, 1)[0], 8))
    score = cloneScore(score)
    assert.ok(setDynamic(beats(score)[0], DynamicValue.P))
    assert.ok(setDynamic(beats(score)[2], DynamicValue.FF))
    // A marking on a rest, as the editor allows.
    assert.ok(setDynamic(beats(score, 1)[1], DynamicValue.MP))
    const hairpin = passageHairpinChanges(score, passageBetween(address(beats(score)[0]), address(beats(score)[2])))
    assert.ok(hairpin.find(change => change.id === "crescendo")!.apply())
    const dim = passageHairpinChanges(score, passageBetween(address(beats(score)[3]), address(beats(score, 1)[0])))
    assert.ok(dim.find(change => change.id === "diminuendo")!.apply())
    score = cloneScore(score)
    for (const [index, mark] of [[0, "staccato"], [1, "accent"], [2, "tenuto"], [3, "trill"]] as const) {
      const passage = passageBetween(address(beats(score)[index]), address(beats(score)[index]))
      assert.ok(passageMarkChanges(score, passage).find(change => change.mark === mark && !change.remove)!.apply(), mark)
    }
    const turn = passageBetween(address(beats(score, 1)[0]), address(beats(score, 1)[0]))
    assert.ok(passageMarkChanges(score, turn).find(change => change.mark === "turn")!.apply())
    assert.ok(passageMarkChanges(score, turn).find(change => change.mark === "fermata")!.apply())
    assert.ok(setScoreText(beats(score)[1], "dolce & <cantabile>"))
    for (const [index, syllable] of ["Hal-", "le-", "lu", "jah"].entries()) assert.ok(setLyric(beats(score)[index], syllable))
    beats(score)[1].lyrics = [beats(score)[1].lyrics![0], "zwei"]
    assert.ok(setHeading(score, "title", "Ode \"an\" die Freude"))
    assert.ok(setHeading(score, "subTitle", "Übung 1"))
    score.artist = "L. van Beethoven"
    const stored = assertStored(score, "markings")
    assert.deepEqual(beats(stored).map(beat => beat.lyrics?.[0]), ["Hal-", "le-", "lu", "jah"])
    assert.strictEqual(beats(stored)[1].text, "dolce & <cantabile>")
    assert.strictEqual(stored.title, "Ode \"an\" die Freude")
    assert.strictEqual(stored.subTitle, "Übung 1")
  })

  it("keeps the beaming the editor sets, including a split before the first beam", function () {
    let score = blankScore()
    for (const index of [0, 2, 4, 6]) {
      assert.ok(changeDuration(beats(score)[index], Duration.Eighth))
      score = cloneScore(score)
    }
    for (let index = 0; index < 8; index++) assert.ok(placeNote(beats(score)[index], 4 + index % 3))
    score = cloneScore(score)
    assertStored(score, "auto")
    beats(score)[0].beamingMode = BeatBeamingMode.ForceSplitToNext
    assertStored(score, "split first")
    setPassageBeaming({ joins: [beats(score)[1], beats(score)[2]], edges: [] }, BeatBeamingMode.ForceMergeWithNext)
    const stored = assertStored(score, "joined across a beat")
    assert.ok(stored.tracks[0].staves[0].bars[0].voices[0].beats.some(beat => beat.beamingMode !== BeatBeamingMode.Auto))
  })

  it("keeps tablature, percussion and the instruments chosen for parts", function () {
    const guitar = readScore(snippetBlock("guitar-tab").textContent!)
    assert.ok(beats(guitar)[0].notes[0].isStringed)
    assert.ok(setPlaybackInstrument(guitar.tracks[0], 27))
    const storedGuitar = assertStored(guitar, "guitar")
    assert.strictEqual(storedGuitar.tracks[0].staves[0].standardNotationLineCount, 5)
    assert.deepEqual(storedGuitar.tracks[0].staves[0].stringTuning.tunings, [64, 59, 55, 50, 45, 40])

    const drums = readScore(snippetBlock("drum-tab").textContent!)
    assert.ok(setPlaybackInstrument(drums.tracks[0], 40))
    const storedDrums = assertStored(drums, "drums")
    assert.strictEqual(storedDrums.tracks[0].playbackInfo.bank, 128)
    assert.strictEqual(storedDrums.tracks[0].playbackInfo.primaryChannel, 9)
    assert.deepEqual(storedDrums.tracks[0].percussionArticulations.map(articulation => articulation.elementType),
      ["Acoustic Kick Drum", "Charley", "Snare", "Charley"])
  })

  it("keeps both staves and the second voice of the Bach excerpt when measures are added", function () {
    const score = readScore(snippetBlock("bach-prelude").textContent!)
    assert.strictEqual(score.masterBars.length, 2)
    assert.strictEqual(score.tracks[0].staves[1].bars[0].voices.length, 2)
    assert.ok(appendMeasure(score, 2))
    const stored = assertStored(score, "Bach")
    assert.strictEqual(stored.tracks[0].staves[1].bars[3].voices.length, 2)
  })

  it("keeps the sustain pedal marks of an imported file, also in older alphaTab JSON blocks", function () {
    const pitch = (step: string, octave: number, duration: number, type: string, staff: number) =>
      `<note><pitch><step>${step}</step><octave>${octave}</octave></pitch><duration>${duration}</duration><voice>${staff * 4 - 3}</voice><type>${type}</type>${duration === 3 ? "<dot/>" : ""}<staff>${staff}</staff></note>`
    const pedal = (type: string) => `<direction placement="below"><direction-type><pedal type="${type}" line="yes"/></direction-type><staff>2</staff></direction>`
    const file = `<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">
      <measure number="1"><attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time>
      <staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef></attributes>
      ${pedal("start")}${pitch("C", 5, 2, "half", 1)}${pedal("change")}${pitch("E", 5, 2, "half", 1)}<backup><duration>4</duration></backup>${pitch("C", 3, 4, "whole", 2)}</measure>
      <measure number="2">${pitch("G", 4, 4, "whole", 1)}<backup><duration>4</duration></backup>${pitch("C", 3, 3, "half", 2)}${pedal("stop")}
      <note><rest/><duration>1</duration><voice>5</voice><type>quarter</type><staff>2</staff></note></measure></part></score-partwise>`
    const score = importMusicXML(new TextEncoder().encode(file))
    const { Down, Up } = model.SustainPedalMarkerType
    const pedals = (stored: model.Score) => stored.tracks[0].staves.map(staff => staff.bars.map(bar =>
      bar.sustainPedals.map(marker => [marker.ratioPosition, marker.pedalType])))
    const expected = [[[], []], [[[0, Down], [0.5, Up], [0.5, Down]], [[0.75, Up]]]]
    assert.deepEqual(pedals(score), expected)
    assert.deepEqual(pedals(assertStored(score, "pedals")), expected)
    assert.deepEqual(pedals(readScore(serializeScore(readScore(scoreJson(score))))), expected)
  })

  it("reads a stored score larger than the import limit for files", function () {
    // The Bach excerpt with its later measures repeated, as a score grows through edits.
    const { musicXML } = JSON.parse(snippetBlock("bach-prelude").textContent!)
    const text = musicXML.replace(/<barline location="right">.*?<\/barline>/g, "")
    const body = text.slice(text.indexOf("</measure>") + "</measure>".length, text.lastIndexOf("</part>"))
    let large = text.slice(0, text.lastIndexOf("</part>"))
    while (large.length <= 8 * 1024 * 1024) large += body
    large += text.slice(text.lastIndexOf("</part>"))
    const measures = large.match(/<measure /g)!.length
    assert.strictEqual(readScore(JSON.stringify({ musicXML: large })).masterBars.length, measures)
    assert.throws(() => importMusicXML(new TextEncoder().encode(large)), /size/)
  })

  it("keeps an imported MusicXML file's music and escapes markup in text", function () {
    const score = importMusicXML(new TextEncoder().encode(phraseXml))
    assertStored(score, "import")
    score.title = "</script><p>title</p>"
    const note = findNote(score, [0, 0, 0, 0, 0, 0] as NoteAddress)!
    note.beat.lyrics = ["<b>"]
    const text = serializeScore(score)
    assert.include(text, "&lt;/script&gt;&lt;p&gt;title&lt;/p&gt;")
    assert.strictEqual(readScore(text).title, score.title)
    assertStored(score, "markup")
  })
})

mocha.run()
