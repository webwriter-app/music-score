import { midi, model } from "../assets/alphatab-core"

// Writes the alphaTab score model as MusicXML 4.0 (score-partwise). alphaTab reads it back with its own
// MusicXML importer, so the encoding follows what that importer reads; everything else stays standard MusicXML.

const { AccentuationType, AutomationType, BarLineStyle, BeamingRules, BeatBeamingMode, BrushType, Clef, CrescendoType,
  Direction, DynamicValue, FermataType, GraceType, HarmonicType, KeySignatureType, NoteOrnament, Ottavia, PickStroke,
  SlideOutType, SustainPedalMarkerType } = model

const quarter = new midi.MidiFile().division
const steps = "CDEFGAB"
const degreeSemitones = [0, 2, 4, 5, 7, 9, 11]
const sharpOrder = [3, 0, 4, 1, 5, 2, 6]
const flatOrder = [6, 2, 5, 1, 4, 0, 3]

type Spelling = [degree: number, alter: number]
// alphaTab's spelling candidates per pitch class (ModelUtils), so notes keep the spelling they are drawn with.
const candidates: Spelling[][] = [
  [[0, 0], [1, -2], [6, 1]], [[0, 1], [1, -1], [6, 2]], [[1, 0], [0, 2], [2, -2]], [[1, 1], [2, -1], [3, -2]],
  [[2, 0], [1, 2], [3, -1]], [[3, 0], [2, 1], [4, -2]], [[3, 1], [4, -1], [2, 2]], [[4, 0], [3, 2], [5, -2]],
  [[4, 1], [5, -1]], [[5, 0], [4, 2], [6, -2]], [[5, 1], [6, -1], [0, -2]], [[6, 0], [5, 2], [0, -1]],
]
const sharpSpellings: Spelling[] = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [5, 1], [6, 0]]
const flatSpellings: Spelling[] = [[0, 0], [1, -1], [1, 0], [2, -1], [2, 0], [3, 0], [4, -1], [4, 0], [5, -1], [5, 0], [6, -1], [6, 0]]
// The alteration that a forced accidental mode asks for (NoteAccidentalMode).
const forcedAlter: Record<number, number> = { 1: 0, 2: 0, 3: 1, 4: 2, 5: -1, 6: -2 }

function keyAlter(key: number, degree: number): number {
  if (key > 0) return sharpOrder.indexOf(degree) < key ? 1 : 0
  if (key < 0) return flatOrder.indexOf(degree) < -key ? -1 : 0
  return 0
}

export function spell(value: number, key: number, mode: number): { step: string, alter: number, octave: number } {
  const chroma = ((value % 12) + 12) % 12
  let spelling = candidates[chroma].find(([degree, alter]) => keyAlter(key, degree) === alter)
    ?? (key < 0 ? flatSpellings : sharpSpellings)[chroma]
  const forced = forcedAlter[mode]
  if (forced !== undefined) spelling = candidates[chroma].find(([, alter]) => alter === forced) ?? spelling
  const [degree, alter] = spelling
  return { step: steps[degree], alter, octave: Math.floor((value - degreeSemitones[degree] - alter) / 12) - 1 }
}

const typeNames = new Map<number, string>([
  [-4, "long"], [-2, "breve"], [1, "whole"], [2, "half"], [4, "quarter"], [8, "eighth"], [16, "16th"], [32, "32nd"],
  [64, "64th"], [128, "128th"], [256, "256th"],
])
const dynamicNames = new Map<number, string>(Object.entries(DynamicValue)
  .filter((entry): entry is [string, number] => typeof entry[1] === "number")
  .map(([name, value]) => [value, name.toLowerCase()]))
const fermataNames: Record<number, string> = { [FermataType.Short]: "angled", [FermataType.Medium]: "normal", [FermataType.Long]: "square" }
const barStyles: Record<number, string> = {
  [BarLineStyle.Dashed]: "dashed", [BarLineStyle.Dotted]: "dotted", [BarLineStyle.Heavy]: "heavy",
  [BarLineStyle.HeavyHeavy]: "heavy-heavy", [BarLineStyle.HeavyLight]: "heavy-light", [BarLineStyle.LightHeavy]: "light-heavy",
  [BarLineStyle.LightLight]: "light-light", [BarLineStyle.None]: "none", [BarLineStyle.Regular]: "regular",
  [BarLineStyle.Short]: "short", [BarLineStyle.Tick]: "tick",
}
const clefSigns: Record<number, [sign: string, line?: number]> = {
  [Clef.Neutral]: ["percussion"], [Clef.C3]: ["C", 3], [Clef.C4]: ["C", 4], [Clef.F4]: ["F", 4], [Clef.G2]: ["G", 2],
}
const clefOctaves: Record<number, number> = { [Ottavia._15ma]: 2, [Ottavia._8va]: 1, [Ottavia._8vb]: -1, [Ottavia._15mb]: -2 }
// <octave-shift> spans: "down" shows the notes lower than they sound (8va).
const octaveShifts: Record<number, [type: string, size: number]> = {
  [Ottavia._15ma]: ["down", 15], [Ottavia._8va]: ["down", 8], [Ottavia._8vb]: ["up", 8], [Ottavia._15mb]: ["up", 15],
}
/** MusicXML notehead names and the SMuFL symbols alphaTab's importer draws for them: whole, half and shorter notes. */
export const noteheadSymbols: [name: string, whole: number, half: number, filled: number][] = [
  ["normal", 57506, 57507, 57508], ["x", 57511, 57512, 57513], ["circle-x", 57521, 57522, 57523], ["cross", 57517, 57518, 57519],
  ["diamond", 57560, 57561, 57563], ["triangle", 57531, 57532, 57534], ["inverted triangle", 57540, 57541, 57543],
  ["rectangle", 57528, 57528, 57529], ["slash", 57602, 57603, 57601], ["slashed", 57555, 57553, 57551],
  ["back slashed", 57556, 57554, 57552], ["circled", 57574, 57573, 57572], ["cluster", 57641, 57642, 57643],
  ["none", 57509, 57509, 57509], ["circle dot", 57621, 57621, 57621],
]

