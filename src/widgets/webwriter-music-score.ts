import { PermissionsCore } from "@webwriter/widget/permissions"
import { blankScore, exportGuitarPro, exportMidi, importMusicXML, localizeLabels, readScore, serializeScore } from "../model/score-model"
import { applyScoreType, defaultScoreType, scoreScales, scoreTypes } from "../model/score-notation"
import { languageAncestors, messages, optionFor, readerEditingLabel, sizeOption, typeOption } from "../model/messages"
import { ScoreSession } from "../components/score-session"
import { template } from "../components/score-template"
import type { model } from "../assets/alphatab-core"
import type { Notice, Ui } from "../components/score-shared"

const accept = ".musicxml,.xml,.mxl"
// The score is MusicXML. Older documents hold alphaTab JSON, which is read as before and becomes MusicXML on the next write.
const dataSelector = 'script:is([type="application/xml"], [type="application/json"])[slot="data"]:is([data-music-score], [data-musical-score]):not([src])'
const labelsSelector = 'script[type="application/json"][slot="data"][data-music-score-labels]:not([src])'

// The widget is a plain element without Lit, so the registration decorator is this small one.
function customElement(tag: string) {
  return (target: CustomElementConstructor, context: ClassDecoratorContext) => {
    context.addInitializer(() => customElements.define(tag, target))
  }
}

/**
 * Engraved sheet music that readers play back with instrument sounds and, unless `no-reader-editing` is set, edit in
 * place: a melody to sing or play, a passage to analyze, a guitar riff, a drum groove or a jianpu tune. It has no
 * answer key and publishes no value. The score is one child
 * `<script type="application/xml" slot="data" data-music-score>` holding a MusicXML 4.0 `score-partwise` document
 * (what the widget reads well is in the authoring guide); without it the widget shows one empty 4/4 bar. `type` only
 * changes how the same score is drawn. Authors can also import a MusicXML file (`.musicxml`, `.xml`, `.mxl`, up to
 * 8 MiB), which replaces the whole score, and export the score as MIDI or Guitar Pro 7.
 *
 * @attr {"standard" | "guitar-tab" | "drum-tab" | "jianpu"} [type="standard"] - "standard" staff notation, "guitar-tab" guitar tablature instead (stored strings and frets, or found for a six-string guitar in standard tuning), "drum-tab" tablature for percussion parts, "jianpu" numbered notation. Staves that cannot be shown so stay standard, and a notice says so.
 * @attr {"compact" | "normal" | "spacious"} [size="normal"] - Scale of the engraving: "compact" (70 %), "normal" (80 %, default) or "spacious" (100 %). Unknown values mean "normal".
 * @attr {boolean} no-reader-editing - Present: readers can only view and play the score; only authors edit it. Absent (default): readers can also edit the notes on their page.
 * @attr {string} lang - Language of the controls and instrument names, such as "de" or "pt-BR". Defaults to the nearest `lang` of an ancestor; the score content itself is not translated.
 * @attr contenteditable - Set by WebWriter while the document is being edited, to enable authoring. Do not write it in content.
 *
 * @data {https://raw.githubusercontent.com/w3c/musicxml/v4.0/schema/musicxml.xsd} script[type="application/xml"][slot="data"][data-music-score] - The score as MusicXML 4.0 `score-partwise` text. Older documents hold alphaTab JSON (`type="application/json"`, `{"format":"alphatab-1",…}`) or mark the block `data-musical-score`; the widget still reads them and writes MusicXML into the same element on the next edit.
 * @data {schemas/score-labels.schema.json} script[type="application/json"][slot="data"][data-music-score-labels] - Translations of the title, subtitle, composer and part names of an inserted example, used by the snippets only. Removed on the first edit; leave it out of new content.
 *
 * @part sheet - The paper the score is engraved on (a white sheet with black ink).
 * @part notice - The status line that reports an unreadable score or a notation change.
 *
 * @cssprop --ww-text-color - Text color of the controls and the status line (default: inherited).
 * @cssprop --ww-font-family - Font of the controls and the status line (default: system-ui).
 * @cssprop --ww-theme-accent-1 - Color of the selection, the playback cursor and the focus ring; it is drawn on white, so give it enough contrast.
 *
 * @fires optionschange - Bubbles when the interface language changes, so that the editor reloads the localized `options`.
 */
