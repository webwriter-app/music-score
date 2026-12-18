/// <reference types="mocha" />
import { widgetControls } from "@webwriter/widget/widget-options";
import "mocha/mocha.js"
import { assert } from "chai"
import { getMochaConfig } from "@webwriter/build/test"
import practicePhrase from "../snippets/practice-phrase.html"
import type { WebwriterMusicScore } from "../src/widgets/webwriter-music-score"
import phraseXml from "./fixtures/phrase.xml"
import legacyPhrase from "./fixtures/legacy-practice-phrase.json"
import { until } from "./helpers"

// Use the same entry tag as a document. The runtime files live beside the built widget.
const entry = document.createElement("script")
entry.type = "module"
entry.src = new URL("../widgets/webwriter-music-score.js", import.meta.url).href
await new Promise<void>((resolve, reject) => {
  entry.onload = () => resolve()
  entry.onerror = reject
  document.head.append(entry)
})

mocha.setup(getMochaConfig())

const authored = practicePhrase.replace(/<script type="application\/json" class="snippet-localization">[\s\S]*$/, "")
const musicXML = (text: string | null) => {
  const xml = new DOMParser().parseFromString(JSON.parse(text ?? "{}").musicXML, "application/xml")
  return xml.querySelector("parsererror") ? null : xml
}
const measures = (text: string | null) => musicXML(text)?.querySelectorAll("score-partwise > part:first-of-type > measure").length ?? 0

