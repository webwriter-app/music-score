import { model } from "../src/assets/alphatab-core"
import { hasDynamic } from "../src/model/score-model"
import { beamGroups, spell } from "../src/model/score-musicxml"

const round = (value: number, digits = 3) => Math.round(value * 10 ** digits) / 10 ** digits

// Where a note is, independent of object identity and of the order of chord tones.
function place(note: model.Note | null | undefined): string | null {
  if (!note) return null
  const { beat } = note
  return `${beat.voice.bar.staff.index}/${beat.voice.bar.index}/${beat.voice.index}/${beat.displayStart}/${beat.graceType}/${note.realValue}`
}

// The sound, the staff position, the drum tab number and the noteheads of an unpitched note.
function percussion(note: model.Note) {
  const articulation = note.beat.voice.bar.staff.track.percussionArticulations[note.percussionArticulation]
  return articulation ? [note.realValue, articulation.staffLine, articulation.id, note.style?.noteHead ?? articulation.getSymbol(note.beat.duration)]
    : [note.realValue]
}

function shownNote(note: model.Note, key: number) {
  const value = note.displayValue
  const { step, alter, octave } = spell(value, key, note.accidentalMode)
  return {
    pitch: note.realValue,
    written: note.isPercussion ? null : `${step}${alter}/${octave}`,
    string: note.isStringed ? note.string : null,
    fret: note.isStringed ? note.fret : null,
    percussion: note.isPercussion ? percussion(note) : null,
    tieTo: place(note.tieDestination),
    slurTo: place(note.slurDestination),
    hammer: note.isHammerPullOrigin,
    slideTo: note.slideTarget && note.slideOutType ? place(note.slideTarget) : null,
    staccato: note.isStaccato,
    accent: note.accentuated,
    ornament: note.ornament,
    trill: note.isTrill ? note.trillValue - note.calculateRealValue(false, false) : null,
    ghost: note.isGhost,
    dead: note.isDead,
    letRing: note.isLetRing,
    palmMute: note.isPalmMute,
    fingers: [note.leftHandFinger, note.rightHandFinger],
  }
}

function shownBeat(beat: model.Beat) {
  const { bar } = beat.voice
  const lyrics = [...beat.lyrics ?? []]
  while (lyrics.length && !lyrics.at(-1)) lyrics.pop()
  return {
    start: beat.displayStart,
    duration: beat.duration,
    dots: beat.dots,
    ticks: beat.displayDuration,
    playback: beat.playbackDuration,
    tuplet: beat.hasTuplet ? [beat.tupletNumerator, beat.tupletDenominator] : null,
    grace: beat.graceType,
    rest: beat.isRest,
    text: beat.text ?? null,
    lyrics,
    dynamic: hasDynamic(beat) ? beat.dynamics : null,
    crescendo: beat.crescendo,
    ottava: beat.ottava,
    stem: beat.preferredBeamDirection,
    chord: beat.chordId === null ? null : bar.staff.getChord(beat.chordId)?.name ?? null,
    arpeggio: beat.brushType !== model.BrushType.None,
    fermata: bar.masterBar.getFermata(beat)?.type ?? null,
    notes: beat.notes.slice().sort((a, b) => a.realValue - b.realValue).map(note => shownNote(note, bar.keySignature)),
  }
}

/** What a score sounds and looks like, without alphaTab's bookkeeping, for comparing a score before and after storage. */
export function musicalContent(score: model.Score) {
  return {
    title: score.title,
    subTitle: score.subTitle,
    artist: score.artist,
    measures: score.masterBars.map(master => ({
      time: [master.timeSignatureNumerator, master.timeSignatureDenominator, master.timeSignatureCommon],
      anacrusis: master.isAnacrusis,
      repeat: [master.isRepeatStart, master.repeatCount, master.alternateEndings],
      tempo: master.tempoAutomations.map(automation => [round(automation.value), round(automation.ratioPosition), automation.isVisible]),
      section: master.section?.marker || master.section?.text || null,
      directions: [...master.directions ?? []].sort(),
    })),
    tracks: score.tracks.map(track => ({
      name: track.name,
      shortName: track.shortName,
      sound: [track.playbackInfo.program, track.playbackInfo.bank, track.playbackInfo.volume, track.playbackInfo.balance],
      percussion: track.isPercussion,
      staves: track.staves.map(staff => ({
        tuning: staff.isPercussion ? [] : staff.stringTuning.tunings,
        capo: staff.capo,
        transposition: staff.displayTranspositionPitch,
        lines: staff.standardNotationLineCount,
        bars: staff.bars.map(bar => ({
          clef: [bar.clef, bar.clefOttava],
          key: [bar.keySignature, bar.keySignatureType],
          barLines: [bar.barLineLeft, bar.barLineRight],
          pedals: bar.sustainPedals.map(pedal => [round(pedal.ratioPosition), pedal.pedalType]).sort(([a, x], [b, y]) => a - b || y - x),
          voices: bar.voices.filter(voice => !voice.isEmpty).map(voice => ({
            beats: voice.beats.filter(beat => !beat.isEmpty).map(shownBeat),
            beams: beamGroups(voice).map(group => group.map(beat => beat.displayStart)),
          })),
        })),
      })),
    })),
  }
}