@customElement("webwriter-music-score")
export class WebwriterMusicScore extends HTMLElement {
  /** File types WebWriter can turn into this widget, mapped to the method that reads them (MusicXML only). */
  static convertFrom = { ".musicxml": "importScoreFile", ".mxl": "importScoreFile", ".xml": "importScoreFile" }
  /** File types WebWriter can export this widget as, mapped to the method that writes them (MIDI and Guitar Pro 7). */
  static convertTo = { "audio/midi": "exportMidiFile", ".gp": "exportGuitarProFile" }
  static observedAttributes = ["contenteditable", "lang", "type", "size", "no-reader-editing"]

  #permissions = new PermissionsCore(this)

  /** The side-panel controls WebWriter shows for this widget: `type`, `size` and reader editing, labeled in the widget's language. */
  get options() {
    return {
      type: optionFor(this, typeOption),
      size: optionFor(this, sizeOption),
      allowReaderEditing: {
        type: Boolean,
        attribute: "no-reader-editing",
        inverted: true,
        label: readerEditingLabel(this),
      },
    }
  }

  /** Whether readers can edit this score (default true). The inverse of the `no-reader-editing` attribute, which setting it toggles. */
  get allowReaderEditing(): boolean {
    return !this.hasAttribute("no-reader-editing")
  }

  set allowReaderEditing(allowed: boolean) {
    this.toggleAttribute("no-reader-editing", !allowed)
  }

  /** The toolbar action WebWriter offers: `importMusicXML`, a file picker for `.musicxml`, `.xml` and `.mxl`. */
  get actions() {
    return { importMusicXML: { label: { _: messages(this).importScore }, input: { type: "file", accept } } }
  }

  /** The notation in effect: the `type` attribute when it is a known value, otherwise "standard". Read-only: set the attribute to change it. */
  get type(): string {
    const type = this.getAttribute("type")
    return type !== null && scoreTypes.includes(type) ? type : defaultScoreType
  }

  /** The scale in effect: the `size` attribute when it is a known value, otherwise "normal". Read-only: set the attribute to change it. */
  get size(): "compact" | "normal" | "spacious" {
    const size = this.getAttribute("size")
    return size !== null && Object.hasOwn(scoreScales, size) ? size as keyof typeof scoreScales : "normal"
  }

  #ui: Ui
  #session: ScoreSession
  #focusListeners: AbortController | null = null
  #focusCheck: ReturnType<typeof setTimeout> | undefined
  #importRequest = 0
  #observer = new MutationObserver(() => this.#sync())
  #languageObserver = new MutationObserver(() => this.#refreshLanguage())

