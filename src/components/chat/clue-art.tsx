/**
 * Clue pictures (plugins/cases): every clue the player finds is drawn by the
 * image model and posted into the chat as a picture, the case's starting clues
 * right after the case begins. Pictures go only into the chat: not on the
 * case board, not into a gallery.
 *
 * The prompt is made only from what the player's own clue card says (name,
 * what was seen, where), never from the hidden case notes, so a picture cannot
 * give anything away. The picture message is hidden from the chat model.
 *
 * Which clues are drawn is kept per chat in localStorage. A chat seen for the
 * first time draws only clues found in the last few minutes, so an old case
 * does not draw everything at once.
 */
import { useEffect, useState } from 'react'
import { ArrowsClockwise } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { useApp } from '@/lib/store'
import { getCase, recapTalk, refreshCase, useCase, type CaseClue, type CaseView } from '@/lib/cases'
import { j } from '@/lib/engine'
import { generateImage, postPicture, type GeneratedImage, type ImageGenSettings } from '@/lib/image-gen'

const KEY = (chatId: string) => 'rp.clueArt.' + chatId
/** clues found this recently are drawn on a chat's first sight */
const FRESH_MS = 15 * 60 * 1000
const SUBJECT_MAX = 1200
const SETTING_MAX = 500

interface Record { caseKey: string; done: string[] }

/** this session's copy: used as is when the browser keeps no storage (a sandboxed frame) */
const memory = new Map<string, Record>()

function readRecord(chatId: string): Record | null {
  const mem = memory.get(chatId)
  if (mem) return mem
  try {
    const raw = localStorage.getItem(KEY(chatId))
    const r = raw ? (JSON.parse(raw) as Record) : null
    return r && typeof r.caseKey === 'string' && Array.isArray(r.done) ? r : null
  } catch { return null }
}
function writeRecord(chatId: string, r: Record) {
  memory.set(chatId, r)
  try { localStorage.setItem(KEY(chatId), JSON.stringify({ caseKey: r.caseKey, done: r.done.slice(-200) })) } catch { /* storage unavailable */ }
}

/** One case is told from another by its file and when its starting clues were handed over. */
function caseKeyOf(view: CaseView): string {
  const start = view.clues.filter((c) => c.how === 'detective').map((c) => c.at)
  return `${view.fileId}:${start.length ? Math.min(...start) : 0}`
}

const STOP = new Set(['the', 'and', 'with', 'from', 'that', 'this', 'into', 'onto', 'over', 'under', 'there', 'their', 'about', 'some', 'very', 'just', 'like', 'have', 'been', 'were', 'your', 'you'])
const wordsOf = (t: string) => new Set(t.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3 && !STOP.has(w)))

/** The setting as the story described it: the sentences of the reply that lead up to the find (dialogue cut out).
 *  Only text the player has read. Empty when the reply does not describe the find. */
export function settingFrom(reply: string, c: Pick<CaseClue, 'name' | 'text' | 'spot'>, need = 1): string {
  const plain = reply.replace(/"[^"]*"|“[^”]*”/g, ' ').replace(/[*_#>]/g, ' ').replace(/\s+/g, ' ').trim()
  const sentences = plain.split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter((x) => x.length > 12)
  const clueWords = wordsOf(`${c.name} ${c.text} ${c.spot}`)
  let best = -1
  let bestScore = 0
  sentences.forEach((x, i) => {
    let n = 0
    for (const w of wordsOf(x)) if (clueWords.has(w)) n++
    if (n > bestScore) { best = i; bestScore = n }
  })
  if (best < 0 || bestScore < need) return ''
  let out = ''
  for (let i = Math.max(0, best - 3); i <= best; i++) {
    const next = out ? `${out} ${sentences[i]}` : sentences[i]!
    if (next.length > SETTING_MAX) break
    out = next
  }
  return out
}

/** A spot out in the open; anything else is taken to be inside a room (desks, counters, pews, cabinets). */
const OUTDOOR = /\b(yard|schoolyard|path|graveyard|churchyard|outside|outdoors|snow|porch|step|steps|street|road|harbour|harbor|quay|pier|dock|jetty|garden|field|beach|shore|forest|woods|trail|tracks?|square|bridge|boathouse roof)\b/i

