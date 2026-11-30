import { model } from "../assets/alphatab-core"
import { localeData } from "../assets/locale-data"

// Locale tags are resolved once; the first tag wins when two differ only in case.
const localeTags = new Map<string, string>()
for (const tag of Object.keys(localeData)) if (!localeTags.has(tag.toLowerCase())) localeTags.set(tag.toLowerCase(), tag)

function instrumentNames(locale: string): Record<string, string> | undefined {
  const tag = localeTags.get(locale.toLowerCase()) ?? localeTags.get(locale.split("-")[0].toLowerCase())
  return tag ? localeData[tag]?.instruments : undefined
}

// General MIDI program order, with zero-based numbers as stored by alphaTab.
const programs = [
  "Grand Piano", "Bright Piano", "Electric Grand Piano", "Honky-tonk Piano", "Electric Piano 1", "Electric Piano 2", "Harpsichord", "Clavinet",
  "Celesta", "Glockenspiel", "Music Box", "Vibraphone", "Marimba", "Xylophone", "Tubular Bells", "Dulcimer",
  "Drawbar Organ", "Percussive Organ", "Rock Organ", "Church Organ", "Reed Organ", "Accordion", "Harmonica", "Tango Accordion",
  "Nylon-string Guitar", "Steel-string Guitar", "Jazz Guitar", "Clean Electric Guitar", "Muted Electric Guitar", "Overdriven Guitar", "Distortion Guitar", "Guitar Harmonics",
  "Acoustic Bass", "Fingered Electric Bass", "Picked Electric Bass", "Fretless Bass", "Slap Bass 1", "Slap Bass 2", "Synth Bass 1", "Synth Bass 2",
  "Violin", "Viola", "Cello", "Contrabass", "Tremolo Strings", "Pizzicato Strings", "Orchestral Harp", "Timpani",
  "String Ensemble 1", "String Ensemble 2", "Synth Strings 1", "Synth Strings 2", "Choir Aahs", "Voice Oohs", "Synth Voice", "Orchestra Hit",
  "Trumpet", "Trombone", "Tuba", "Muted Trumpet", "French Horn", "Brass Section", "Synth Brass 1", "Synth Brass 2",
  "Soprano Sax", "Alto Sax", "Tenor Sax", "Baritone Sax", "Oboe", "English Horn", "Bassoon", "Clarinet",
  "Piccolo", "Flute", "Recorder", "Pan Flute", "Blown Bottle", "Shakuhachi", "Whistle", "Ocarina",
  "Square Lead", "Sawtooth Lead", "Calliope Lead", "Chiff Lead", "Charang Lead", "Voice Lead", "Fifths Lead", "Bass and Lead",
  "New Age Pad", "Warm Pad", "Polysynth Pad", "Choir Pad", "Bowed Pad", "Metallic Pad", "Halo Pad", "Sweep Pad",
  "Rain", "Soundtrack", "Crystal", "Atmosphere", "Brightness", "Goblins", "Echoes", "Sci-Fi",
  "Sitar", "Banjo", "Shamisen", "Koto", "Kalimba", "Bagpipe", "Fiddle", "Shanai",
  "Tinkle Bell", "Agogo", "Steel Drums", "Woodblock", "Taiko Drum", "Melodic Tom", "Synth Drum", "Reverse Cymbal",
  "Guitar Fret Noise", "Breath Noise", "Seashore", "Bird Tweet", "Telephone Ring", "Helicopter", "Applause", "Gunshot",
].map((name, program): [number, string] => [program, name])

const kits: [number, string][] = [[0, "Standard Kit"], [8, "Room Kit"], [32, "Jazz Kit"], [40, "Brush Kit"]]
const drumChannel = 9
const drumBank = 128
const channelFields = ["primaryChannel", "secondaryChannel"] as const

export function playbackInstruments(track: model.Track, locale = ""): [number, string][] {
  const names = instrumentNames(locale)
  return (track.isPercussion ? kits : programs).map(([id, name]) => [id, names?.[name] ?? name])
}

export function playbackInstrumentName(track: model.Track, locale = ""): string {
  const { program } = track.playbackInfo
  const name = track.isPercussion ? (kits.find(([id]) => id === program) ?? kits[0])[1]
    : programs[program]?.[1] ?? `GM ${program + 1}`
  return instrumentNames(locale)?.[name] ?? name
}

/**
 * alphaTab reads every drum part onto the MIDI drum channel. Give each drum part with a chosen kit (bank 128) that
 * shares it a channel of its own again, as setPlaybackInstrument does, so that its kit leaves the other parts alone.
 */
export function separateDrumKits(score: model.Score) {
  const sharing = score.tracks.filter(track => track.playbackInfo.primaryChannel === drumChannel)
  if (sharing.length < 2) return
  const reserved = new Set([drumChannel, ...score.tracks.flatMap(({ playbackInfo }) => channelFields.map(field => playbackInfo[field]))])
  for (const track of sharing) {
    if (!track.isPercussion || track.playbackInfo.bank !== drumBank) continue
    let free = 0
    while (reserved.has(free)) free++
    reserved.add(free)
    for (const field of channelFields) track.playbackInfo[field] = free
  }
}

export function setPlaybackInstrument(track: model.Track, program: number): boolean {
  if (!(track.isPercussion ? kits : programs).some(([id]) => id === program)) return false
  const { playbackInfo } = track
  const bank = track.isPercussion ? drumBank : 0
  if (playbackInfo.program === program && (playbackInfo.bank === bank
    || (track.isPercussion && playbackInfo.bank === 0 && playbackInfo.primaryChannel === drumChannel))) return false
  playbackInfo.program = program
  playbackInfo.bank = bank

  // Program and bank changes affect a whole MIDI channel. Keep this part's
  // sound independent if an imported score reused channels across parts.
  const occupied = new Set(track.score.tracks.filter(other => other !== track)
    .flatMap(({ playbackInfo }) => channelFields.map(field => playbackInfo[field])))
  const reserved = new Set([drumChannel, ...occupied, ...channelFields.map(field => playbackInfo[field])])
  const replacements = new Map()
  for (const field of channelFields) {
    const channel = playbackInfo[field]
    if (!occupied.has(channel) && (track.isPercussion || channel !== drumChannel)) continue
    if (!replacements.has(channel)) {
      let free = 0
      while (reserved.has(free)) free++
      replacements.set(channel, free)
      reserved.add(free)
    }
    playbackInfo[field] = replacements.get(channel)
  }

  // The picker sets one sound for the entire part.
  const { Instrument, Bank } = model.AutomationType
  for (const staff of track.staves) for (const bar of staff.bars) {
    for (const voice of bar.voices) for (const beat of voice.beats) {
      beat.automations = beat.automations.filter(({ type }) => type !== Instrument && type !== Bank)
    }
  }
  return true
}