// The <notehead> that makes alphaTab's importer draw this symbol at this duration.
function noteheadElement(symbol: number, duration: model.Duration, ghost: boolean): string {
  const row = noteheadSymbols.find(([, ...symbols]) => symbols.includes(symbol)) ?? noteheadSymbols[0]
  const [name, whole, half, filled] = row
  const long = duration === model.Duration.Whole || duration === model.Duration.Half
  const fill = symbol === filled && long && half !== filled ? ' filled="yes"'
    : symbol !== filled && !long && (symbol === half || symbol === whole) ? ' filled="no"' : ""
  return `<notehead${fill}${ghost ? ' parentheses="yes"' : ""}>${name}</notehead>`
}

const jumps: Record<number, [words: string, sound: string]> = {
  [Direction.TargetFine]: ["Fine", 'fine="yes"'],
  [Direction.JumpDaCapo]: ["D.C.", 'dacapo="yes"'], [Direction.JumpDaCapoAlCoda]: ["D.C. al Coda", 'dacapo="yes"'],
  [Direction.JumpDaCapoAlFine]: ["D.C. al Fine", 'dacapo="yes"'],
  [Direction.JumpDalSegno]: ["D.S.", 'dalsegno="segno"'], [Direction.JumpDalSegnoAlCoda]: ["D.S. al Coda", 'dalsegno="segno"'],
  [Direction.JumpDalSegnoAlFine]: ["D.S. al Fine", 'dalsegno="segno"'], [Direction.JumpDaCoda]: ["To Coda", 'tocoda="coda"'],
}

// Fields alphaTab computes when it finishes a score but does not declare.
type FinishedMasterBar = model.MasterBar & { actualBeamingRules?: model.BeamingRules, anacrusisOffset: number }
type FinishedBar = model.Bar & { shortestDuration: model.Duration }
type Rules = model.BeamingRules & { findRule(shortestDuration: model.Duration): [model.Duration, number[]] }
const createRules = (BeamingRules as unknown as {
  createSimple(numerator: number, denominator: number, duration: model.Duration, groups: number[]): Rules
}).createSimple

// Characters XML 1.0 does not allow, including unpaired surrogates.
const invalidXml = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g
const xmlText = (value: string) => value.replace(invalidXml, "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
const xmlAttribute = (value: string) => xmlText(value).replaceAll('"', "&quot;")
const element = (name: string, value: string | number) => `<${name}>${xmlText(String(value))}</${name}>`
const decimal = (value: number) => String(Math.round(value * 100) / 100)

function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b]
  return a
}

// The beaming that alphaTab draws (BarHelpers and BeamingHelper), so that explicit <beam> elements reproduce it.
const defaultBeamingRules = new Map([
  [2, 16, 16, [1, 1]], [1, 8, 8, [1]], [1, 4, 4, [1]], [3, 16, 16, [3]], [4, 16, 16, [2, 2]], [2, 8, 8, [1, 1]],
  [5, 16, 16, [3, 2]], [6, 16, 16, [3, 3]], [3, 8, 8, [3]], [4, 8, 8, [2, 2]], [2, 4, 4, [1, 1]], [9, 16, 16, [3, 3, 3]],
  [5, 8, 8, [3, 2]], [12, 16, 16, [3, 3, 3, 3]], [6, 8, 8, [3, 3]], [3, 4, 4, [1, 1, 1]], [7, 8, 8, [4, 3]],
  [8, 8, 8, [3, 3, 2]], [4, 4, 4, [1, 1, 1, 1]], [9, 8, 8, [3, 3, 3]], [10, 8, 8, [4, 3, 3]], [5, 4, 4, [1, 1, 1, 1, 1]],
  [12, 8, 8, [3, 3, 3, 3]], [6, 4, 4, [1, 1, 1, 1, 1, 1]], [15, 8, 8, [3, 3, 3, 3, 3]], [8, 4, 4, [1, 1, 1, 1, 1, 1, 1, 1]],
  [18, 8, 8, [3, 3, 3, 3, 3, 3]],
].map(([numerator, denominator, duration, groups]) => [`${numerator}_${denominator}`,
  createRules(numerator as number, denominator as number, duration as model.Duration, groups as number[])]))

function beamingRules(master: FinishedMasterBar): Rules {
  if (master.actualBeamingRules) return master.actualBeamingRules as Rules
  const key = `${master.timeSignatureNumerator}_${master.timeSignatureDenominator}`
  let rules = defaultBeamingRules.get(key)
  if (!rules) {
    const division = quarter + (master.timeSignatureDenominator === 8 && master.timeSignatureNumerator % 3 === 0 ? quarter / 2 : 0)
    const count = Math.ceil(master.calculateDuration(false) / division)
    rules = createRules(master.timeSignatureNumerator, master.timeSignatureDenominator, model.Duration.Eighth,
      Array.from({ length: count }, () => division / quarter * 2))
    defaultBeamingRules.set(key, rules)
  }
  return rules
}

function groupLookup(bar: FinishedBar): (start: number) => number {
  const master = bar.masterBar as FinishedMasterBar
  const [duration, groups] = beamingRules(master).findRule(bar.shortestDuration)
  const total = master.calculateDuration(false)
  const division = quarter * 4 / duration
  const count = total / division
  if (count < 0 || !groups.length) return start => start
  const slots: number[] = []
  let group = 0
  let remaining = groups[0]
  for (let i = 0; i < count; i++) {
    if (group < groups.length) {
      slots.push(group)
      if (--remaining <= 0 && ++group < groups.length) remaining = groups[group]
    } else slots.push(group++)
  }
  return start => slots[Math.floor((start % total) / division)]
}