/** "The market hall" → "the market hall", "Under the bench" → "under the bench"; names ("Kvitvik church") stay. */
const lower = (t: string) => (/^(the|a|an|under|behind|beside|inside|on|in|by|near|at)\b/i.test(t) || /^[A-Z][a-z]+ [a-z]/.test(t) && !/^[A-ZÆØÅ][a-zæøå]+ (church|house|school|hall)\b/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t)

/** What the picture shows: the case file's Picture line when the author wrote one, else the clue's own text (with its
 *  name in front when the text does not already say what the thing is). */
export function clueThing(c: Pick<CaseClue, 'name' | 'text'> & { picture?: string }): string {
  const pic = (c.picture || '').trim()
  if (pic) return pic.replace(/[.\s]+$/, '')
  const name = c.name.trim()
  const text = c.text.trim().replace(/[.\s]+$/, '')
  const head = (name.toLowerCase().match(/[a-zæøåäöü]{3,}/g) || []).pop() || ''
  if (!text) return lower(name)
  return head && text.toLowerCase().includes(head) ? text : `${lower(name)}: ${text}`
}

/** The picture prompt, object first: a close-up still life of the clue as it is described, then a short soft
 *  backdrop of where it was found (indoors or out), then a plain-scene line. Positive words only: image models read
 *  "no text" as "text". Never the hidden case notes, and no long place description (its names come out as signs). */
export function clueSubject(c: Pick<CaseClue, 'name' | 'text' | 'spot' | 'place'> & { picture?: string }, _setting = ''): string {
  const spot = lower((c.spot || '').trim())
  const place = lower((c.place || '').trim())
  const where = spot && place ? `${spot} in ${place}` : spot || place
  const outdoors = OUTDOOR.test(`${spot} ${place}`)
  const s = [
    `A close-up of ${clueThing(c)}, just as it was found and left: seen at a slight angle, ordinary and a little untidy, with the wear, smudges and dust of real use, simply lying where it was.`,
    where
      ? outdoors
        ? `Behind it, soft and out of focus: ${where}, outdoors.`
        : `Behind it, soft and out of focus: the inside of ${where}, an interior with its walls, floor and furniture, lit from within.`
      : '',
    'Only the object and its surroundings: an empty, quiet scene with plain, unmarked surfaces.',
  ].filter(Boolean).join(' ')
  return s.length > SUBJECT_MAX ? s.slice(0, SUBJECT_MAX - 1).trimEnd() + '…' : s
}

/** The last reply the player read (or the last one before message `before`), as plain text. */
function lastReply(chatId: string, before?: string): string {
  const chat = useApp.getState().chats.find((x) => x.id === chatId)
  let msgs = chat?.messages ?? []
  if (before) {
    const i = msgs.findIndex((x) => x.id === before)
    if (i >= 0) msgs = msgs.slice(0, i)
  }
  const m = [...msgs].reverse().find((x) => x.role === 'assistant' && !x.picture && !x.hidden)
  return m ? m.swipes[m.activeSwipe]?.content ?? '' : ''
}

const clueImageUrl = (chatId: string, clue: CaseClue) => `/cases/clue-image?chatId=${encodeURIComponent(chatId)}&clue=${encodeURIComponent(clue.id)}`

/** The clue's kept picture, stored as this app's own asset; null when there is none: the one attached in Casebook, else
 *  (unless `fresh`, as Redraw asks) the one saved when an earlier game drew it. The Cases plugin hands it over only once
 *  the clue is found. */
async function attachedPicture(chatId: string, clue: CaseClue, fresh = false): Promise<GeneratedImage | null> {
  const r = await j<{ dataUrl?: string; from?: string }>(clueImageUrl(chatId, clue) + (fresh ? '&fresh=1' : '')).catch(() => null)
  const m = r?.dataUrl ? /^data:(image\/[a-z]+);base64,(.+)$/.exec(r.dataUrl) : null
  if (!m) return null
  const raw = atob(m[2]!)
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  // Casebook's file is not an asset this app may show: stored again here, under this app
  const res = await fetch(`/v1/assets?name=${encodeURIComponent('clue-' + clue.id)}`, { method: 'PUT', headers: { 'content-type': m[1]! }, body: bytes })
  const rec = (await res.json().catch(() => ({}))) as { id?: string; error?: string }
  if (!res.ok || !rec.id) throw new Error(rec.error ?? 'the attached picture could not be stored')
  return { url: `/v1/assets/${rec.id}`, mimeType: m[1]!, prompt: '', model: r?.from === 'saved' ? 'saved with the case' : 'attached in Casebook' }
}