describe("<webwriter-music-score>", function () {
  this.timeout(60000)
  let score: WebwriterMusicScore
  let root: ShadowRoot
  const points = () => root.getElementById("points") as HTMLElement
  const targets = () => root.querySelectorAll("#targets .point")
  const noteTargets = () => root.querySelectorAll<HTMLElement>('#targets .point[data-kind="note"], #targets .point[data-kind="beat"]')
  const editMode = () => { document.designMode = "on"; score.setAttribute("contenteditable", "") }
  const wrap = () => {
    const wrapper = document.createElement("div")
    score.before(wrapper)
    wrapper.append(score)
    return wrapper
  }
  const readMode = () => { document.designMode = "off"; score.removeAttribute("contenteditable") }

  beforeEach(function () {
    document.body.insertAdjacentHTML("beforeend", authored)
    score = document.querySelector("webwriter-music-score") as WebwriterMusicScore
    root = score.shadowRoot as ShadowRoot
  })

  afterEach(function () {
    document.designMode = "off"
    const wrapper = score.parentElement
    score.remove()
    if (wrapper !== document.body && !wrapper?.childElementCount) wrapper?.remove()
  })

  describe("read mode", function () {
    it("declares all three runtime files for a detached offline copy", function () {
      const Constructor = score.constructor as typeof WebwriterMusicScore
      const copy = document.createElement("template")
      copy.content.append(score.cloneNode(true))
      const assets = Constructor.offlineAssets(copy.content.firstElementChild!)
      assert.deepEqual(assets.map(asset => new URL(asset.url).pathname), [
        "alphaTab.min.js", "font/Bravura.woff2", "soundfont/sonivox.sf2",
      ].map(file => new URL("../vendor/" + file, entry.src).pathname))
      assert.deepEqual(assets.map(asset => asset.mimeType), ["text/javascript", "font/woff2", "application/octet-stream"])
    })

    it("renders the score", async function () {
      assert.isTrue(await until(() => root.querySelector("#score svg")), "no svg")
    })
    it("lets readers edit the authored score by default", async function () {
      readMode()
      const append = () => root.querySelector<HTMLButtonElement>('[data-kind="append"]')
      assert.isTrue(await until(() => !points().hidden && append()))
      const data = score.querySelector("script[data-music-score]")!
      const measureCount = () => measures(data.textContent)
      const before = measureCount()
      score.focus()
      append()!.click()
      assert.isTrue(await until(() => measureCount() === before + 1))
      assert.isFalse(score.isContentEditable)
    })
    it("lets authors turn reader editing off and back on", async function () {
      assert.isTrue(await until(() => noteTargets().length > 0))
      score.setAttribute("no-reader-editing", "")
      assert.isTrue(await until(() => points().hidden && targets().length === 0))
      score.removeAttribute("no-reader-editing")
      assert.isTrue(await until(() => !points().hidden && noteTargets().length > 0))
    })
    it("shows the transport", async function () {
      assert.isTrue(await until(() => (root.getElementById("transport") as HTMLElement).hidden === false))
    })
  })

  describe("edit mode", function () {
    beforeEach(async function () {
      await until(() => root.querySelector("#score svg"))
      editMode()
    })
    it("shows the editing layer", async function () {
      assert.isTrue(await until(() => points().hidden === false && getComputedStyle(points()).display !== "none"), "hidden=" + points().hidden)
    })
    it("makes edit targets", async function () {
      assert.isTrue(await until(() => noteTargets().length > 0), String(noteTargets().length))
    })
    it("selects a target on click", async function () {
      assert.isTrue(await until(() => noteTargets().length > 0))
      const target = noteTargets()[0]
      target.focus()
      target.click()
      assert.isTrue(await until(() => target.getAttribute("aria-pressed") === "true" || target.hasAttribute("data-selected")), target.outerHTML.slice(0, 120))
    })
    it("clears the selection on Escape", async function () {
      assert.isTrue(await until(() => noteTargets().length > 0))
      const target = noteTargets()[0]
      target.focus()
      target.click()
      assert.isTrue(await until(() => target.getAttribute("aria-pressed") === "true" || target.hasAttribute("data-selected")), target.outerHTML.slice(0, 120))
      target.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, composed: true, cancelable: true }))
      assert.isTrue(await until(() => ![...targets()].some(t => t.getAttribute("aria-pressed") === "true")), "still selected")
    })
    it("keeps the layer when switching to read mode", async function () {
      assert.isTrue(await until(() => noteTargets().length > 0))
      readMode()
      assert.isTrue(await until(() => !points().hidden && noteTargets().length > 0))
    })
    it("removes the targets when entering read mode with reader editing disabled", async function () {
      score.setAttribute("no-reader-editing", "")
      assert.isTrue(await until(() => noteTargets().length > 0))
      readMode()
      assert.isTrue(await until(() => points().hidden && targets().length === 0))
    })
  })

  describe("moving the widget", function () {
    it("keeps reader editing available after reconnecting", async function () {
      await reconnect()
      assert.isTrue(await until(() => !points().hidden && noteTargets().length > 0))
    })
    async function reconnect() {
      await until(() => root.querySelector("#score svg"))
      const parent = score.parentNode as Node
      score.remove()
      parent.appendChild(score)
      await until(() => root.querySelector("#score svg"))
    }
    it("switches to edit mode after reconnecting", async function () {
      score.setAttribute("no-reader-editing", "")
      await reconnect()
      editMode()
      assert.isTrue(await until(() => points().hidden === false && noteTargets().length > 0), "hidden=" + points().hidden)
    })
    it("switches back to read mode after reconnecting", async function () {
      score.setAttribute("no-reader-editing", "")
      await reconnect()
      editMode()
      await until(() => points().hidden === false && noteTargets().length > 0)
      readMode()
      assert.isTrue(await until(() => points().hidden === true && targets().length === 0))
    })
  })

  describe("layout", function () {
    it("is a block with a width range from 300 to 2100 px", function () {
      const style = getComputedStyle(score)
      assert.strictEqual(style.display, "block")
      assert.strictEqual(style.minInlineSize, "300px")
      assert.strictEqual(style.maxInlineSize, "2100px")
    })
    it("does not scroll sideways at 300 px", async function () {
      wrap().style.width = "300px"
      await until(() => root.querySelector("#score svg"))
      await new Promise(done => setTimeout(done, 500))
      assert.isAtMost(score.scrollWidth, score.clientWidth + 1)
    })
  })

  describe("theme", function () {
    it("follows the document text color, font and accent", async function () {
      const wrapper = wrap()
      wrapper.style.cssText = "--ww-text-color: rgb(1, 2, 3); --ww-font-family: Georgia, serif; --ww-theme-accent-1: rgb(200, 10, 20)"
      await until(() => root.querySelector("#score svg"))
      const style = getComputedStyle(score)
      assert.strictEqual(style.color, "rgb(1, 2, 3)")
      assert.include(style.fontFamily, "Georgia")
      const sheet = root.getElementById("sheet") as HTMLElement
      assert.strictEqual(getComputedStyle(sheet).getPropertyValue("--position-blue").trim(), "rgb(200, 10, 20)")
      assert.strictEqual(sheet.getAttribute("part"), "sheet")
    })
    it("keeps the current colors without a theme", async function () {
      await until(() => root.querySelector("#score svg"))
      const sheet = root.getElementById("sheet") as HTMLElement
      assert.strictEqual(getComputedStyle(sheet).getPropertyValue("--position-blue").trim(), "#356ad6")
    })
  })

  describe("print", function () {
    it("hides the screen-only controls and shows the score on paper", async function () {
      await until(() => root.querySelector("#score svg"))
      const printed: string[] = []
      let overflowVisible = false
      for (const sheet of Array.from(root.styleSheets)) for (const rule of Array.from(sheet.cssRules)) {
        if (!(rule instanceof CSSMediaRule) || !rule.media.mediaText.includes("print")) continue
        for (const inner of Array.from(rule.cssRules)) {
          const style = inner as CSSStyleRule
          if (style.style.display === "none") printed.push(style.selectorText)
          if (style.selectorText === ":host" && style.style.overflow === "visible") overflowVisible = true
        }
      }
      const hidden = printed.join(",")
      for (const selector of [".transport", ".points", ".notice"]) assert.include(hidden, selector)
      assert.notInclude(hidden, "#score")
      assert.isTrue(overflowVisible)
    })
  })

  describe("keyboard and touch", function () {
    const touch = (type: string, x: number, y: number) => new PointerEvent(type, {
      pointerId: 7, pointerType: "touch", isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1,
      clientX: x, clientY: y, bubbles: true, composed: true, cancelable: true,
    })
    it("moves focus into the widget with focus()", async function () {
      assert.isTrue(await until(() => noteTargets().length > 0), "no edit targets")
      score.focus()
      const active = root.activeElement as HTMLElement
      assert.isNotNull(active)
      assert.isTrue(active.matches('[data-kind="insert"], [data-kind="beat"], [data-kind="note"]'))
      const box = active.getBoundingClientRect()
      assert.isAbove(box.width * box.height, 0, "focus lands on a rendered element")
      assert.isFalse(active.closest("[hidden]") !== null)
    })
    it("makes the transport buttons at least 24 px tall for pointers", async function () {
      assert.isTrue(await until(() => (root.getElementById("transport") as HTMLElement).hidden === false))
      const play = root.getElementById("play") as HTMLElement
      const stop = root.getElementById("stop") as HTMLElement
      const a = play.getBoundingClientRect()
      const b = stop.getBoundingClientRect()
      assert.isAtLeast(Math.min(a.width, a.height, b.width, b.height), 24)
      assert.isAtMost(a.bottom, b.top)
      assert.strictEqual(root.elementFromPoint(a.left + a.width / 2, a.top - 3), play)
      assert.strictEqual(root.elementFromPoint(b.left + b.width / 2, b.bottom + 3), stop)
    })
    it("tabs in both directions between playback buttons in design mode", async function () {
      editMode()
      const play = root.getElementById("play") as HTMLButtonElement
      const stop = root.getElementById("stop") as HTMLButtonElement
      // Playback can become ready before the renderer positions and shows the transport.
      assert.isTrue(await until(() => !play.disabled && !stop.disabled && play.getClientRects().length > 0), "playback controls are visible and ready")
      play.focus()
      assert.strictEqual(root.activeElement, play)
      play.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }))
      assert.strictEqual(root.activeElement, stop)
      stop.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true, shiftKey: true }))
      assert.strictEqual(root.activeElement, play)
    })
    it("fits the editing controls around the score at 300 px", async function () {
      wrap().style.width = "300px"
      assert.isTrue(await until(() => noteTargets().length > 0))
      score.focus()
      const sheet = root.getElementById("sheet")!.getBoundingClientRect()
      for (const button of targets()) {
        const box = button.getBoundingClientRect()
        const kind = button.getAttribute("data-kind")!
        assert.isAtLeast(Math.min(box.width, box.height), 24, kind)
        assert.isAtLeast(box.left, sheet.left, kind)
        assert.isAtMost(box.right, sheet.right + 1, kind)
      }
      const box = (selector: string) => root.querySelector(selector)!.getBoundingClientRect()
      assert.isAtMost(box("#stop").right, box('[data-kind="instrument"]').left)
      assert.isAtMost(box('[data-kind="title"]').right, box('[data-heading-action]').left)
      assert.isAtMost(score.scrollWidth, score.clientWidth + 1)
    })
    it("selects the note ahead of the beat when a tap lands beside the notehead", async function () {
      assert.isTrue(await until(() => noteTargets().length > 0))
      const target = root.querySelector<HTMLElement>('#targets [data-kind="note"]')!
      target.scrollIntoView({ block: "nearest" })
      const box = target.getBoundingClientRect()
      const x = box.left + box.width / 2 - 8
      const y = box.top + box.height / 2
      const hit = root.elementFromPoint(x, y)!
      assert.isTrue(points().contains(hit))
      hit.dispatchEvent(touch("pointerdown", x, y))
      hit.dispatchEvent(touch("pointerup", x, y))
      assert.strictEqual(target.getAttribute("aria-pressed"), "true")
    })
    it("opens a lyric field from the keyboard independently of overlapping pointer targets", async function () {
      assert.isTrue(await until(() => noteTargets().length > 0))
      const target = root.querySelector<HTMLElement>('#targets [data-kind="lyric"]')!
      target.focus()
      target.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }))
      const input = root.getElementById("scoreText")!
      assert.strictEqual(root.activeElement, input)
      assert.isAtLeast(input.getBoundingClientRect().height, 24)
    })
    it("selects a note with a touch tap", async function () {
      await until(() => root.querySelector("#score svg"))
      editMode()
      assert.isTrue(await until(() => noteTargets().length > 0))
      const target = root.querySelector<HTMLElement>('#targets .point[data-kind="note"]')!
      const box = target.getBoundingClientRect()
      const x = box.left + box.width / 2
      const y = box.top + box.height / 2
      assert.strictEqual(getComputedStyle(target).touchAction, "none")
      target.dispatchEvent(touch("pointerdown", x, y))
      target.dispatchEvent(touch("pointerup", x, y))
      assert.isTrue(await until(() => target.getAttribute("aria-pressed") === "true", 8000), "no selection")
    })
    it("changes the pitch of a note with a touch drag", async function () {
      await until(() => root.querySelector("#score svg"))
      editMode()
      assert.isTrue(await until(() => noteTargets().length > 0))
      const block = score.querySelector("script[data-music-score]")!
      const before = block.textContent
      const target = root.querySelector<HTMLElement>('#targets .point[data-kind="note"]')!
      const box = target.getBoundingClientRect()
      const x = box.left + box.width / 2
      const y = box.top + box.height / 2
      target.dispatchEvent(touch("pointerdown", x, y))
      for (const dy of [-6, -12, -24, -48]) target.dispatchEvent(touch("pointermove", x, y + dy))
      target.dispatchEvent(touch("pointerup", x, y - 48))
      assert.isTrue(await until(() => block.textContent !== before, 8000), "pitch unchanged")
    })
  })

  describe("files", function () {
    const block = () => score.querySelector("script[data-music-score]")!
    const xml = () => new File([phraseXml], "phrase.musicxml", { type: "application/vnd.recordare.musicxml+xml" })

    it("offers one import and two download actions", function () {
      const actions = widgetControls(score).buttons
      assert.sameMembers(Object.keys(actions), ["importMusicXML", "exportMidiFile", "exportGuitarProFile"])
      assert.include(actions.importMusicXML as object, { type: "file", accept: ".musicxml,.xml,.mxl" })
    })
    it("imports a file into a new JSON score block", async function () {
      await until(() => root.querySelector("#score svg"))
      block().remove()
      const apply = await score.importMusicXML([xml()])
      assert.isNull(block())
      assert.isFunction(apply)
      apply!()
      assert.strictEqual(block().getAttribute("type"), "application/json")
      assert.strictEqual(block().getAttribute("slot"), "data")
      assert.notInclude(block().textContent!, "<")
      assert.strictEqual(musicXML(block().textContent)?.documentElement.localName, "score-partwise")
      assert.isNull(score.querySelector("script[data-music-score-labels]"))
    })
    it("keeps a score replaced while the file is being read", async function () {
      const pending = score.importMusicXML([xml()])
      const replacement = block().cloneNode(true) as Element
      block().replaceWith(replacement)
      const before = score.innerHTML
      await pending
      assert.strictEqual(score.innerHTML, before)
      assert.strictEqual(block(), replacement)
    })
    it("ignores a prepared edit when the score changes before apply", async function () {
      const apply = await score.importMusicXML([xml()])
      assert.isFunction(apply)
      const replacement = block().cloneNode(true) as Element
      block().replaceWith(replacement)
      const before = score.innerHTML
      apply!()
      assert.strictEqual(score.innerHTML, before)
      assert.strictEqual(block(), replacement)
    })
    it("rejects oversized scores before reading them", async function () {
      const file = xml()
      let read = false
      Object.defineProperty(file, "size", { value: 8 * 1024 * 1024 + 1 })
      file.arrayBuffer = async () => { read = true; return new ArrayBuffer(0) }
      let message = ""
      try { await score.importMusicXML([file]) } catch (error) { message = (error as Error).message }
      assert.include(message, "8 MiB")
      assert.isFalse(read)
    })
    it("does not import when a reader is only allowed to play the score", async function () {
      readMode()
      score.setAttribute("no-reader-editing", "")
      const before = score.innerHTML
      await score.importMusicXML([xml()])
      assert.strictEqual(score.innerHTML, before)
    })
    it("rejects a file that is not MusicXML without touching the score", async function () {
      await until(() => root.querySelector("#score svg"))
      const before = block().textContent
      let message = ""
      try { await score.importMusicXML([new File(["not xml"], "bad.musicxml")]) } catch (error) { message = (error as Error).message }
      assert.include(message, "MusicXML")
      assert.strictEqual(block().textContent, before)
    })
    it("exports the score as a MIDI file without changing it", async function () {
      await until(() => root.querySelector("#score svg"))
      const before = block().textContent
      const file = score.exportMidiFile()!
      assert.strictEqual(file.type, "audio/midi")
      assert.match(file.name, /\.mid$/)
      assert.strictEqual(new TextDecoder().decode((await file.arrayBuffer()).slice(0, 4)), "MThd")
      assert.strictEqual(block().textContent, before)
    })
    it("exports a Guitar Pro file", async function () {
      await until(() => root.querySelector("#score svg"))
      const file = score.exportGuitarProFile()!
      assert.match(file.name, /\.gp$/)
      assert.strictEqual(new TextDecoder().decode((await file.arrayBuffer()).slice(0, 2)), "PK")
    })
    it("keeps the pitches of an imported score in the MIDI export", async function () {
      await until(() => root.querySelector("#score svg"))
      const apply = await score.importMusicXML([xml()])
      apply!()
      await until(() => score.exportMidiFile())
      const bytes = new Uint8Array(await score.exportMidiFile()!.arrayBuffer())
      assert.isAbove(bytes.length, 60)
    })
  })

  describe("documents from earlier versions", function () {
    for (const legacy of ["alphaTab JSON", "raw MusicXML"]) {
      it("reads " + legacy + " and updates the same block only on edit", async function () {
        const block = score.querySelector("script[data-music-score]") as HTMLScriptElement
        if (legacy === "alphaTab JSON") {
          block.textContent = JSON.stringify(legacyPhrase).replaceAll("<", "\\u003c")
        } else {
          block.type = "application/xml"
          block.textContent = JSON.parse(block.textContent!).musicXML
          block.removeAttribute("data-music-score")
          block.setAttribute("data-musical-score", "")
        }
        block.setAttribute("data-original", "preserved")
        const before = block.outerHTML
        readMode()
        const append = () => root.querySelector<HTMLButtonElement>('[data-kind="append"]')
        assert.isTrue(await until(() => !points().hidden && append() && noteTargets().length > 0))
        assert.strictEqual(block.outerHTML, before)
        score.focus()
        append()!.click()
        assert.isTrue(await until(() => block.type === "application/json" && block.outerHTML !== before))
        assert.strictEqual(score.querySelector("script[slot=data]"), block)
        assert.strictEqual(block.getAttribute("data-original"), "preserved")
        assert.strictEqual(measures(block.textContent), 3)
        assert.isTrue(await until(() => root.querySelector("#score svg") && noteTargets().length > 0))
      })
    }
  })

  it("writes nothing onto the authored element", async function () {
    await until(() => root.querySelector("#score svg"))
    editMode()
    await until(() => noteTargets().length > 0)
    readMode()
    const names = [...score.attributes].map(a => a.name)
    assert.isTrue(names.every(name => ["type", "size"].includes(name)), names.join())
  })
})

mocha.run()
