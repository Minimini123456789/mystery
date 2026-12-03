// Cases: every case file there is, to start a game of. Start asks who plays the detective and how hard the case is,
// then makes a new chat in the case's World, waits until that World is ready, builds the case and opens the chat.
// Import a case (the Create a case block) adds to the list at once.

import { useEffect, useMemo, useState } from 'react'
import { create } from 'zustand'
import { toast } from 'sonner'
import { Detective, Play } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/section'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useApp } from '@/lib/store'
import { CASE_DIFFICULTIES, getCase, refreshCase, startCase, useCaseFiles, type CaseDifficulty, type CaseFileRow } from '@/lib/cases'
import { BlockCard, BlockHead, EmptyLine } from '@/components/home/home-frame'

/** Bumped when a case is imported, so the list reads the case files again. */
const useCasesTick = create<{ n: number }>(() => ({ n: 0 }))
export const bumpCases = () => useCasesTick.setState((s) => ({ n: s.n + 1 }))

const LEVEL: Record<CaseDifficulty, string> = { low: 'Low', medium: 'Medium', high: 'High', extreme: 'Extreme' }

/** What each difficulty does to a game, as the Cases plugin's LEVELS sets it (plugins/cases, body.js). Keep in step. */
const LEVEL_RULES: Record<CaseDifficulty, { label: string; text: string }[]> = {
  low: [
    { label: 'Suspects', text: '3' },
    { label: 'Accusations', text: '1 try' },
    { label: 'Red herrings', text: '1 innocent made to look guilty; no extra noise clues' },
    { label: 'Detective hints', text: 'names the place to search' },
    { label: 'When you watch someone', text: 'a lie is obvious' },
    { label: 'Looking around', text: 'points to the spot' },
    { label: 'Contradictions', text: 'flagged for you' },
    { label: 'When stuck', text: 'stronger hints after 6 replies without a clue; no Fate cards' },
  ],
  medium: [
    { label: 'Suspects', text: '4' },
    { label: 'Accusations', text: '2 tries' },
    { label: 'Red herrings', text: '2 innocents made to look guilty, plus 2 extra noise clues' },
    { label: 'Detective hints', text: 'names the person to talk to' },
    { label: 'When you watch someone', text: 'a lie shows clearly' },
    { label: 'Looking around', text: 'names the area' },
    { label: 'Contradictions', text: 'yours to spot' },
    { label: 'When stuck', text: 'stronger hints after 10 replies without a clue; Fate cards can be drawn' },
  ],
  high: [
    { label: 'Suspects', text: '5' },
    { label: 'Accusations', text: '2 tries' },
    { label: 'Red herrings', text: '3 innocents made to look guilty, plus 4 extra noise clues' },
    { label: 'Detective hints', text: 'only a direction' },
    { label: 'When you watch someone', text: 'a lie is subtle' },
    { label: 'Looking around', text: 'a faint feeling' },
    { label: 'Contradictions', text: 'yours to spot' },
    { label: 'When stuck', text: 'stronger hints after 15 replies without a clue; Fate cards can be drawn' },
  ],
  extreme: [
    { label: 'Suspects', text: '6' },
    { label: 'Accusations', text: '2 tries' },
    { label: 'Red herrings', text: 'every innocent made to look guilty, plus 6 extra noise clues' },
    { label: 'Detective hints', text: 'rare' },
    { label: 'When you watch someone', text: 'a lie is very subtle' },
    { label: 'Looking around', text: 'no nudge at all' },
    { label: 'Contradictions', text: 'yours to spot' },
    { label: 'When stuck', text: 'stronger hints only after 20 replies without a clue; Fate cards can be drawn' },
  ],
}