function canJoin(b1: model.Beat, b2: model.Beat, group: (start: number) => number): boolean {
  if (b1.graceType !== b2.graceType || b1.graceType === GraceType.BendGrace || b1.deadSlapped || b2.deadSlapped) return false
  if (b1.graceType !== GraceType.None) return true
  if (b1.voice.bar !== b2.voice.bar) return false
  const short = (duration: model.Duration) => duration > model.Duration.Quarter
  if (!short(b1.duration) || !short(b2.duration)) return b1.playbackStart === b2.playbackStart
  if (b1.tupletGroup !== b2.tupletGroup) return false
  if (b1.hasTuplet && b2.hasTuplet && b1.tupletGroup?.isFull) return true
  const offset = (b1.voice.bar.masterBar as FinishedMasterBar).anacrusisOffset
  return group(b1.playbackStart + offset) === group(b2.playbackStart + offset)
}

// The beam groups of a voice: the beats (not rests) that alphaTab draws under one beam.
export function beamGroups(voice: model.Voice, forced = true): model.Beat[][] {
  const group = groupLookup(voice.bar as FinishedBar)
  const groups: model.Beat[][] = []
  let main: model.Beat[] | null = null
  let grace: model.Beat[] | null = null
  const accepts = (members: model.Beat[], beat: model.Beat) => {
    const last = members.at(-1)!
    const mode = forced ? last.beamingMode : BeatBeamingMode.Auto
    return mode === BeatBeamingMode.ForceMergeWithNext || (mode !== BeatBeamingMode.ForceSplitToNext && canJoin(last, beat, group))
  }
  for (const beat of voice.beats) {
    if (beat.isEmpty) continue
    const isGrace = beat.graceType !== GraceType.None
    if (!isGrace) grace = null
    let current: model.Beat[] | null = isGrace ? grace : main
    if (current && accepts(current, beat)) {
      // A group that holds only a rest takes the first note in its place, later rests do not join.
      if (!beat.isRest) {
        if (current.length === 1 && current[0].isRest) current[0] = beat
        else current.push(beat)
      }
    } else {
      current = [beat]
      groups.push(current)
      if (isGrace) grace = current
      else main = current
    }
  }
  return groups.filter(members => members.length > 1)
}

const flags = (beat: model.Beat) => Math.max(0, Math.log2(beat.duration / 4))

function beamElements(members: model.Beat[]): Map<model.Beat, string> {
  const beams = new Map<model.Beat, string>()
  for (const [index, beat] of members.entries()) {
    const previous = members[index - 1]
    const next = members[index + 1]
    let text = `<beam number="1">${!previous ? "begin" : next ? "continue" : "end"}</beam>`
    for (let level = 2; level <= flags(beat); level++) {
      const before = previous && flags(previous) >= level
      const after = next && flags(next) >= level
      const value = before && after ? "continue" : before ? "end" : after ? "begin" : previous ? "backward hook" : "forward hook"
      text += `<beam number="${level}">${value}</beam>`
    }
    beams.set(beat, text)
  }
  return beams
}

// Without <beam> elements alphaTab beams a staff by its rules. Write them where the score beams otherwise.
function needsExplicitBeams(staff: model.Staff): boolean {
  const key = (groups: model.Beat[][]) => groups.map(members => members.map(beat => beat.index).join(",")).join("/")
  return staff.bars.some(bar => (bar.masterBar as FinishedMasterBar).actualBeamingRules
    || bar.voices.some(voice => key(beamGroups(voice)) !== key(beamGroups(voice, false))))
}

// Whether alphaTab shows the dynamic marking of a beat (see hasDynamic in score-model).
function showsDynamic(beat: model.Beat): boolean {
  if (beat.voice.bar.staff.track.score.stylesheet.hideDynamics || beat.isEmpty || beat.voice.isEmpty) return false
  if (beat.showDynamics !== undefined) return beat.showDynamics
  if (beat.isRest) return false
  let previous = beat.previousBeat
  while (previous?.isRest) previous = previous.previousBeat
  return !previous || beat.dynamics !== previous.dynamics
}

