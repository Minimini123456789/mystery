// Cases: the client side of plugins/cases (murder mysteries on top of World). Every call goes to /cases/*.

import { useEffect, useState } from 'react'
import { create } from 'zustand'
import { j } from '@/lib/engine'

export type CaseDifficulty = 'low' | 'medium' | 'high' | 'extreme'
export const CASE_DIFFICULTIES: CaseDifficulty[] = ['low', 'medium', 'high', 'extreme']
export type CaseStatus = 'unknown' | 'suspect' | 'ruled-out' | 'victim'

export interface CasePerson {
  id: string
  name: string
  text: string
  victim: boolean
  status: CaseStatus
  note: string
  /** what they say they were doing, once they have told it */
  claim: string
  /** what pressing them made them admit (a string for an innocent, the slips for the guilty one) */
  admitted: string | string[]
  defensive: boolean
  linkedClues: number
  /** only after the end */
  role?: string
  /** the player has met them in the story (they were in a scene, or were spoken to) */
  met?: boolean
  /** what the player saw each time they read this person: a tell (and which) or nothing, and what was being talked about */
  reads?: { at: number; suspicious: boolean; tell: string; context: string }[]
  /** a short recap of each private talk: what they claimed, with the story's day and time when it ended */
  talks?: { at: number; day: number; time: string; text: string }[]
}
export interface CaseClue {
  id: string
  name: string
  text: string
  type: string
  place: string
  spot: string
  how: string
  at: number
  links: string[]
  note: string
  explained: string
  meaning?: string
  /** what the clue itself tells about time ("made after the snow stopped, so after about 01:00"); empty when nothing */
  when?: string
  /** the case file's Picture line: what a clue picture shows, when the author wrote one */
  picture?: string
}
export interface CaseGossip { id: string; name: string; says: string; about: string; from: string; important: boolean; asClue: boolean; confirmed: boolean; truth?: string }
export interface CasePlace { id: string; name: string; visited: boolean; spots: { name: string; searched: boolean }[] }
export type CaseTlSure = 'known' | 'confirmed' | 'claimed' | 'doubtful'
export interface CaseTlEntry { id: string; time: string; text: string; who: string[]; sure: CaseTlSure; note: string; locked?: boolean }
export interface CaseView {
  on: boolean
  /** private talks that ended and still wait for their recap */
  recapsDue?: number
  /** Mystery mode: the chat's prompt leaves the other systems out, and the Dashboard shows only who is here and the case */
  mystery: boolean
  phase: string
  difficulty: CaseDifficulty
  fileId: string
  victim: { id: string; name: string; found: string }
  people: CasePerson[]
  clues: CaseClue[]
  gossip: CaseGossip[]
  places: CasePlace[]
  motives: { id: string; text: string }[]
  accusations: number
  /** innocents already wrongly accused: they cannot be accused again */
  accused?: string[]
  replies: number
  private: string
  pending: string[]
  flags: { clue: string; person: string; text: string }[]
  log: { at: number; kind: string; text: string }[]
  /** the player's own timeline; the first entry (id "found") is the locked, known time the body was found */
  timeline: CaseTlEntry[]
  ended: null | { result: string; grade?: 'full' | 'motive' | 'clue' | 'name'; at: number; solution: { killer: string; motive: string; method: string; time: string }; timeline: { time: string; who: string; where: string; truth: string; claim: string }[] }
}
export interface CaseFileRow { id: string; name: string; worldId: string; people: number; clues: number; gossip: number; difficulty: CaseDifficulty; at: number; /** the detective card the case is written for (its name), from [RULES] Detective */ detective?: string }
export interface CaseFile {
  v: 1
  id: string
  name: string
  worldId: string
  world: { setting: string; tone: string; why: string; common: string }
  people: Record<string, { marks: string[]; weak: string; tells: string }>
  places: Record<string, { spots: string[] }>
  clues: { id: string; name: string; type: string; foundAt: string[]; text: string; points: string[]; when?: string }[]
  gossip: { id: string; name: string; about: string; says: string; from: string[]; truth: string }[]
  rules: { victim: string; neverKiller: string[]; alwaysSuspect: string[]; weapons: string[]; difficulty: CaseDifficulty; accusations: number | null }
  at: number
}
export interface CaseCheck { ok: boolean; problems: string[]; killers: string[]; maxSuspects?: number }
export interface CaseWorldRecord { id: string; kind: string; name: string; status: string }

