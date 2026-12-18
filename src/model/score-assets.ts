import { assetURL } from "@webwriter/widget"

const files = {
  "alphaTab.min.js": "text/javascript",
  "font/Bravura.woff2": "font/woff2",
  "soundfont/sonivox.sf2": "application/octet-stream",
}
type ScoreFile = keyof typeof files

const entriesAttribute = "data-webwriter-original-package-entries"
const widgetEntry = /\/widgets\/webwriter-music-score\.js(?:[?#]|$)/

// The editor keeps the original module entries on the single offline bundle.
// A detached copy in an insertion template may have no scripts of its own.
function entry(owner: Document): string | undefined {
  const bundle = owner.head?.querySelector(`script[${entriesAttribute}]`)
  if (bundle) {
    const urls: string[] = JSON.parse(bundle.getAttribute(entriesAttribute)!)
    return urls.find(url => widgetEntry.test(url))
  }
  return Array.from(owner.querySelectorAll<HTMLScriptElement>('script[type="module"][src]'))
    .find(script => widgetEntry.test(script.src))?.src
}

function fileURL(path: ScoreFile, owner: Document) {
  const script = entry(owner) ?? (owner === document ? undefined : entry(document))
  // For an import from a separate application bundle, serve dist/ next to the page.
  if (!script) return new URL("dist/vendor/" + path, document.baseURI).href
  const url = new URL("../vendor/" + path, script)
  if (url.pathname.startsWith("/__webwriter/local-packages/")) url.search = new URL(script).search
  return url.href
}

export function scoreAssets(owner: Document) {
  return (Object.keys(files) as ScoreFile[]).map(path => ({ url: fileURL(path, owner), mimeType: files[path] }))
}

export function scoreAsset(path: ScoreFile, owner: Document) {
  return assetURL(fileURL(path, owner), owner)
}