// Numbers for spans that can overlap within a part (slurs, wedges, octave shifts), 1 to 16.
class Numbers {
  #used = new Set<number>()
  take(): number {
    let number = 1
    while (this.#used.has(number) && number < 16) number++
    this.#used.add(number)
    return number
  }
  release(number: number) {
    this.#used.delete(number)
  }
}

function transposeElement(semitones: number, staff?: number): string {
  const octave = Math.trunc(semitones / 12)
  const chromatic = semitones - octave * 12
  return `<transpose${staff ? ` number="${staff}"` : ""}>${element("chromatic", chromatic)}${octave ? element("octave-change", octave) : ""}</transpose>`
}

function tuningElement(staff: model.Staff, number: number | undefined): string {
  const tunings = staff.stringTuning.tunings
  let text = `<staff-details${number ? ` number="${number}"` : ""}>${element("staff-lines", tunings.length)}`
  for (const [index, pitch] of tunings.entries()) {
    const { step, alter, octave } = spell(pitch, 0, 0)
    text += `<staff-tuning line="${tunings.length - index}">${element("tuning-step", step)}${alter ? element("tuning-alter", alter) : ""}${element("tuning-octave", octave)}</staff-tuning>`
  }
  return text + (staff.capo ? element("capo", staff.capo) : "") + "</staff-details>"
}

function harmonyElement(chord: model.Chord): string {
  const match = /^([A-G])(bb|##|b|#|♭|♯)?(.*)$/su.exec(chord.name.trim())
  if (!match) return ""
  const [, step, accidental = "", kind] = match
  const alter = { "": 0, "#": 1, "♯": 1, "##": 2, b: -1, "♭": -1, bb: -2 }[accidental] ?? 0
  let text = `<harmony><root>${element("root-step", step)}${alter ? element("root-alter", alter) : ""}</root><kind text="${xmlAttribute(kind)}">${kind ? "other" : "major"}</kind>`
  const strings = chord.strings.filter(fret => fret >= 0)
  if (chord.showDiagram && strings.length) {
    const first = Math.max(1, chord.firstFret)
    text += `<frame>${element("frame-strings", chord.strings.length)}${element("frame-frets", Math.max(4, Math.max(...strings) - first + 1))}`
      + (chord.firstFret > 1 ? `<first-fret>${first}</first-fret>` : "")
    for (const [index, fret] of chord.strings.entries()) {
      if (fret >= 0) text += `<frame-note>${element("string", index + 1)}${element("fret", fret)}</frame-note>`
    }
    text += "</frame>"
  }
  return text + "</harmony>"
}

function fingering(finger: model.Fingers, frets: boolean): string | null {
  if (finger < -1 || finger > 4) return null
  if (finger === -1) return "0"
  return frets ? (finger === 0 ? "T" : String(finger)) : String(finger + 1)
}

type PartContext = {
  id: string
  track: model.Track
  scale: number
  numbers: Numbers
  slurs: Map<model.Note, number>
  wedges: Map<string, number>
  shifts: Map<string, number>
  verses: Set<number>
  continued: Map<string, boolean>
  explicitBeams: boolean
}

function lyricElements(beat: model.Beat, part: PartContext, voice: number): string {
  let text = ""
  for (const [index, lyric] of (beat.lyrics ?? []).entries()) {
    if (!lyric) continue
    const number = index + 1
    // alphaTab reads verses in the order they first appear, so lower verses come first.
    for (let verse = 1; verse < number; verse++) {
      if (!part.verses.has(verse)) text += `<lyric number="${verse}"><text></text></lyric>`
      part.verses.add(verse)
    }
    part.verses.add(number)
    // A trailing hyphen joins the syllable to the next one, as alphaTab writes lyrics.
    const hyphen = lyric.length > 1 && lyric.endsWith("-")
    const key = `${voice}/${number}`
    const continued = part.continued.get(key) ?? false
    const syllabic = hyphen ? (continued ? "middle" : "begin") : continued ? "end" : "single"
    part.continued.set(key, hyphen)
    text += `<lyric number="${number}">${element("syllabic", syllabic)}${element("text", hyphen ? lyric.slice(0, -1) : lyric)}</lyric>`
  }
  return text
}

function writtenValue(note: model.Note): number {
  return note.octave * 12 + note.tone - note.beat.voice.bar.staff.displayTranspositionPitch
}

function soundingValue(note: model.Note): number {
  return note.isStringed ? note.fret + note.stringTuning : note.octave * 12 + note.tone
}

type VoiceContext = { part: PartContext, staffNumber: number | null, voiceNumber: number, beams: Map<model.Beat, string> }

function noteElement(note: model.Note, chord: boolean, voice: VoiceContext): string {
  const beat = note.beat
  const { bar } = beat.voice
  const { staff } = bar
  const { part } = voice
  let text = "<note>"
  if (beat.graceType !== GraceType.None) text += beat.graceType === GraceType.BeforeBeat ? '<grace slash="yes"/>' : "<grace/>"
  if (chord) text += "<chord/>"
  if (note.isPercussion) {
    const articulation = part.track.percussionArticulations[note.percussionArticulation]
    // The inverse of the staff position alphaTab derives from <display-step> and <display-octave>.
    const position = 38 - (articulation?.staffLine ?? 0) - (9 - (staff.standardNotationLineCount * 2 - 1))
    const octave = Math.floor(position / 7)
    text += `<unpitched>${element("display-step", steps[position - octave * 7])}${element("display-octave", octave)}</unpitched>`
  } else {
    const value = note.isStringed ? soundingValue(note) - staff.displayTranspositionPitch : writtenValue(note)
    const { step, alter, octave } = spell(value, bar.keySignature, note.accidentalMode)
    text += `<pitch>${element("step", step)}${alter ? element("alter", alter) : ""}${element("octave", octave)}</pitch>`
  }
  if (beat.graceType === GraceType.None) text += element("duration", Math.round(beat.displayDuration) / part.scale)
  if (note.isTieDestination) text += '<tie type="stop"/>'
  if (note.tieDestination) text += '<tie type="start"/>'
  if (note.isPercussion) text += `<instrument id="${part.id}-X${note.percussionArticulation + 1}"/>`
  text += element("voice", voice.voiceNumber)
  text += element("type", typeNames.get(beat.duration) ?? "quarter")
  text += "<dot/>".repeat(beat.dots)
  if (beat.hasTuplet) {
    text += `<time-modification>${element("actual-notes", beat.tupletNumerator)}${element("normal-notes", beat.tupletDenominator)}</time-modification>`
  }
  if (beat.preferredBeamDirection !== null) text += element("stem", (beat.preferredBeamDirection as number) === 0 ? "up" : "down")
  // alphaTab draws an unpitched note only with a named notehead.
  const articulation = note.isPercussion ? part.track.percussionArticulations[note.percussionArticulation] : undefined
  const symbol = note.style?.noteHead ?? articulation?.getSymbol(beat.duration)
  if (note.isDead && !note.isPercussion) text += `<notehead${note.isGhost ? ' parentheses="yes"' : ""}>x</notehead>`
  else if (symbol !== undefined && symbol >= 0) text += noteheadElement(symbol, beat.duration, note.isGhost)
  else if (note.isPercussion || note.isGhost) text += noteheadElement(57508, beat.duration, note.isGhost)
  if (voice.staffNumber) text += element("staff", voice.staffNumber)
  if (!chord) text += voice.beams.get(beat) ?? ""

  const notations: string[] = []
  if (note.isTieDestination) notations.push('<tied type="stop"/>')
  if (note.tieDestination) notations.push('<tied type="start"/>')
  if (note.isLetRing) notations.push('<tied type="let-ring"/>')
  if (note.slurOrigin) {
    const number = part.slurs.get(note.slurOrigin)
    if (number !== undefined) {
      notations.push(`<slur type="stop" number="${number}"/>`)
      part.slurs.delete(note.slurOrigin)
      part.numbers.release(number)
    }
  }
  if (note.slurDestination) {
    const number = part.numbers.take()
    part.slurs.set(note, number)
    notations.push(`<slur type="start" number="${number}"/>`)
  }
  if (!chord && beat.hasTuplet && beat.tupletGroup) {
    const members = beat.tupletGroup.beats
    if (members[0] === beat) notations.push('<tuplet type="start" bracket="yes"/>')
    else if (members.at(-1) === beat) notations.push('<tuplet type="stop"/>')
  }
  if (note.slideOrigin) notations.push('<slide type="stop"/>')
  if (note.slideTarget && (note.slideOutType === SlideOutType.Shift || note.slideOutType === SlideOutType.Legato)) {
    notations.push('<slide type="start"/>')
  }
  const ornaments: string[] = []
  if (note.isTrill) {
    const step = note.trillValue - note.calculateRealValue(false, false)
    ornaments.push(step === 1 ? '<trill-mark trill-step="half"/>' : step === 0 ? '<trill-mark trill-step="unison"/>' : "<trill-mark/>")
  }
  const ornament = { [NoteOrnament.Turn]: "<turn/>", [NoteOrnament.InvertedTurn]: "<inverted-turn/>",
    [NoteOrnament.UpperMordent]: "<inverted-mordent/>", [NoteOrnament.LowerMordent]: "<mordent/>" }[note.ornament as number]
  if (ornament) ornaments.push(ornament)
  if (!chord && beat.tremoloPicking) ornaments.push(`<tremolo type="single">${beat.tremoloPicking.marks}</tremolo>`)
  if (ornaments.length) notations.push(`<ornaments>${ornaments.join("")}</ornaments>`)
  const technical: string[] = []
  if (!chord && beat.pickStroke === PickStroke.Up) technical.push("<up-bow/>")
  if (!chord && beat.pickStroke === PickStroke.Down) technical.push("<down-bow/>")
  const left = fingering(note.leftHandFinger, part.track.playbackInfo.program < 0 || part.track.playbackInfo.program > 7)
  if (left) technical.push(element("fingering", left))
  const right = note.rightHandFinger >= 0 && note.rightHandFinger <= 4 ? "pimac"[note.rightHandFinger] : null
  if (right) technical.push(element("pluck", right))
  if (note.isStringed) technical.push(element("string", Math.max(1, staff.tuning.length) - note.string + 1), element("fret", note.fret))
  if (note.hammerPullOrigin) technical.push('<hammer-on type="stop"/>')
  if (note.isHammerPullOrigin) technical.push('<hammer-on type="start">H</hammer-on>')
  if (note.harmonicType === HarmonicType.Natural) technical.push("<harmonic><natural/></harmonic>")
  if (technical.length) notations.push(`<technical>${technical.join("")}</technical>`)
  const articulations: string[] = []
  if (note.accentuated === AccentuationType.Normal) articulations.push("<accent/>")
  if (note.accentuated === AccentuationType.Heavy) articulations.push("<strong-accent/>")
  if (note.accentuated === AccentuationType.Tenuto) articulations.push("<tenuto/>")
  if (note.isStaccato) articulations.push("<staccato/>")
  if (articulations.length) notations.push(`<articulations>${articulations.join("")}</articulations>`)
  if (!chord && beat.fermata) notations.push(`<fermata>${fermataNames[beat.fermata.type] ?? "normal"}</fermata>`)
  if (!chord && beat.brushType !== BrushType.None) {
    notations.push(`<arpeggiate direction="${beat.brushType === BrushType.ArpeggioUp || beat.brushType === BrushType.BrushUp ? "up" : "down"}"/>`)
  }
  if (notations.length) text += `<notations>${notations.join("")}</notations>`
  if (!chord) text += lyricElements(beat, part, voice.voiceNumber)
  if (note.isPalmMute) text += "<play><mute>palm</mute></play>"
  return text + "</note>"
}

function restElement(beat: model.Beat, voice: VoiceContext): string {
  let text = `<note><rest/>${element("duration", Math.round(beat.displayDuration) / voice.part.scale)}${element("voice", voice.voiceNumber)}`
  text += element("type", typeNames.get(beat.duration) ?? "quarter") + "<dot/>".repeat(beat.dots)
  if (beat.hasTuplet) {
    text += `<time-modification>${element("actual-notes", beat.tupletNumerator)}${element("normal-notes", beat.tupletDenominator)}</time-modification>`
  }
  if (voice.staffNumber) text += element("staff", voice.staffNumber)
  const notations: string[] = []
  if (beat.hasTuplet && beat.tupletGroup) {
    const members = beat.tupletGroup.beats
    if (members[0] === beat) notations.push('<tuplet type="start" bracket="yes"/>')
    else if (members.at(-1) === beat) notations.push('<tuplet type="stop"/>')
  }
  // A direction would mark the next note; a marking on the rest itself goes into its notations.
  const dynamic = showsDynamic(beat) ? dynamicNames.get(beat.dynamics) : undefined
  if (dynamic) notations.push(`<dynamics><${dynamic}/></dynamics>`)
  if (beat.fermata) notations.push(`<fermata>${fermataNames[beat.fermata.type] ?? "normal"}</fermata>`)
  if (notations.length) text += `<notations>${notations.join("")}</notations>`
  return text + lyricElements(beat, voice.part, voice.voiceNumber) + "</note>"
}

function directionElement(content: string, voice: VoiceContext, placement?: string, sound = "", offset = 0): string {
  return `<direction${placement ? ` placement="${placement}"` : ""}><direction-type>${content}</direction-type>`
    + `${offset ? `<offset sound="yes">${offset}</offset>` : ""}${element("voice", voice.voiceNumber)}`
    + `${voice.staffNumber ? element("staff", voice.staffNumber) : ""}${sound}</direction>`
}

// A run of beats in a voice that shares a span value (a hairpin or an octave shift), across measures.
function spanChange(beat: model.Beat, value: (beat: model.Beat) => number, neutral: number): { starts: boolean, stops: boolean } {
  const own = value(beat)
  if (own === neutral || beat.graceType !== GraceType.None) return { starts: false, stops: false }
  let previous = beat.previousBeat
  while (previous?.graceType) previous = previous.previousBeat
  let next = beat.nextBeat
  while (next?.graceType) next = next.nextBeat
  const linked = (other: model.Beat | null) => !!other && other.voice.index === beat.voice.index && value(other) === own
  return { starts: !linked(previous), stops: !linked(next) }
}

function voiceElements(voice: model.Voice, context: VoiceContext): string[] {
  const { part } = context
  const lines: string[] = []
  const staffKey = `${voice.bar.staff.index}/${voice.index}`
  const firstBeat = voice.bar.staff.track.staves[0].bars[0].voices[0].beats.find(beat => !beat.isEmpty)
  for (const beat of voice.beats) {
    if (beat.isEmpty) {
      if (beat.displayDuration > 0) {
        lines.push(`<forward>${element("duration", Math.round(beat.displayDuration) / part.scale)}${element("voice", context.voiceNumber)}`
          + `${context.staffNumber ? element("staff", context.staffNumber) : ""}</forward>`)
      }
      continue
    }
    const wedge = spanChange(beat, other => other.crescendo, CrescendoType.None)
    if (wedge.starts) {
      const number = part.numbers.take()
      part.wedges.set(staffKey, number)
      lines.push(directionElement(`<wedge type="${beat.crescendo === CrescendoType.Crescendo ? "crescendo" : "diminuendo"}" number="${number}"/>`, context, "below"))
    }
    const shift = spanChange(beat, other => other.ottava, Ottavia.Regular)
    if (shift.starts) {
      const number = part.numbers.take()
      part.shifts.set(staffKey, number)
      const [type, size] = octaveShifts[beat.ottava]
      lines.push(directionElement(`<octave-shift type="${type}" size="${size}" number="${number}"/>`, context, type === "down" ? "above" : "below"))
    }
    if (beat.chordId !== null) {
      const chord = voice.bar.staff.getChord(beat.chordId)
      const harmony = chord ? harmonyElement(chord) : ""
      if (harmony) lines.push(harmony)
    }
    for (const automation of beat.automations) {
      const { playbackInfo } = part.track
      if (automation.type === AutomationType.Instrument
        && !(beat === firstBeat && automation.value === playbackInfo.program)) {
        lines.push(`<sound><midi-instrument id="${part.id}-I1">${element("midi-program", automation.value + 1)}</midi-instrument></sound>`)
      } else if (automation.type === AutomationType.Bank && !(beat === firstBeat && automation.value === playbackInfo.bank)) {
        lines.push(`<sound><midi-instrument id="${part.id}-I1">${element("midi-bank", automation.value + 1)}</midi-instrument></sound>`)
      } else if (automation.type === AutomationType.Volume) {
        lines.push(`<sound><midi-instrument id="${part.id}-I1">${element("volume", decimal(automation.value * 100 / 16))}</midi-instrument></sound>`)
      } else if (automation.type === AutomationType.Balance) {
        lines.push(`<sound><midi-instrument id="${part.id}-I1">${element("pan", decimal(automation.value * 180 / 16 - 90))}</midi-instrument></sound>`)
      }
    }
    if (beat.text) lines.push(directionElement(element("words", beat.text), context, "above"))
    if (!beat.isRest && showsDynamic(beat)) {
      const name = dynamicNames.get(beat.dynamics)
      if (name) lines.push(directionElement(`<dynamics><${name}/></dynamics>`, context, "below"))
    }
    if (beat.isRest) lines.push(restElement(beat, context))
    else {
      // MusicXML lists chord tones from the lowest.
      const notes = beat.notes.slice().sort((a, b) => a.realValue - b.realValue)
      for (const [index, note] of notes.entries()) lines.push(noteElement(note, index > 0, context))
    }
    if (wedge.stops) {
      const number = part.wedges.get(staffKey)!
      part.numbers.release(number)
      lines.push(directionElement(`<wedge type="stop" number="${number}"/>`, context))
    }
    if (shift.stops) {
      const number = part.shifts.get(staffKey)!
      part.numbers.release(number)
      const [, size] = octaveShifts[beat.ottava]
      lines.push(directionElement(`<octave-shift type="stop" size="${size}" number="${number}"/>`, context))
    }
  }
  return lines
}

function keyElement(bar: model.Bar, number?: number): string {
  const mode = bar.keySignatureType === KeySignatureType.Minor ? "minor" : "major"
  return `<key${number ? ` number="${number}"` : ""}>${element("fifths", bar.keySignature)}${element("mode", mode)}</key>`
}

function timeElement(master: model.MasterBar): string {
  const { timeSignatureNumerator: beats, timeSignatureDenominator: type, timeSignatureCommon: common } = master
  const symbol = common && beats === 4 && type === 4 ? ' symbol="common"' : common && beats === 2 && type === 2 ? ' symbol="cut"' : ""
  return `<time${symbol}>${element("beats", beats)}${element("beat-type", type)}</time>`
}

function clefElement(bar: model.Bar, number?: number): string {
  const [sign, line] = clefSigns[bar.clef] ?? ["G", 2]
  const octave = clefOctaves[bar.clefOttava]
  return `<clef${number ? ` number="${number}"` : ""}>${element("sign", sign)}${line ? element("line", line) : ""}`
    + `${octave ? element("clef-octave-change", octave) : ""}</clef>`
}

// A staff that is shorter than the score continues with its last bar's clef and key (alphaTab fills it on reading).
const barAt = (staff: model.Staff, index: number): model.Bar | undefined => index < 0 ? undefined : staff.bars[index] ?? staff.bars.at(-1)

function attributesElement(track: model.Track, index: number, divisions: number): string {
  const master = track.score.masterBars[index]
  const previous = master.previousMasterBar
  const bars = track.staves.map(staff => barAt(staff, index)!)
  const before = track.staves.map(staff => barAt(staff, index - 1))
  const numbered = track.staves.length > 1
  let text = ""
  if (index === 0) text += element("divisions", divisions)
  const keyChanged = bars.some((bar, staff) => !before[staff] || bar.keySignature !== before[staff].keySignature
    || bar.keySignatureType !== before[staff].keySignatureType)
  if (keyChanged) {
    const same = bars.every(bar => bar.keySignature === bars[0].keySignature && bar.keySignatureType === bars[0].keySignatureType)
    text += same ? keyElement(bars[0]) : bars.map((bar, staff) => keyElement(bar, staff + 1)).join("")
  }
  if (!previous || previous.timeSignatureNumerator !== master.timeSignatureNumerator
    || previous.timeSignatureDenominator !== master.timeSignatureDenominator || previous.timeSignatureCommon !== master.timeSignatureCommon) {
    text += timeElement(master)
  }
  if (index === 0 && numbered) text += element("staves", track.staves.length)
  for (const [staff, bar] of bars.entries()) {
    if (!before[staff] || bar.clef !== before[staff].clef || bar.clefOttava !== before[staff].clefOttava) {
      text += clefElement(bar, numbered ? staff + 1 : undefined)
    }
  }
  if (index === 0) {
    for (const staff of track.staves) {
      if (staff.isPercussion || !staff.stringTuning.tunings.length) continue
      text += tuningElement(staff, numbered ? staff.index + 1 : undefined)
    }
    const transpositions = track.staves.map(staff => staff.displayTranspositionPitch)
    if (transpositions.every(value => value === transpositions[0])) {
      if (transpositions[0]) text += transposeElement(transpositions[0])
    } else {
      for (const [staff, semitones] of transpositions.entries()) if (semitones) text += transposeElement(semitones, staff + 1)
    }
  }
  return text ? `<attributes>${text}</attributes>` : ""
}

function measureDirections(master: model.MasterBar, scale: number, voice: VoiceContext): string[] {
  const lines: string[] = []
  if (master.section) lines.push(directionElement(element("rehearsal", master.section.marker || master.section.text), voice, "above"))
  for (const direction of master.directions ?? []) {
    if (direction === Direction.TargetSegno) lines.push(directionElement("<segno/>", voice, "above", '<sound segno="segno"/>'))
    else if (direction === Direction.TargetCoda) lines.push(directionElement("<coda/>", voice, "above", '<sound coda="coda"/>'))
    else if (jumps[direction]) {
      const [words, sound] = jumps[direction]
      lines.push(directionElement(element("words", words), voice, "above", `<sound ${sound}/>`))
    }
  }
  const total = master.calculateDuration(false)
  for (const automation of master.tempoAutomations) {
    if (automation.type !== AutomationType.Tempo || !(automation.value > 0)) continue
    const offset = Math.round(automation.ratioPosition * total / scale)
    const bpm = decimal(automation.value)
    const metronome = `<metronome${automation.isVisible ? "" : ' print-object="no"'}>`
    lines.push(directionElement(`${metronome}<beat-unit>quarter</beat-unit>${element("per-minute", bpm)}</metronome>`, voice, "above",
      `<sound tempo="${bpm}"/>`, offset))
  }
  return lines
}

// The sustain pedal marks of a staff's bar, in the order alphaTab's importer keeps them. A held pedal is not a change.
function sustainPedals(bar: model.Bar | undefined): model.SustainPedalMarker[] {
  const order = (pedal: model.SustainPedalMarker) => pedal.pedalType === SustainPedalMarkerType.Up ? 0 : 1
  return (bar?.sustainPedals ?? []).filter(pedal => pedal.pedalType !== SustainPedalMarkerType.Hold)
    .sort((a, b) => a.ratioPosition - b.ratioPosition || order(a) - order(b))
}

// Pedal marks at their place in the measure; each staff numbers its own so that they never pair across staves.
function pedalDirections(track: model.Track, index: number, part: PartContext): string[] {
  const numbered = track.staves.length > 1
  const total = track.score.masterBars[index].calculateDuration(false)
  return track.staves.flatMap(staff => {
    const voice: VoiceContext = { part, staffNumber: numbered ? staff.index + 1 : null, voiceNumber: staff.index * 4 + 1, beams: new Map() }
    return sustainPedals(staff.bars[index]).map(pedal => directionElement(
      `<pedal type="${pedal.pedalType === SustainPedalMarkerType.Up ? "stop" : "start"}" number="${staff.index + 1}"/>`,
      voice, "below", "", Math.round(pedal.ratioPosition * total) / part.scale))
  })
}

function barlineElements(track: model.Track, index: number, location: "left" | "right"): string {
  const master = track.score.masterBars[index]
  const bar = track.staves[0].bars[index]
  const styleValue = location === "left" ? bar?.barLineLeft : bar?.barLineRight
  const style = barStyles[styleValue ?? BarLineStyle.Automatic]
    ?? (location === "right" && master.isDoubleBar && master.repeatCount <= 0 ? "light-light" : "")
  let ending = ""
  let repeat = ""
  const endings = master.alternateEndings
  if (location === "left") {
    if (master.isRepeatStart) repeat = '<repeat direction="forward"/>'
    if (endings && master.previousMasterBar?.alternateEndings !== endings) {
      ending = `<ending number="${endingNumbers(endings)}" type="start"/>`
    }
  } else {
    // alphaTab draws repeat signs and double bars on automatic bar lines; an explicit bar-style would override them.
    if (master.repeatCount > 0) repeat = `<repeat direction="backward"${master.repeatCount !== 2 ? ` times="${master.repeatCount}"` : ""}/>`
    if (endings && master.nextMasterBar?.alternateEndings !== endings) {
      ending = `<ending number="${endingNumbers(endings)}" type="${master.repeatCount > 0 ? "stop" : "discontinue"}"/>`
    }
  }
  if (!style && !ending && !repeat) return ""
  return `<barline location="${location}">${style ? element("bar-style", style) : ""}${ending}${repeat}</barline>`
}

function endingNumbers(flags: number): string {
  const numbers: number[] = []
  for (let bit = 0; bit < 8; bit++) if (flags & (1 << bit)) numbers.push(bit + 1)
  return numbers.join(",")
}

function partList(score: model.Score): string[] {
  const lines = ["  <part-list>"]
  for (const track of score.tracks) {
    const id = `P${track.index + 1}`
    const { playbackInfo } = track
    let text = `    <score-part id="${id}">${element("part-name", track.name)}`
    if (track.shortName) text += element("part-abbreviation", track.shortName)
    const name = track.isPercussion ? "Drums" : track.name || "Instrument"
    text += `<score-instrument id="${id}-I1">${element("instrument-name", name)}</score-instrument>`
    for (const [index, articulation] of track.percussionArticulations.entries()) {
      text += `<score-instrument id="${id}-X${index + 1}">${element("instrument-name", articulation.elementType || `GM ${articulation.outputMidiNumber + 1}`)}</score-instrument>`
    }
    text += `<midi-instrument id="${id}-I1">`
    if (playbackInfo.bank) text += element("midi-bank", playbackInfo.bank + 1)
    text += element("midi-program", playbackInfo.program + 1)
    text += element("volume", decimal(playbackInfo.volume * 100 / 16)) + element("pan", decimal(playbackInfo.balance * 180 / 16 - 90))
    text += "</midi-instrument>"
    for (const [index, articulation] of track.percussionArticulations.entries()) {
      text += `<midi-instrument id="${id}-X${index + 1}">${element("midi-unpitched", articulation.outputMidiNumber + 1)}</midi-instrument>`
    }
    lines.push(text + "</score-part>")
  }
  lines.push("  </part-list>")
  return lines
}

function partElements(track: model.Track, scale: number): string[] {
  const id = `P${track.index + 1}`
  const part: PartContext = {
    id, track, scale, numbers: new Numbers(), slurs: new Map(), wedges: new Map(), shifts: new Map(), verses: new Set(),
    // The importer reads a part with <beam> elements as beamed only where they say so, in all its staves.
    continued: new Map(), explicitBeams: track.staves.some(needsExplicitBeams),
  }
  const lines = [`  <part id="${id}">`]
  const numbered = track.staves.length > 1
  const score = track.score
  const anacrusis = score.masterBars[0]?.isAnacrusis ? 1 : 0
  for (const master of score.masterBars) {
    const index = master.index
    lines.push(`    <measure number="${index + 1 - anacrusis}"${master.isAnacrusis ? ' implicit="yes"' : ""}>`)
    const body: string[] = []
    if (index > 0 && track.lineBreaks?.has(index)) body.push('<print new-system="yes"/>')
    const left = barlineElements(track, index, "left")
    if (left) body.push(left)
    const attributes = attributesElement(track, index, quarter / scale)
    if (attributes) body.push(attributes)
    // Silent voices are left out: alphaTab fills them again, and a <backup> needs a note before it.
    const voices = track.staves.flatMap(staff => staff.bars[index]?.voices.filter(voice => !voice.isEmpty) ?? [])
    const contexts = voices.map((voice): VoiceContext => ({
      part, staffNumber: numbered ? voice.bar.staff.index + 1 : null, voiceNumber: voice.bar.staff.index * 4 + voice.index + 1,
      beams: part.explicitBeams ? new Map(beamGroups(voice).flatMap(members => [...beamElements(members)])) : new Map(),
    }))
    if (track.index === 0) {
      body.push(...measureDirections(master, scale, contexts[0] ?? { part, staffNumber: numbered ? 1 : null, voiceNumber: 1, beams: new Map() }))
    }
    body.push(...pedalDirections(track, index, part))
    let position = 0
    for (const [order, voice] of voices.entries()) {
      if (position > 0) body.push(`<backup>${element("duration", position / scale)}</backup>`)
      body.push(...voiceElements(voice, contexts[order]))
      position = voice.beats.reduce((end, beat) => Math.max(end, Math.round(beat.displayStart + beat.displayDuration)), 0)
    }
    const right = barlineElements(track, index, "right")
    if (right) body.push(right)
    lines.push(...body.map(line => "      " + line), "    </measure>")
  }
  lines.push("  </part>")
  return lines
}

// The largest tick unit that measures every duration and offset written, so <divisions> stays small.
function tickUnit(score: model.Score): number {
  let unit = quarter
  for (const master of score.masterBars) {
    const total = master.calculateDuration(false)
    for (const automation of master.tempoAutomations) unit = gcd(unit, Math.round(automation.ratioPosition * total))
  }
  for (const track of score.tracks) for (const staff of track.staves) for (const bar of staff.bars) {
    const total = bar.masterBar.calculateDuration(false)
    for (const pedal of sustainPedals(bar)) unit = gcd(unit, Math.round(pedal.ratioPosition * total))
    for (const voice of bar.voices) for (const beat of voice.beats) {
      if (beat.graceType === GraceType.None) unit = gcd(unit, Math.round(beat.displayDuration))
      unit = gcd(unit, Math.round(beat.displayStart))
    }
  }
  return unit || 1
}

/** MusicXML 4.0 (score-partwise) text of a finished alphaTab score. */
export function writeMusicXML(score: model.Score): string {
  const scale = tickUnit(score)
  // No XML declaration: the text may then be indented inside its data block and still be well-formed.
  const lines = [
    '<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">',
    '<score-partwise version="4.0">',
  ]
  if (score.title) lines.push(`  <work>${element("work-title", score.title)}</work>`)
  const identification = [
    score.artist && `<creator type="composer">${xmlText(score.artist)}</creator>`,
    score.music && `<creator type="arranger">${xmlText(score.music)}</creator>`,
    score.words && `<creator type="lyricist">${xmlText(score.words)}</creator>`,
    score.copyright && element("rights", score.copyright),
    (score.tab || score.notices) && `<encoding>${score.tab ? element("encoder", score.tab) : ""}${score.notices ? element("encoding-description", score.notices) : ""}</encoding>`,
  ].filter(Boolean)
  if (identification.length) lines.push(`  <identification>${identification.join("")}</identification>`)
  if (score.subTitle) lines.push(`  <credit page="1">${element("credit-type", "subtitle")}${element("credit-words", score.subTitle)}</credit>`)
  lines.push(...partList(score))
  for (const track of score.tracks) lines.push(...partElements(track, scale))
  lines.push("</score-partwise>", "")
  return lines.join("\n")
}