function LevelRules({ level }: { level: CaseDifficulty }) {
  return (
    <div className="rounded-lg border border-amber-500/25 bg-amber-500/5 px-3 py-2">
      <p className="mb-1 text-caption font-semibold text-amber-700 dark:text-amber-300">{LEVEL[level]}: what this game will be like</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-caption">
        {LEVEL_RULES[level].map((r) => (
          <div key={r.label} className="contents">
            <dt className="text-muted-foreground">{r.label}</dt>
            <dd>{r.text}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** The difficulty picked on a case's row, kept in this browser; the case file's own until one is picked. */
const LEVEL_KEY = (id: string) => 'mystery.caseLevel.' + id
function storedLevel(f: CaseFileRow): CaseDifficulty {
  try { const v = localStorage.getItem(LEVEL_KEY(f.id)); if (v && (CASE_DIFFICULTIES as string[]).includes(v)) return v as CaseDifficulty } catch { /* none kept */ }
  return f.difficulty
}
function keepLevel(id: string, v: CaseDifficulty) { try { localStorage.setItem(LEVEL_KEY(id), v) } catch { /* in memory only */ } }

/** Make the chat in the case's World, wait for the World to be set up, then build the case in it. */
async function playCase(file: CaseFileRow, charId: string, difficulty: CaseDifficulty): Promise<void> {
  const app = useApp.getState()
  const before = new Set(app.chats.map((c) => c.id))
  const id = toast.loading(`Starting ${file.name}…`)
  try {
    await app.startChatWith(charId, 0, { world: { worldId: file.worldId } })
    const now = useApp.getState()
    const chatId = now.activeChatId && !before.has(now.activeChatId)
      ? now.activeChatId
      : now.chats.find((c) => !before.has(c.id) && c.characterId === charId)?.id
    if (!chatId) throw new Error('The chat could not be made.')
    // the chat's World is copied from the library when the chat starts; the case needs it
    for (let i = 0; i < 30; i++) {
      const r = await getCase(chatId).catch(() => null)
      if (r?.view) { toast.success('This chat already has a case.', { id }); return }
      if (r && r.hasWorld !== false) break
      await sleep(500)
    }
    toast.loading('Building the case: the writer is at work…', { id })
    const r = await startCase(chatId, file.id, difficulty)
    await refreshCase(chatId).catch(() => undefined)
    if (r.writer && !r.writer.ok) toast.warning(`The case is built, but the writer failed (${r.writer.error ?? 'no answer'}), so motives and alibis are plain.`, { id })
    else toast.success(`${file.name}: the case is open.`, { id })
  } catch (e) {
    toast.error(e instanceof Error ? e.message : String(e), { id })
  }
}

function StartDialog({ file, level, onClose }: { file: CaseFileRow; level: CaseDifficulty; onClose: () => void }) {
  const characters = useApp((s) => s.characters)
  const chats = useApp((s) => s.chats)
  const options = useMemo(() => characters.filter((c) => !c.isGroup), [characters])
  // the case's own detective (its Detective line) comes first, else the one last played with
  const wanted = (file.detective || '').trim().toLowerCase()
  const ownDetective = useMemo(() => (wanted ? options.find((c) => c.name.trim().toLowerCase() === wanted) ?? null : null), [options, wanted])
  const lastCharId = useMemo(() => {
    if (ownDetective) return ownDetective.id
    const own = [...chats].filter((c) => options.some((o) => o.id === c.characterId)).sort((a, b) => b.updatedAt - a.updatedAt)
    return own[0]?.characterId ?? options[0]?.id ?? ''
  }, [chats, options, ownDetective])
  const [charId, setCharId] = useState('')
  useEffect(() => { setCharId(lastCharId) }, [lastCharId])
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Start {file.name} · {LEVEL[level]}</DialogTitle>
          <DialogDescription>A new chat in the case's World. The killer, the clue spots and the timeline are made fresh for this game.</DialogDescription>
        </DialogHeader>
        {options.length === 0 ? (
          <p className="text-sm text-muted-foreground">Make a character first: the detective is a character card.</p>
        ) : (
          <div className="flex flex-col gap-4 text-sm">
            <label className="flex flex-col gap-1.5">
              <span id="case-char" className="font-medium">Detective</span>
              {file.detective && (
                <span className="text-caption text-muted-foreground">
                  {ownDetective
                    ? charId === ownDetective.id ? `Written for ${ownDetective.name}.` : `Written for ${ownDetective.name}; you picked someone else.`
                    : `Written for ${file.detective}, who is not among your characters. Make that card, or pick another detective.`}
                </span>
              )}
              <Select value={charId} onValueChange={(v) => v && setCharId(v)}>
                <SelectTrigger aria-labelledby="case-char" className="h-10 w-full md:h-9"><SelectValue /></SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  {options.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </label>
          </div>
        )}
        <DialogFooter>
          <Button variant="ghost" className="max-md:h-10" onClick={onClose}>Cancel</Button>
          <Button className="max-md:h-10" disabled={!charId} onClick={() => { onClose(); void playCase(file, charId, level) }}>
            <Play aria-hidden="true" /> Start the case
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function CasesView({ files, levels, onLevel, onStart }: {
  files: CaseFileRow[] | null
  levels: Record<string, CaseDifficulty>
  onLevel: (id: string, v: CaseDifficulty) => void
  onStart: (f: CaseFileRow) => void
}) {
  return (
    <BlockCard>
      <BlockHead tone="amber" icon={Detective} title="Cases" aside={files && files.length > 0 ? <span className="text-caption tabular-nums">{files.length}</span> : null} />
      {files === null ? (
        <EmptyLine>Reading the case files…</EmptyLine>
      ) : files.length === 0 ? (
        <EmptyLine>No cases yet. Import one with Create a case.</EmptyLine>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {files.map((f) => (
            <li key={f.id} className="flex flex-col gap-2 px-4 py-3">
              <div className="flex min-w-0 items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-heading text-heading">{f.name}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <Select value={levels[f.id] ?? f.difficulty} onValueChange={(v) => v && onLevel(f.id, v as CaseDifficulty)}>
                      <SelectTrigger
                        size="sm"
                        aria-label={`Difficulty of ${f.name}`}
                        title="Pick the difficulty for the next game"
                        className="gap-1 rounded-full border-amber-500/40 bg-amber-500/10 py-0 pr-1.5 pl-2.5 text-caption font-medium text-amber-700 hover:bg-amber-500/20 data-[size=sm]:h-6 data-[size=sm]:rounded-full dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20 max-md:data-[size=sm]:h-10"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent alignItemWithTrigger={false}>
                        {CASE_DIFFICULTIES.map((d) => <SelectItem key={d} value={d}>{LEVEL[d]}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Chip>{f.people} people</Chip>
                    <Chip>{f.clues} clues</Chip>
                    {f.gossip > 0 && <Chip>{f.gossip} rumours</Chip>}
                  </div>
                </div>
                <Button size="sm" className="shrink-0 max-md:h-10" onClick={() => onStart(f)}>
                  <Play aria-hidden="true" /> Start
                </Button>
              </div>
              <LevelRules level={levels[f.id] ?? f.difficulty} />
            </li>
          ))}
        </ul>
      )}
    </BlockCard>
  )
}

export function CasesBlock() {
  const tick = useCasesTick((s) => s.n)
  const files = useCaseFiles(tick)
  const [starting, setStarting] = useState<CaseFileRow | null>(null)
  const [levels, setLevels] = useState<Record<string, CaseDifficulty>>({})
  const sorted = useMemo(() => (files ? [...files].sort((a, b) => b.at - a.at) : null), [files])
  useEffect(() => {
    if (files) setLevels((cur) => { const next = { ...cur }; for (const f of files) next[f.id] ??= storedLevel(f); return next })
  }, [files])
  const onLevel = (id: string, v: CaseDifficulty) => { keepLevel(id, v); setLevels((cur) => ({ ...cur, [id]: v })) }
  return (
    <>
      <CasesView files={sorted} levels={levels} onLevel={onLevel} onStart={setStarting} />
      {starting && <StartDialog file={starting} level={levels[starting.id] ?? starting.difficulty} onClose={() => setStarting(null)} />}
    </>
  )
}