const post = <T,>(path: string, body: unknown) => j<T>(path, { method: 'POST', body: JSON.stringify(body) })
const put = <T,>(path: string, body: unknown) => j<T>(path, { method: 'PUT', body: JSON.stringify(body) })

export const getCase = (chatId: string) => j<{ view: CaseView | null; hasWorld?: boolean; available: CaseFileRow[] }>('/cases/state?chatId=' + encodeURIComponent(chatId))
export const startCase = (chatId: string, fileId: string, difficulty: CaseDifficulty) => post<{ ok: boolean; view: CaseView; writer: { ok: boolean; error?: string } }>('/cases/start', { chatId, fileId, difficulty })
/** A board button: the server answers with a plain line, which goes into the chat's message box (the same event the
 *  agent panels use). The action happens when the player sends a message that still holds the line. */
export async function caseAction(chatId: string, a: { kind: 'search' | 'question' | 'press' | 'read' | 'leave'; npc?: string; spot?: string; place?: string; evidence?: string }) {
  const r = await post<{ ok: boolean; text?: string; view: CaseView }>('/cases/action', { chatId, ...a })
  if (r.text && typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('vertep:composer-insert', { detail: { chatId, text: r.text } }))
  return r
}
/** Write the recap of the next private talk that ended (one model call). */
export const recapTalk = (chatId: string) => post<{ view: CaseView; error?: string }>('/cases/recap', { chatId })
export const caseBoard = (chatId: string, op: Record<string, unknown>) => put<{ view: CaseView }>('/cases/board', { chatId, ...op })
export const accuse = (chatId: string, a: { suspect: string; motive: string; clue: string }) => post<{ ok: boolean; result: string; view: CaseView }>('/cases/accuse', { chatId, ...a })
export const toggleCase = (chatId: string, on: boolean) => post<{ view: CaseView }>('/cases/toggle', { chatId, on })
export const setMystery = (chatId: string, on: boolean) => post<{ view: CaseView }>('/cases/mystery', { chatId, on })
export const dropCase = (chatId: string) => j<{ ok: boolean }>('/cases/state?chatId=' + encodeURIComponent(chatId), { method: 'DELETE' })
export const listCaseFiles = () => j<{ files: CaseFileRow[] }>('/cases/files')
export const getCaseFile = (id: string) => j<{ file: CaseFile; world: { id: string; name: string; records: CaseWorldRecord[] } | null; check: CaseCheck }>('/cases/file?id=' + encodeURIComponent(id))
export const saveCaseFile = (file: CaseFile) => put<{ file: CaseFile; check: CaseCheck }>('/cases/file', { file })
export const deleteCaseFile = (id: string) => j<{ ok: boolean }>('/cases/file?id=' + encodeURIComponent(id), { method: 'DELETE' })
export const importCase = (text: string, name?: string) => post<{ ok: boolean; fileId: string; worldId: string; warnings: string[]; check: CaseCheck }>('/cases/import', { text, name })

/** The case of a chat, refreshed after every reply the chat store finishes (the Dashboard's own refresh tick) and on demand. */
interface CaseStore { byChat: Record<string, { view: CaseView | null; hasWorld: boolean; available: CaseFileRow[] } | undefined>; set: (chatId: string, v: { view: CaseView | null; hasWorld: boolean; available: CaseFileRow[] }) => void }
export const useCaseStore = create<CaseStore>((set) => ({ byChat: {}, set: (chatId, v) => set((s) => ({ byChat: { ...s.byChat, [chatId]: v } })) }))