/** Keep a drawn picture with the case (Mystery's own data, by case and clue name): the next game gets it, and so does
 *  anyone the app is exported to. Shrunk to a JPEG of at most 1280 px, as Casebook does. Failing to save is not fatal. */
async function savePicture(chatId: string, clue: CaseClue, img: GeneratedImage): Promise<void> {
  try {
    const blob = await (await fetch(img.url)).blob()
    const bmp = await createImageBitmap(blob)
    const k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * k)
    canvas.height = Math.round(bmp.height * k)
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88)
    await j(clueImageUrl(chatId, clue), { method: 'PUT', body: JSON.stringify({ dataUrl }) })
  } catch (e) {
    console.warn('[clue-art] could not save the picture of', clue.name, e)
  }
}

/** One clue picture: the one attached in Casebook when there is one, else drawn from the clue card, the place and the
 *  story's own words, styled by the prefix. Null when nothing is attached and image generation is off. */
async function drawClue(chatId: string, clue: CaseClue, ig: ImageGenSettings | undefined, _reply: string, fresh = false) {
  const attached = await attachedPicture(chatId, clue, fresh)
  if (attached) return attached
  if (!ig?.enabled) return null
  // the look of clue pictures (set in Casebook's Clues tab): style only, so no scene from the chat prefix leaks in
  const style = await j<{ style?: string }>('/cases/picture-style').then((r) => (r.style || '').trim()).catch(() => '')
  const img = await generateImage({
    // the object leads, the place is a soft backdrop, the clue style gives the look
    prompt: `${clueSubject(clue)} Style: ${style || ig.promptPrefix.trim() || 'a painting'}`,
    negativePrompt: ig.negativePrompt,
    model: ig.model || undefined,
    aspect: 'square',
  })
  if (img) await savePicture(chatId, clue, img)
  return img
}

const CAPTION = 'Clue: '
/** The clue a picture message shows, by its caption. */
export const clueNameOf = (caption: string | undefined) => (caption?.startsWith(CAPTION) ? caption.slice(CAPTION.length).trim() : '')

const msgPath = (chatId: string, messageId: string) => `/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}`

/** Draw a clue picture again and put it where the old one was. */
export async function redrawClue(chatId: string, messageId: string, name: string): Promise<void> {
  const ig = useApp.getState().settings.imageGen
  const view = (await getCase(chatId)).view
  const clue = view?.clues.find((c) => c.name.trim().toLowerCase() === name.toLowerCase())
  if (!clue) throw new Error(`"${name}" is not among the case's found clues.`)
  // a fresh drawing: the saved picture is the one being replaced
  const img = await drawClue(chatId, clue, ig, lastReply(chatId, messageId), true)
  if (!img) throw new Error('Nothing is attached to this clue in Casebook, and image generation is off (Tools → Image Generation).')
  await idle(chatId)
  const chat = useApp.getState().chats.find((c) => c.id === chatId)
  if (!chat) return
  await postPicture(chatId, { ...img, prompt: CAPTION + clue.name }, chat.characterId ?? null)
  // the new picture is last: walk it up to just under the old one, then take the old one out
  await useApp.getState().reloadChat(chatId)
  const msgs = useApp.getState().chats.find((c) => c.id === chatId)?.messages ?? []
  const old = msgs.findIndex((m) => m.id === messageId)
  const fresh = msgs[msgs.length - 1]
  if (old >= 0 && fresh && fresh.id !== messageId) {
    for (let i = msgs.length - 1; i > old + 1; i--) {
      await j(`${msgPath(chatId, fresh.id)}/move`, { method: 'POST', body: JSON.stringify({ dir: -1 }) })
    }
    await j(msgPath(chatId, messageId), { method: 'DELETE' })
  }
  await useApp.getState().reloadChat(chatId)
}