  #refreshLanguage() {
    this.#session.view.placeGutter()
    this.#session.points.labelPoints()
    this.#session.completion.refreshCompletion()
    this.#updateControls()
    this.dispatchEvent(new Event("optionschange", { bubbles: true }))
  }

  constructor() {
    super()
    const element = this
    const permissions = this.#permissions
    const shadow = this.attachShadow({ mode: "open" })
    shadow.innerHTML = template
    this.#ui = Object.fromEntries(Array.from(shadow.querySelectorAll("[id]"), node => [node.id, node])) as unknown as Ui
    const ui = this.#ui
    this.#session = new ScoreSession(this, ui, {
      get type() { return element.type },
      get size() { return element.size },
      get editing() { return element.allowReaderEditing || permissions.editing },
      updateControls: () => this.#updateControls(),
      sync: keepSelection => this.#sync(keepSelection),
      writeScore: (text, keepSelection) => this.#writeScore(text, keepSelection),
      dataBlock: () => this.#dataBlock(),
      labelsBlock: () => this.#labelsBlock(),
    })
    this.addEventListener("focusin", () => this.#updateFocus())
    this.addEventListener("focusout", () => {
      // Let focus settle when the popover closes or a score control is rebuilt.
      clearTimeout(this.#focusCheck)
      this.#focusCheck = setTimeout(() => this.#updateFocus(), 0)
    })
    ui.surface.addEventListener("click", event => {
      if (!this.#session.editing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      const target = event.target as Node | null
      if (target === ui.surface || target === ui.sheet || ui.score.contains(target)) {
        ui.surface.focus({ preventScroll: true })
      }
    })
    ui.play.addEventListener("click", () => this.#session.state.api?.playPause())
    ui.stop.addEventListener("click", () => this.#session.state.api?.stop())
    ui.targets.addEventListener("click", event => this.#session.edit.activate(event))
    ui.targets.addEventListener("dblclick", event => this.#session.edit.activate(event))
    ui.targets.addEventListener("pointerdown", event => this.#session.drag.startDrag(event))
    ui.targets.addEventListener("pointermove", event => this.#session.drag.moveDrag(event))
    ui.targets.addEventListener("pointerup", event => this.#session.drag.endDrag(event))
    ui.targets.addEventListener("pointercancel", event => this.#session.drag.endDrag(event))
    ui.targets.addEventListener("lostpointercapture", event => this.#session.drag.endDrag(event))
    ui.points.addEventListener("keydown", event => this.#session.edit.noteKey(event))
    for (const type of ["copy", "cut", "paste"]) {
      ui.points.addEventListener(type, event => {
        if (event.target === ui.tempo || event.target === ui.scoreText) event.stopPropagation()
        else this.#session.edit.clipboard(event as ClipboardEvent)
      })
    }
    ui.completionInput.addEventListener("input", () => this.#session.completion.refreshCompletion())
    ui.scoreText.addEventListener("input", () => this.#session.text.showTextDraft())
    ui.completionInput.addEventListener("keydown", event => this.#session.completion.completionKey(event))
    ui.completionList.addEventListener("pointerdown", event => {
      if ((event.target as Element).closest("[role=option]")) event.preventDefault()
    })
    ui.completionList.addEventListener("click", event => {
      const option = (event.target as Element).closest<HTMLElement>("[role=option]")
      if (option) this.#session.completion.acceptCompletion(Number(option.dataset.index))
    })
    ui.completion.addEventListener("focusout", event => {
      if (event.relatedTarget && !ui.completion.contains(event.relatedTarget as Node)) this.#session.completion.closeCompletion()
    })
    for (const type of ["copy", "cut", "paste"]) {
      ui.completionInput.addEventListener(type, event => {
        event.stopPropagation()
        if (this.#session.state.completion?.point.address && !ui.completionInput.value) this.#session.edit.clipboard(event as ClipboardEvent)
      })
    }
    const closers: [HTMLInputElement, (save: boolean, focus?: boolean) => void][] = [
      [ui.tempo, (save, focus) => this.#session.text.closeTempo(save, focus)],
      [ui.scoreText, (save, focus) => this.#session.text.closeText(save, focus)],
    ]
    for (const [input, close] of closers) {
      input.addEventListener("blur", () => close(true))
      input.addEventListener("keydown", event => {
        event.stopPropagation()
        if (event.isComposing) return
        if (event.key === "Tab" && input === ui.tempo) {
          close(true)
          return
        }
        if (event.key === "Tab" && input === ui.scoreText && this.#session.state.textEdit?.point.kind === "lyric") {
          this.#session.completion.tabLyric(event)
          return
        }
        if (event.key !== "Escape" && event.key !== "Enter") return
        event.preventDefault()
        close(event.key === "Enter", true)
      })
    }
  }

  connectedCallback() {
    this.#permissions.connect()
    this.#ui.points.hidden = !this.#session.editing
    this.#focusListeners = new AbortController()
    const { signal } = this.#focusListeners
    const view = this.ownerDocument.defaultView
    view?.addEventListener("focus", () => this.#updateFocus(), { signal })
    view?.addEventListener("blur", () => this.#updateFocus(false), { signal })
    this.#observer.observe(this, {
      subtree: true, childList: true, characterData: true, attributes: true,
      attributeFilter: ["slot", "type", "src", "data-music-score", "data-musical-score", "data-music-score-labels"],
    })
    for (const ancestor of languageAncestors(this)) {
      if (ancestor === this) continue
      this.#languageObserver.observe(ancestor, { attributes: true, attributeFilter: ["lang"] })
    }
    this.#sync()
    this.#updateFocus()
  }

  disconnectedCallback() {
    this.#importRequest++
    this.#focusListeners?.abort()
    this.#focusListeners = null
    clearTimeout(this.#focusCheck)
    this.#ui.sheet.classList.remove("focused")
    this.#observer.disconnect()
    this.#languageObserver.disconnect()
    this.#permissions.disconnect()
    this.#session.view.destroyApi()
    this.#ui.sheet.hidden = true
    this.#session.state.score = null
    this.#session.state.snapshot = undefined
    this.#session.state.labelsSnapshot = undefined
    this.#session.state.selection = null
    this.#session.state.passage = null
    this.#session.points.clearPoints()
    this.#session.state.notice = null
  }

  attributeChangedCallback(name: string) {
    if (!this.isConnected) return
    if (name === "type") {
      this.#sync()
      return
    }
    if (name === "size") {
      this.#session.view.resizeNotation()
      return
    }
    if (name === "lang") {
      this.#refreshLanguage()
    } else {
      const hidden = !this.#session.editing
      if (this.#ui.points.hidden === hidden) return
      this.#ui.points.hidden = hidden
      this.#session.view.placeGutter()
      if (!hidden) this.#session.points.drawPoints()
      else {
        this.#session.drag.finishDrag()
        this.#session.append.releaseAppendDrag()
        this.#session.append.closeAppendPreview()
        this.#session.state.selection = null
        this.#session.state.passage = null
        this.#session.points.clearPoints()
      }
    }
    this.#updateControls()
  }

  /** Focuses the first note or beat when score editing is available, else the play button once the score is ready, else the score surface. */
  focus(options?: FocusOptions) {
    const { play, points, surface, targets } = this.#ui
    const musicalTarget = points.hidden ? null
      : targets.querySelector<HTMLElement>('[data-kind="insert"], [data-kind="beat"], [data-kind="note"]')
    const transportTarget = !play.disabled && !play.closest("[hidden]") ? play : null
    const target = musicalTarget ?? transportTarget ?? surface
    target.focus(options)
  }

  /**
   * Handler of the `importMusicXML` toolbar action: replaces the score with the first MusicXML file (at most 8 MiB).
   * Does nothing without score editing, or when the score changes while the file is read. Rejects and shows a notice
   * when the file cannot be read.
   */
  async importMusicXML([file]: File[]) {
    if (!file || !this.isConnected || !this.#session.editing) return
    const request = ++this.#importRequest
    const block = this.#dataBlock()
    const original = block?.textContent
    const canCommit = () => this.isConnected && this.#session.editing && request === this.#importRequest
      && block === this.#dataBlock() && original === block?.textContent

    try {
      if (file.size > 8 * 1024 * 1024) throw new Error("MusicXML exceeds 8 MiB")
      const bytes = new Uint8Array(await file.arrayBuffer())
      if (!canCommit()) return
      const text = serializeScore(importMusicXML(bytes))
      this.#writeScore(text)
    } catch {
      if (!canCommit()) return
      this.#session.state.notice = "importError"
      this.#updateControls()
      throw new Error(messages(this).importError)
    }
  }

  /**
   * `convertFrom` handler for MusicXML (at most 8 MiB). Parses the whole file first and resolves to a function that
   * replaces the score, or to null without a file. Rejects with a localized message when the file cannot be read.
   */
  async importScoreFile(file: File) {
    if (!file) return null
    let text: string
    try {
      if (file.size > 8 * 1024 * 1024) throw new Error("MusicXML exceeds 8 MiB")
      text = serializeScore(importMusicXML(new Uint8Array(await file.arrayBuffer())))
    } catch {
      throw new Error(messages(this).importError)
    }
    return () => {
      if (this.isConnected) this.#writeScore(text)
    }
  }

  /**
   * `convertTo` handler for `audio/midi`: a standard MIDI file named after the score title, with notes, tempo,
   * instruments and repeats. Engraving, lyrics and text are lost. Null while no score is loaded.
   */
  exportMidiFile() {
    const score = this.#session.state.score
    return score ? new File([exportMidi(score) as BlobPart], this.#fileName("mid"), { type: "audio/midi" }) : null
  }

  /** `convertTo` handler for `.gp`: a Guitar Pro 7 file named after the score title. Null while no score is loaded. */
  exportGuitarProFile() {
    const score = this.#session.state.score
    return score ? new File([exportGuitarPro(score) as BlobPart], this.#fileName("gp"), { type: "application/octet-stream" }) : null
  }

  #fileName(extension: string) {
    const title = this.#session.state.score?.title.trim().replace(/[\\/:*?"<>|\s]+/g, "-").replace(/^-+|-+$/g, "")
    return `${title || "score"}.${extension}`
  }

  #updateFocus(focused = this.matches(":focus-within") && this.ownerDocument.hasFocus()) {
    const { sheet } = this.#ui
    const wasFocused = sheet.classList.contains("focused")
    sheet.classList.toggle("focused", focused)
    if (focused || !wasFocused) return
    this.#session.text.closeText(true)
    this.#session.completion.closeCompletion()
    this.#session.state.restoreFocus = false
    this.#session.state.completionNext = null
    this.#session.drag.finishDrag()
    this.#session.append.releaseAppendDrag()
    this.#session.append.closeAppendPreview()
    this.#session.state.selection = null
    this.#session.state.passage = null
    this.#session.points.markSelection()
  }

  #dataBlock(): Element | undefined {
    return Array.from(this.children).find(child => child.matches(dataSelector))
  }

  #labelsBlock(): Element | undefined {
    return Array.from(this.children).find(child => child.matches(labelsSelector))
  }

  #writeScore(text: string, keepSelection = false) {
    const block = this.#dataBlock()
    if (block) {
      // Like the widget runtime's setData: the same element, so its attributes and sharing stay.
      if (block.getAttribute("type") !== "application/xml") block.setAttribute("type", "application/xml")
      block.textContent = text
    } else {
      const data = this.ownerDocument.createElement("script")
      data.type = "application/xml"
      data.slot = "data"
      data.setAttribute("data-music-score", "")
      data.textContent = text
      this.append(data)
    }
    // Once an author changes a localized example, persist its visible labels
    // in the score itself and discard the insertion-only translation seed.
    this.#labelsBlock()?.remove()
    this.#sync(keepSelection)
  }

  #sync(keepSelection = false) {
    const text = this.#dataBlock()?.textContent ?? null
    const labelsText = this.#labelsBlock()?.textContent ?? null
    const type = this.type
    if (text === this.#session.state.snapshot && labelsText === this.#session.state.labelsSnapshot && type === this.#session.state.scoreType) {
      this.#updateControls()
      return
    }
    this.#session.state.snapshot = text
    this.#session.state.labelsSnapshot = labelsText
    this.#session.state.scoreType = type
    if (!keepSelection) {
      this.#session.state.selection = null
      this.#session.state.passage = null
      this.#session.state.restoreFocus = false
      this.#session.state.completionNext = null
    }
    this.#session.state.score = null
    this.#session.points.clearPoints()
    this.#session.state.notice = null
    try {
      const score = text === null ? blankScore(type) : readScore(text)
      localizeLabels(score, labelsText)
      if (applyScoreType(score, type)) this.#session.state.notice = type as Notice
      this.#session.state.score = score
    } catch {
      this.#session.state.notice = "readError"
    }
    this.#ui.sheet.hidden = !this.#session.state.score
    if (this.#session.state.score) void this.#renderScore(this.#session.state.score)
    else this.#session.view.destroyApi()
    this.#updateControls()
  }

  async #renderScore(score: model.Score) {
    try {
      if (!await this.#session.view.ensureApi(score)) return
      this.#session.state.api!.stop()
      this.#session.state.api!.renderScore(score, score.tracks.map(track => track.index))
    } catch {
      if (this.#session.state.score !== score) return
      this.#session.view.destroyApi()
      this.#session.state.notice = "renderError"
    }
    this.#updateControls()
  }

  #updateControls() {
    const ui = this.#ui
    const t = messages(this)
    const ready = Boolean(this.#session.state.score && this.#session.state.api?.isReadyForPlayback)
    const playing = this.#session.playing
    if (playing) {
      this.#session.state.completionNext = null
      this.#session.completion.closeCompletion()
      this.#session.text.closeText(false)
    }
    ui.sheet.classList.toggle("playing", playing)
    ui.play.title = playing ? t.pause : t.play
    ui.stop.title = t.stop
    ui.play.setAttribute("aria-label", ui.play.title)
    ui.stop.setAttribute("aria-label", ui.stop.title)
    ui.playIcon.toggleAttribute("hidden", playing)
    ui.pauseIcon.toggleAttribute("hidden", !playing)
    ui.play.disabled = !ready
    ui.stop.disabled = !ready
    ui.notice.hidden = !this.#session.state.notice
    ui.notice.textContent = this.#session.state.notice ? t[this.#session.state.notice] : ""
  }
}