export async function refreshCase(chatId: string): Promise<void> {
  try {
    const r = await getCase(chatId)
    useCaseStore.getState().set(chatId, { view: r.view, hasWorld: !!r.hasWorld || !!r.view, available: r.available ?? [] })
  } catch {
    // the plugin may be missing: no Case tab then
    useCaseStore.getState().set(chatId, { view: null, hasWorld: false, available: [] })
  }
}

/** The chat's case entry; refreshes when the chat changes and whenever `tick` changes (pass the Dashboard view's time). */
export function useCase(chatId: string, tick?: unknown) {
  const entry = useCaseStore((s) => s.byChat[chatId])
  useEffect(() => { if (chatId) void refreshCase(chatId) }, [chatId, tick])
  return entry
}

/** Is there anything to show in a Case tab for this chat: a running case, or a case file that fits its World. */
/** Every chat has the Case tab, with or without a case. */
export const showsCaseTab = (_e?: { view: CaseView | null; available: CaseFileRow[] }) => true

/** In every chat the Dashboard shows only who is here and the case board (with the start form when there is no case). */
// true from the first frame: while the case is still loading the Dashboard must not flash weather, time and bonds
export const caseOnly = (_e?: { view: CaseView | null }) => true

export function useCaseFiles(tick = 0) {
  const [files, setFiles] = useState<CaseFileRow[] | null>(null)
  useEffect(() => {
    let live = true
    listCaseFiles().then((r) => { if (live) setFiles(r.files) }).catch(() => { if (live) setFiles([]) })
    return () => { live = false }
  }, [tick])
  return files
}

/** The case Dashboard floating over the chat (desktop only): one switch for every chat, kept in this browser.
 *  `ask` counts the times it was detached, so the window opens (unfolds) each time the button is pressed. */
const FLOAT_KEY = 'rp.caseFloat'
const readFloat = (): boolean => { try { return localStorage.getItem(FLOAT_KEY) === '1' } catch { return false } }
export const useCaseFloat = create<{ on: boolean; ask: number }>(() => ({ on: readFloat(), ask: 0 }))
export function setCaseFloat(on: boolean) {
  try { localStorage.setItem(FLOAT_KEY, on ? '1' : '0') } catch { /* private mode: the switch lasts for this page */ }
  useCaseFloat.setState((s) => ({ on, ask: on ? s.ask + 1 : s.ask }))
}

/** Where an entry sits in the night: the day starts at noon (times after midnight come after the evening); words count too.
 *  Unknown times go last, in the order they were added. */
export function tlOrder(time: string): number {
  const t = time.toLowerCase().trim()
  const m = /\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/.exec(t) || /\b([01]?\d|2[0-3])\b/.exec(t)
  let mins: number | null = null
  if (m) mins = Number(m[1]) * 60 + (m[2] ? Number(m[2]) : 0)
  else {
    const words: [RegExp, number][] = [[/midnight/, 24 * 60], [/late evening/, 21 * 60 + 30], [/early morning|dawn|daybreak/, 5 * 60 + 30], [/morning/, 8 * 60], [/noon|midday/, 12 * 60], [/afternoon/, 15 * 60], [/evening|dusk/, 19 * 60], [/night/, 23 * 60]]
    const w = words.find(([re]) => re.test(t))
    if (w) mins = w[1]
  }
  if (mins === null) return Number.MAX_SAFE_INTEGER
  if (mins < 12 * 60) mins += 24 * 60
  if (/\bbefore\b/.test(t)) mins -= 1
  if (/\bafter\b/.test(t)) mins += 1
  return mins
}

/** A clue's "when" as a timeline time: "made after the snow stopped, so after about 01:00" -> "after 01:00". */
export function tlTimeOf(when: string): string {
  const w = when.toLowerCase()
  const m = /\b(before|after|around|about|by|until|from)?\s*(?:about\s+)?([01]?\d|2[0-3])[:.]([0-5]\d)\b/.exec(w)
  if (m) return ((m[1] && m[1] !== 'about' ? m[1] + ' ' : '') + m[2].padStart(2, '0') + ':' + m[3]).slice(0, 30)
  const word = /(late evening|early morning|midnight|dawn|morning|noon|afternoon|evening|night)/.exec(w)
  return word ? word[1] : ''
}