/** Under a clue picture: draw it again with the current prompt and prefix. */
export function ClueRedraw({ chatId, messageId, caption }: { chatId: string; messageId: string; caption?: string }) {
  const [busy, setBusy] = useState(false)
  const name = clueNameOf(caption)
  if (!name) return null
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => {
        setBusy(true)
        redrawClue(chatId, messageId, name)
          .catch((e) => toast.error(`Could not redraw "${name}"`, { description: e instanceof Error ? e.message : String(e) }))
          .finally(() => setBusy(false))
      }}
      className="inline-flex w-fit items-center gap-1 rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:text-foreground disabled:opacity-60"
      aria-label={`Redraw the picture of ${name}`}
    >
      <ArrowsClockwise className={busy ? 'size-3 animate-spin' : 'size-3'} aria-hidden />
      {busy ? 'Redrawing…' : 'Redraw'}
    </button>
  )
}

/** Wait until this chat is not streaming a reply, so a picture lands under the reply that found the clue. */
function idle(chatId: string): Promise<void> {
  if (useApp.getState().streaming?.chatId !== chatId) return Promise.resolve()
  return new Promise((resolve) => {
    const stop = useApp.subscribe((s) => {
      if (s.streaming?.chatId !== chatId) { stop(); resolve() }
    })
  })
}

const busy = new Set<string>()
const recapping = new Set<string>()

async function drawNew(chatId: string, view: CaseView, ig: ImageGenSettings | undefined) {
  if (busy.has(chatId)) return
  const caseKey = caseKeyOf(view)
  let rec = readRecord(chatId)
  if (!rec || rec.caseKey !== caseKey) {
    // a chat or case seen for the first time: draw only what was just found
    const now = Date.now()
    rec = { caseKey, done: view.clues.filter((c) => !c.at || now - c.at > FRESH_MS).map((c) => c.id) }
    writeRecord(chatId, rec)
  }
  const todo = [...view.clues]
    .filter((c) => !rec!.done.includes(c.id))
    // starting clues first, then in the order they were found
    .sort((a, b) => Number(b.how === 'detective') - Number(a.how === 'detective') || a.at - b.at)
  if (!todo.length) return
  busy.add(chatId)
  try {
    for (const clue of todo) {
      // mark before drawing: a failed picture is not retried on every refresh
      rec.done = [...rec.done, clue.id]
      writeRecord(chatId, rec)
      try {
        // the reply that found the clue is done before its words are read for the setting
        await idle(chatId)
        const img = await drawClue(chatId, clue, ig, lastReply(chatId))
        if (!img) continue
        await idle(chatId)
        const chat = useApp.getState().chats.find((c) => c.id === chatId)
        if (!chat) return
        await postPicture(chatId, { ...img, prompt: CAPTION + clue.name }, chat.characterId ?? null)
        await useApp.getState().reloadChat(chatId)
      } catch (e) {
        toast.error(`Could not draw the clue "${clue.name}"`, { description: e instanceof Error ? e.message : String(e) })
      }
    }
  } finally {
    busy.delete(chatId)
  }
}

/** Mounted once per open chat: clue pictures (when image generation is on) and private-talk recaps. */
export function ClueArtMount({ chatId }: { chatId: string }) {
  const ig = useApp((s) => s.settings.imageGen)
  const streaming = useApp((s) => s.streaming?.chatId === chatId)
  const count = useApp((s) => s.chats.find((c) => c.id === chatId)?.messages.length ?? 0)
  // refresh the case after each reply, so a clue found in it shows up here
  const entry = useCase(chatId, `${count}:${streaming}`)
  const view = entry?.view ?? null
  const clues = view?.clues.map((c) => c.id).join(',') ?? ''
  // a private talk that ended gets its recap on the suspect card (one model call, after the reply is done)
  const due = view?.recapsDue ?? 0
  useEffect(() => {
    if (!due || streaming || recapping.has(chatId)) return
    recapping.add(chatId)
    void recapTalk(chatId)
      .then((r) => { if (r.error) toast.error('Could not write the talk recap', { description: r.error }) })
      .catch(() => undefined)
      .finally(() => { recapping.delete(chatId); void refreshCase(chatId) })
  }, [chatId, due, streaming])
  useEffect(() => {
    // runs with image generation off too: a picture attached in Casebook is posted all the same
    if (!view || !view.on || streaming) return
    void drawNew(chatId, view, ig)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatId, clues, view?.fileId, ig?.enabled, streaming])
  return null
}
