// The Dashboard's Case tab (plugins/cases): the investigation hub. Suspects, clues, gossip and places as the
// player has found them, the actions (Search, Question alone, Press with evidence, Read them) and Accuse.
// Nothing here ever shows the solution before the case ends; the player's own marks and notes are never sent.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ArrowSquareOut, ArrowSquareIn, Clock, Detective, Gavel, LockSimple, Plus, Trash, MagnifyingGlass, ChatsCircle, Eye, HandFist, Pause, Play, MapPin, Megaphone, ListBullets, Users, Lightbulb } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useConfirm } from '@/components/ui/confirm'
import { cn } from '@/lib/utils'
import { AvatarImg, Box } from './dash-common'
import { useIsMobile } from '@/hooks/use-mobile'
import {
  accuse, caseAction, caseBoard, CASE_DIFFICULTIES, dropCase, refreshCase, setCaseFloat, startCase, toggleCase, useCase, useCaseFloat,
  tlOrder, tlTimeOf, type CaseDifficulty, type CasePerson, type CaseTlEntry, type CaseTlSure, type CaseView,
} from '@/lib/cases'

const DIFF_LABEL: Record<CaseDifficulty, string> = { low: 'Low', medium: 'Medium', high: 'High', extreme: 'Extreme' }
const STATUS_LABEL = { unknown: 'Unknown', suspect: 'Suspect', 'ruled-out': 'Ruled out' } as const
const HOW_LABEL: Record<string, string> = { detective: 'from the detective', searched: 'searched', overheard: 'overheard', gossip: 'from gossip' }
// Clues and gossip are not tabs: each has its own always-open section in its own colour (clues amber, gossip violet),
// so a glance tells a clue from a rumour.
type Sub = 'suspects' | 'places' | 'log'
const SUBS: { id: Sub; label: string; icon: typeof Users }[] = [
  { id: 'suspects', label: 'Suspects', icon: Users },
  { id: 'places', label: 'Places', icon: MapPin },
  { id: 'log', label: 'Log', icon: ListBullets },
]

const err = (e: unknown) => toast.error(e instanceof Error ? e.message : String(e))
const NEXT_REPLY = 'Added to your message: edit it if you like, then send. Delete the line to cancel.'

/** The Case tab's panel. `tick` refreshes it (the Dashboard view's time, so it follows each reply). */
export function CasePanel({ chatId, tick }: { chatId: string; tick?: unknown }) {
  const entry = useCase(chatId, tick)
  if (!entry) return <p className="p-3 text-caption text-muted-foreground">…</p>
  if (!entry.view) return <CaseStart chatId={chatId} entry={entry} />
  return <CaseBoard chatId={chatId} view={entry.view} />
}

function CaseStart({ chatId, entry }: { chatId: string; entry: NonNullable<ReturnType<typeof useCase>> }) {
  const [fileId, setFileId] = useState(entry.available[0]?.id ?? '')
  const [diff, setDiff] = useState<CaseDifficulty>(entry.available[0]?.difficulty ?? 'medium')
  const [busy, setBusy] = useState(false)
  if (!entry.available.length) {
    return (
      <div className="p-2">
        <Box title="Case" tone="plot" icon={Detective}>
          <p className="text-caption text-muted-foreground">
            {entry.hasWorld ? "No case file fits this chat's World yet. Add one in World → Worlds → (the world) → Case." : 'Start this chat from a world that has a case: World → Worlds → (the world) → New chat in this world.'}
          </p>
        </Box>
      </div>
    )
  }
  const start = async () => {
    setBusy(true)
    try {
      const r = await startCase(chatId, fileId, diff)
      if (r.writer && !r.writer.ok) toast.warning('The case started, but the case writer failed (' + (r.writer.error || 'no answer') + '). Plain stand-ins are used for motives and cover stories.')
      else toast.success('The case has begun. The detective will open it in the next reply.')
      await refreshCase(chatId)
    } catch (e) {
      err(e)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="p-2">
      <Box title="Start a case" tone="plot" icon={Detective}>
        <div className="flex flex-col gap-2">
          <p className="text-caption text-muted-foreground">The killer, the motive and what each clue means are decided now and kept hidden from you until the end.</p>
          <Select value={fileId} onValueChange={(v) => v && setFileId(v)}>
            <SelectTrigger className="h-10 w-full md:h-9" aria-label="Case file"><SelectValue /></SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {entry.available.map((f) => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={diff} onValueChange={(v) => v && setDiff(v as CaseDifficulty)}>
            <SelectTrigger className="h-10 w-full md:h-9" aria-label="Difficulty"><SelectValue /></SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {CASE_DIFFICULTIES.map((d) => <SelectItem key={d} value={d}>{DIFF_LABEL[d]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button onClick={() => void start()} disabled={busy || !fileId} className="max-md:h-10">
            <Detective aria-hidden="true" />
            {busy ? 'Building the case…' : 'Start the case'}
          </Button>
        </div>
      </Box>
    </div>
  )
}

function CaseBoard({ chatId, view }: { chatId: string; view: CaseView }) {
  const [sub, setSub] = useState<Sub>('suspects')
  const [accusing, setAccusing] = useState(false)
  const [confirm, confirmDialog] = useConfirm()
  const run = async (p: Promise<unknown>, msg?: string) => {
    try {
      await p
      if (msg) toast.success(msg)
      await refreshCase(chatId)
    } catch (e) {
      err(e)
    }
  }
  const counts: Partial<Record<Sub, number>> = { suspects: view.people.length }
  return (
    <div className="case-file flex min-w-0 flex-col gap-2 p-2" data-testid="dash-case">
      <Box
        title={view.ended ? 'Case closed' : 'The case'}
        tone="thing"
        className="case-box case-head"
        icon={Detective}
        right={!view.ended ? (
          <Button variant="ghost" size="icon-xs" className="rounded-none" onClick={() => void run(toggleCase(chatId, !view.on))} aria-label={view.on ? 'Pause the case notes' : 'Resume the case notes'} title={view.on ? 'Pause the case notes' : 'Resume the case notes'}>
            {view.on ? <Pause /> : <Play />}
          </Button>
        ) : undefined}
      >
        <p className="text-body"><span className="font-semibold">{view.victim.name}</span> is dead. {view.victim.found}</p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-caption">
          <Badge variant="outline" className="rounded-none">{DIFF_LABEL[view.difficulty]}</Badge>
          {!view.ended && <Badge variant="outline" className="rounded-none">{view.accusations} accusation{view.accusations === 1 ? '' : 's'} left</Badge>}
          {!view.on && !view.ended && <Badge variant="outline" className="rounded-none">Paused</Badge>}
          {view.private && <Badge variant="outline" className="rounded-none">Alone with {view.private}</Badge>}
          {view.pending.length > 0 && <Badge variant="outline" className="rounded-none">{view.pending.length} action{view.pending.length === 1 ? '' : 's'} waiting for the next reply</Badge>}
        </div>
        {view.private && !view.ended && (
          <Button variant="outline" size="sm" className="mt-2 max-md:h-10" onClick={() => void run(caseAction(chatId, { kind: 'leave' }), NEXT_REPLY)}>End the private talk</Button>
        )}
      </Box>

      {view.ended && <EndedBox view={view} />}

      <Box title="Clues" tone="thing" icon={Lightbulb} className="case-box" right={<span className="font-mono text-[11px]">{view.clues.length}</span>}>
        <Clues chatId={chatId} view={view} run={run} />
      </Box>

      <Box title="Gossip" tone="people" icon={Megaphone} className="case-box" right={<span className="font-mono text-[11px]">{view.gossip.length}</span>}>
        <Gossip chatId={chatId} view={view} run={run} />
      </Box>

      <Box title="Timeline" tone="scene" icon={Clock} className="case-box" right={<span className="font-mono text-[11px]">{view.timeline.length}</span>}>
        <Timeline chatId={chatId} view={view} run={run} />
      </Box>

      <div className="flex flex-wrap gap-1" role="tablist" aria-label="Case board">
        {SUBS.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={sub === s.id}
            onClick={() => setSub(s.id)}
            className={cn('inline-flex min-h-8 items-center gap-1 border px-2 text-[12px] font-semibold max-md:min-h-10', sub === s.id ? 'border-amber-500 bg-amber-500/12' : 'border-border text-muted-foreground hover:text-foreground')}
          >
            <s.icon className="size-3.5" aria-hidden="true" />
            {s.label}
            {counts[s.id] ? <span className="font-mono text-[11px]">{counts[s.id]}</span> : null}
          </button>
        ))}
      </div>

      {sub === 'suspects' && <Suspects chatId={chatId} view={view} run={run} />}
      {sub === 'places' && <Places chatId={chatId} view={view} run={run} />}
      {sub === 'log' && (
        <Box>
          <ul className="flex flex-col gap-1 text-caption">
            {view.log.slice().reverse().map((l, i) => <li key={i} className="text-muted-foreground">{l.text}</li>)}
          </ul>
        </Box>
      )}

      {!view.ended && (
        <Button onClick={() => setAccusing(true)} className="max-md:h-10" disabled={view.accusations <= 0}>
          <Gavel aria-hidden="true" />
          Accuse…
        </Button>
      )}
      {view.ended && (
        <Button
          variant="outline"
          className="max-md:h-10"
          onClick={async () => {
            if (await confirm({ title: 'Remove this case from the chat?', description: 'The chat stays; the case board and its notes are deleted.', actionLabel: 'Remove', destructive: true })) void run(dropCase(chatId))
          }}
        >
          Remove the case
        </Button>
      )}
      <AccuseDialog chatId={chatId} view={view} open={accusing} onOpenChange={setAccusing} onDone={() => void refreshCase(chatId)} />
      {confirmDialog}
    </div>
  )
}

type Run = (p: Promise<unknown>, msg?: string) => Promise<void>

function Suspects({ chatId, view, run }: { chatId: string; view: CaseView; run: Run }) {
  if (!view.people.length) return <Box><p className="text-caption text-muted-foreground">People appear here once you meet them.</p></Box>
  return (
    <div className="flex flex-col gap-2">
      {view.flags.map((f) => <p key={f.clue + f.person} className="border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-caption">{f.text}</p>)}
      {view.people.map((p) => <PersonRow key={p.id} chatId={chatId} view={view} person={p} run={run} />)}
    </div>
  )
}

function PersonRow({ chatId, view, person: p, run }: { chatId: string; view: CaseView; person: CasePerson; run: Run }) {
  const [note, setNote] = useState(p.note)
  const [evidence, setEvidence] = useState('none')
  const evidenceItems = useMemo(() => [
    ...view.clues.map((c) => ({ id: c.id, label: 'Clue: ' + c.name })),
    ...view.gossip.filter((g) => g.asClue).map((g) => ({ id: g.id, label: 'Gossip: ' + g.name })),
  ], [view.clues, view.gossip])
  const admitted = Array.isArray(p.admitted) ? p.admitted.join('; ') : p.admitted
  const done = !!view.ended
  return (
    <Box className="case-suspect flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-semibold">{p.name}</span>
        {p.victim && <Badge variant="outline" className="rounded-none">Victim</Badge>}
        {!p.victim && p.met === false && <Badge variant="outline" className="rounded-none text-muted-foreground">Not met yet</Badge>}
        {p.role && <Badge variant="outline" className="rounded-none">{p.role}</Badge>}
        {p.defensive && <Badge variant="outline" className="rounded-none">Defensive</Badge>}
        {p.linkedClues > 0 && <Badge variant="outline" className="rounded-none">{p.linkedClues} clue{p.linkedClues === 1 ? '' : 's'} linked</Badge>}
      </div>
      {p.text && <p className="text-caption text-muted-foreground">{p.text}</p>}
      {p.claim && <p className="text-caption"><span className="font-semibold">Says:</span> {p.claim}</p>}
      {admitted && <p className="text-caption"><span className="font-semibold">Admitted:</span> {admitted}</p>}
      {p.reads && p.reads.length > 0 && (
        <ul className="flex flex-col gap-1" aria-label="What you saw when you read them">
          {p.reads.slice().reverse().map((r, i) => (
            <li key={i} className={cn('border-l-2 pl-2 text-caption', r.suspicious ? 'border-rose-500' : 'border-emerald-500')}>
              <span className={cn('font-semibold', r.suspicious ? 'text-rose-700 dark:text-rose-300' : 'text-emerald-700 dark:text-emerald-300')}>Read: {r.suspicious ? 'suspicious' : 'nothing unusual'}</span>
              <span className="text-muted-foreground"> · {new Date(r.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              {r.suspicious && r.tell && <span className="block">Tell: {r.tell}</span>}
              {r.context && <span className="block text-muted-foreground">While: “{r.context}”</span>}
            </li>
          ))}
        </ul>
      )}
      {p.talks && p.talks.length > 0 && (
        <ul className="flex flex-col gap-1" aria-label="What they said in private talks">
          {p.talks.slice().reverse().map((t, i) => (
            <li key={i} className="border-l-2 border-sky-500 pl-2 text-caption">
              <span className="font-semibold text-sky-700 dark:text-sky-300">Talk</span>
              <span className="text-muted-foreground"> · {t.day ? `Day ${t.day}` : 'In private'}{t.time ? ` · ~${t.time}` : ''}</span>
              <span className="block">{t.text}</span>
            </li>
          ))}
        </ul>
      )}
      {!p.victim && (
        <div className="flex flex-wrap gap-1" role="radiogroup" aria-label={'Your view of ' + p.name}>
          {(Object.keys(STATUS_LABEL) as (keyof typeof STATUS_LABEL)[]).map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={p.status === s}
              disabled={done}
              onClick={() => void run(caseBoard(chatId, { op: 'status', id: p.id, status: s }))}
              className={cn('min-h-7 border px-2 text-[12px] max-md:min-h-10', p.status === s ? (s === 'suspect' ? 'border-red-500 bg-red-500/12' : s === 'ruled-out' ? 'border-emerald-500 bg-emerald-500/12' : 'border-foreground/40 bg-muted') : 'border-border text-muted-foreground')}
            >
              {STATUS_LABEL[s]}
            </button>
          ))}
        </div>
      )}
      <Textarea
        value={note}
        rows={2}
        maxLength={400}
        placeholder="Your private note (never sent to the story)"
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => { if (note !== p.note) void run(caseBoard(chatId, { op: 'note', key: 'p:' + p.id, text: note })) }}
        className="text-caption"
      />
      {!p.victim && !done && (
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap gap-1.5">
            <Button variant="outline" size="sm" className="max-md:h-10" onClick={() => void run(caseAction(chatId, { kind: 'question', npc: p.id }), NEXT_REPLY)}>
              <ChatsCircle aria-hidden="true" /> Question alone
            </Button>
            <Button variant="outline" size="sm" className="max-md:h-10" onClick={() => void run(caseAction(chatId, { kind: 'read', npc: p.id }), NEXT_REPLY)}>
              <Eye aria-hidden="true" /> Read them
            </Button>
          </div>
          <div className="flex gap-1.5">
            <Select value={evidence} onValueChange={(v) => setEvidence(v ?? 'none')}>
              <SelectTrigger className="h-10 min-w-0 flex-1 md:h-8" aria-label={'Evidence to press ' + p.name + ' with'}><SelectValue placeholder="No evidence" /></SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                <SelectItem value="none">No evidence</SelectItem>
                {evidenceItems.map((e) => <SelectItem key={e.id} value={e.id}>{e.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" className="max-md:h-10" onClick={() => void run(caseAction(chatId, { kind: 'press', npc: p.id, evidence: evidence === 'none' ? '' : evidence }), NEXT_REPLY)}>
              <HandFist aria-hidden="true" /> Press
            </Button>
          </div>
        </div>
      )}
    </Box>
  )
}

function Clues({ chatId, view, run }: { chatId: string; view: CaseView; run: Run }) {
  if (!view.clues.length) return <p className="text-caption text-muted-foreground">No clues yet. Search places, and listen to people.</p>
  const suspects = view.people.filter((p) => !p.victim)
  return (
    <div className="flex flex-col gap-2">
      {view.clues.map((c) => (
        <ClueRow key={c.id} chatId={chatId} clue={c} suspects={suspects} run={run} done={!!view.ended} />
      ))}
    </div>
  )
}

function ClueRow({ chatId, clue: c, suspects, run, done }: { chatId: string; clue: CaseView['clues'][number]; suspects: CasePerson[]; run: Run; done: boolean }) {
  const [note, setNote] = useState(c.note)
  const toggle = (id: string) => {
    const next = c.links.includes(id) ? c.links.filter((x) => x !== id) : [...c.links, id]
    void run(caseBoard(chatId, { op: 'link', id: c.id, people: next }))
  }
  return (
    <div data-case="clue" className="flex flex-col gap-1.5 border border-amber-500/40 border-l-4 border-l-amber-500 bg-amber-500/5 p-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 border border-amber-500/50 bg-amber-500/10 px-1.5 text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300"><Lightbulb className="size-3" aria-hidden="true" />Clue</span>
        <span className="font-semibold">{c.name}</span>
        {c.meaning && <Badge variant="outline" className="rounded-none">{c.meaning}</Badge>}
      </div>
      <p className="text-caption">{c.text}</p>
      <p className="text-caption text-muted-foreground">{[c.place, c.spot, HOW_LABEL[c.how] || c.how].filter(Boolean).join(' · ')}</p>
      {c.when && <p className="flex items-start gap-1 text-caption"><Clock className="mt-0.5 size-3.5 shrink-0 text-sky-700 dark:text-sky-300" aria-hidden="true" /><span><span className="font-semibold">When:</span> {c.when}</span></p>}
      {c.explained && <p className="text-caption"><span className="font-semibold">Explained:</span> {c.explained}</p>}
      {suspects.length > 0 && (
        <div className="flex flex-wrap gap-1" aria-label="Linked to">
          {suspects.map((p) => (
            <button key={p.id} type="button" disabled={done} aria-pressed={c.links.includes(p.id)} onClick={() => toggle(p.id)} className={cn('min-h-7 border px-2 text-[12px] max-md:min-h-10', c.links.includes(p.id) ? 'border-amber-500 bg-amber-500/12' : 'border-border text-muted-foreground')}>
              {p.name.split(' ')[0]}
            </button>
          ))}
        </div>
      )}
      <Textarea value={note} rows={2} maxLength={400} placeholder="Your private note" onChange={(e) => setNote(e.target.value)} onBlur={() => { if (note !== c.note) void run(caseBoard(chatId, { op: 'note', key: 'c:' + c.id, text: note })) }} className="text-caption" />
      {!done && (
        <Button variant="ghost" size="sm" className="self-start rounded-none px-2 text-caption" onClick={() => void run(caseBoard(chatId, { op: 'tl-add', time: c.when ? tlTimeOf(c.when) : '', text: c.name + ': ' + c.text, note: c.when || '', who: c.links, sure: 'confirmed' }), c.when && tlTimeOf(c.when) ? 'Added to the timeline at ' + tlTimeOf(c.when) + '.' : 'Added to the timeline: give it a time there.')}>
          <Plus aria-hidden="true" />
          Timeline
        </Button>
      )}
    </div>
  )
}

function Gossip({ chatId, view, run }: { chatId: string; view: CaseView; run: Run }) {
  if (!view.gossip.length) return <p className="text-caption text-muted-foreground">No gossip heard yet. Rumours come up where people talk.</p>
  return (
    <div className="flex flex-col gap-2">
      <p className="text-caption text-muted-foreground">Gossip is not a clue: it may be true, false or twisted. Mark a rumour as a clue to use it when you press someone.</p>
      {view.gossip.map((g) => (
        <div key={g.id} data-case="rumour" className={cn('flex flex-col gap-1.5 border border-dashed border-violet-500/50 bg-violet-500/5 p-2.5', g.important && 'border-solid border-l-4 border-l-violet-500')}>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 border border-violet-500/50 bg-violet-500/10 px-1.5 text-[11px] font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-300"><Megaphone className="size-3" aria-hidden="true" />Rumour</span>
            {g.important && <span className="border border-violet-500/50 px-1.5 text-[11px] font-semibold text-violet-700 dark:text-violet-300">Important</span>}
            {g.asClue && <span className="inline-flex items-center gap-1 border border-amber-500/50 bg-amber-500/10 px-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300"><Lightbulb className="size-3" aria-hidden="true" />Used as a clue</span>}
          </div>
          <p className="text-caption italic">“{g.says}”</p>
          <p className="text-caption text-muted-foreground">{[g.about && 'About ' + g.about, g.from && 'heard from ' + g.from, g.confirmed && 'confirmed', g.truth && 'it was ' + g.truth].filter(Boolean).join(' · ')}</p>
          {!view.ended && (
            <div className="flex flex-wrap gap-1.5">
              <Button variant={g.important ? 'tonal' : 'outline'} size="sm" className="max-md:h-10" aria-pressed={g.important} onClick={() => void run(caseBoard(chatId, { op: 'gossip', id: g.id, important: !g.important }))}>Important</Button>
              <Button variant={g.asClue ? 'tonal' : 'outline'} size="sm" className="max-md:h-10" aria-pressed={g.asClue} onClick={() => void run(caseBoard(chatId, { op: 'gossip', id: g.id, asClue: !g.asClue }))}>Mark as clue</Button>
              <Button variant="ghost" size="sm" className="rounded-none px-2 max-md:h-10" onClick={() => void run(caseBoard(chatId, { op: 'tl-add', text: 'Rumour: ' + g.says, sure: 'doubtful' }), 'Added to the timeline: give it a time there.')}>
                <Plus aria-hidden="true" />
                Timeline
              </Button>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

const SURE: { id: Exclude<CaseTlSure, 'known'>; label: string; cls: string }[] = [
  { id: 'confirmed', label: 'Confirmed', cls: 'border-emerald-500/60 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300' },
  { id: 'claimed', label: 'Claimed', cls: 'border-sky-500/60 bg-sky-500/12 text-sky-700 dark:text-sky-300' },
  { id: 'doubtful', label: 'Doubtful', cls: 'border-amber-500/60 bg-amber-500/12 text-amber-700 dark:text-amber-300' },
]

/** The player's own timeline of the night: sorted by time, the known time of the find locked in it, nothing sent to the story. */
function Timeline({ chatId, view, run }: { chatId: string; view: CaseView; run: Run }) {
  const [adding, setAdding] = useState(false)
  const [time, setTime] = useState('')
  const [text, setText] = useState('')
  // one order for all: the known time of the find sits where it falls in the night, so earlier events go above it
  const sorted = useMemo(() => view.timeline.map((e, i) => ({ e, i })).sort((a, b) => tlOrder(a.e.time) - tlOrder(b.e.time) || a.i - b.i).map((x) => x.e), [view.timeline])
  const suspects = view.people.filter((p) => !p.victim)
  const done = !!view.ended
  const add = () => {
    if (!time.trim() && !text.trim()) return
    void run(caseBoard(chatId, { op: 'tl-add', time, text, sure: 'claimed' })).then(() => { setTime(''); setText(''); setAdding(false) })
  }
  return (
    <div className="flex flex-col gap-2">
      <p className="text-caption text-muted-foreground">Your own reconstruction of the night, in time order: what happened before the body was found goes above it. Never sent to the story. Times after midnight sort after the evening.</p>
      <ol className="flex flex-col gap-2 border-l-2 border-sky-500/50 pl-3">
        {sorted.map((e) => <TlRow key={e.id} chatId={chatId} entry={e} suspects={suspects} run={run} done={done} />)}
      </ol>
      {!done && (adding ? (
        <div className="flex flex-col gap-1.5 border border-dashed border-sky-500/50 p-2">
          <input value={time} onChange={(e) => setTime(e.target.value)} placeholder="Time: 22:40, late evening, before 6…" maxLength={30} className="h-8 border border-border bg-background px-2 text-caption" aria-label="Time" />
          <Textarea value={text} rows={2} maxLength={400} onChange={(e) => setText(e.target.value)} placeholder="What happened" className="text-caption" />
          <div className="flex gap-1.5">
            <Button size="sm" className="max-md:h-10" onClick={add}>Add</Button>
            <Button size="sm" variant="ghost" className="max-md:h-10" onClick={() => setAdding(false)}>Cancel</Button>
          </div>
        </div>
      ) : (
        <Button variant="outline" size="sm" className="self-start max-md:h-10" onClick={() => setAdding(true)}>
          <Plus aria-hidden="true" />
          Add to the timeline
        </Button>
      ))}
    </div>
  )
}

function TlRow({ chatId, entry: e, suspects, run, done }: { chatId: string; entry: CaseTlEntry; suspects: CasePerson[]; run: Run; done: boolean }) {
  const [time, setTime] = useState(e.time)
  const [text, setText] = useState(e.text)
  const [note, setNote] = useState(e.note)
  const save = (patch: Record<string, unknown>) => void run(caseBoard(chatId, { op: 'tl-edit', id: e.id, ...patch }))
  if (e.locked) {
    return (
      <li className="relative flex flex-col gap-1 border border-sky-500/70 border-l-4 border-l-sky-600 bg-sky-500/10 p-2.5" data-testid="case-tl-found">
        <span className="absolute -left-[19px] top-3 size-2.5 rounded-full bg-sky-600" aria-hidden="true" />
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[15px] font-semibold">{e.time || 'Time not stated'}</span>
          <span className="inline-flex items-center gap-1 border border-sky-600/60 bg-sky-500/15 px-1.5 text-[11px] font-semibold uppercase tracking-wide text-sky-700 dark:text-sky-300"><LockSimple className="size-3" aria-hidden="true" />Known fact</span>
        </div>
        <p className="text-caption">{e.text}</p>
      </li>
    )
  }
  const sure = SURE.find((x) => x.id === e.sure) || SURE[1]
  const toggle = (id: string) => save({ who: e.who.includes(id) ? e.who.filter((x) => x !== id) : [...e.who, id] })
  return (
    <li data-case="tl" className="relative flex flex-col gap-1.5 border border-border bg-card p-2.5">
      <span className="absolute -left-[18px] top-3.5 size-2 rounded-full bg-sky-500/70" aria-hidden="true" />
      <div className="flex flex-wrap items-center gap-1.5">
        <input value={time} disabled={done} onChange={(ev) => setTime(ev.target.value)} onBlur={() => { if (time !== e.time) save({ time }) }} placeholder="time?" maxLength={30} className="h-7 w-28 border border-border bg-background px-1.5 font-mono text-[13px]" aria-label="Time" />
        <div className="flex flex-wrap gap-1" role="group" aria-label="How sure">
          {SURE.map((x) => (
            <button key={x.id} type="button" disabled={done} aria-pressed={e.sure === x.id} onClick={() => save({ sure: x.id })} className={cn('min-h-7 border px-1.5 text-[11px] font-semibold max-md:min-h-10', e.sure === x.id ? x.cls : 'border-border text-muted-foreground')}>
              {x.label}
            </button>
          ))}
        </div>
        {!done && (
          <Button variant="ghost" size="icon-xs" className="ml-auto rounded-none" onClick={() => void run(caseBoard(chatId, { op: 'tl-del', id: e.id }))} aria-label="Remove this entry" title="Remove this entry">
            <Trash />
          </Button>
        )}
      </div>
      <Textarea value={text} disabled={done} rows={2} maxLength={400} onChange={(ev) => setText(ev.target.value)} onBlur={() => { if (text !== e.text) save({ text }) }} placeholder="What happened" className={cn('text-caption', sure.id === 'doubtful' && 'italic')} />
      {suspects.length > 0 && (
        <div className="flex flex-wrap gap-1" aria-label="Who">
          {suspects.map((p) => (
            <button key={p.id} type="button" disabled={done} aria-pressed={e.who.includes(p.id)} onClick={() => toggle(p.id)} className={cn('min-h-7 border px-2 text-[12px] max-md:min-h-10', e.who.includes(p.id) ? 'border-sky-500 bg-sky-500/12' : 'border-border text-muted-foreground')}>
              {p.name.split(' ')[0]}
            </button>
          ))}
        </div>
      )}
      <input value={note} disabled={done} onChange={(ev) => setNote(ev.target.value)} onBlur={() => { if (note !== e.note) save({ note }) }} placeholder="Note" maxLength={400} className="h-7 border border-border bg-background px-1.5 text-caption" aria-label="Note" />
    </li>
  )
}

function Places({ chatId, view, run }: { chatId: string; view: CaseView; run: Run }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="px-1 text-caption text-muted-foreground">Search the place you are in now; a search somewhere else waits until you get there in the story.</p>
      {view.places.map((pl) => (
        <Box key={pl.id} className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold">{pl.name}</span>
            {pl.visited && <Badge variant="outline" className="rounded-none">Visited</Badge>}
          </div>
          {!view.ended && (
            <div className="flex flex-wrap gap-1">
              <Button variant="outline" size="sm" className="max-md:h-10" onClick={() => void run(caseAction(chatId, { kind: 'search', place: pl.id }), NEXT_REPLY)}>
                <MagnifyingGlass aria-hidden="true" /> Look around
              </Button>
              {pl.spots.map((s) => (
                <Button key={s.name} variant={s.searched ? 'secondary' : 'outline'} size="sm" className="max-md:h-10" onClick={() => void run(caseAction(chatId, { kind: 'search', place: pl.id, spot: s.name }), NEXT_REPLY)}>
                  {s.searched ? '✓ ' : ''}{s.name}
                </Button>
              ))}
            </div>
          )}
        </Box>
      ))}
    </div>
  )
}

/** How well a solved case was proved: the right killer always wins, the motive and the key clue make the grade. */
const GRADE_TEXT: Record<'full' | 'motive' | 'clue' | 'name', string> = {
  full: 'Fully proved: the right killer, the right motive and a clue that holds.',
  motive: 'Right killer and motive, but your key clue did not prove it.',
  clue: 'Right killer and your clue held, but you had the motive wrong.',
  name: 'Right killer, but on a hunch: both the motive and the clue were wrong.',
}

function EndedBox({ view }: { view: CaseView }) {
  const e = view.ended!
  return (
    <Box title={e.result === 'solved' ? (e.grade && e.grade !== 'full' ? 'Solved, with holes' : 'Solved') : 'The killer got away'} tone="plot" icon={Gavel}>
      <p className="text-body"><span className="font-semibold">{e.solution.killer}</span> did it.</p>
      {e.result === 'solved' && e.grade && <p className="text-caption">{GRADE_TEXT[e.grade]}</p>}
      <p className="text-caption">Motive: {e.solution.motive}</p>
      {e.solution.method && <p className="text-caption">Method: {e.solution.method}</p>}
      {e.solution.time && <p className="text-caption">When: {e.solution.time}</p>}
      {e.timeline.length > 0 && (
        <ul className="mt-2 flex flex-col gap-0.5 text-caption text-muted-foreground">
          {e.timeline.map((r, i) => <li key={i}><span className="font-mono">{r.time}</span> {r.who} ({r.where}): {r.truth}{r.claim && r.claim !== r.truth ? ' — said: ' + r.claim : ''}</li>)}
        </ul>
      )}
    </Box>
  )
}

function AccuseDialog({ chatId, view, open, onOpenChange, onDone }: { chatId: string; view: CaseView; open: boolean; onOpenChange: (o: boolean) => void; onDone: () => void }) {
  const suspects = view.people.filter((p) => !p.victim)
  const cleared = new Set(view.accused ?? [])
  const keys = [...view.clues.map((c) => ({ id: c.id, label: c.name })), ...view.gossip.filter((g) => g.asClue).map((g) => ({ id: g.id, label: 'Gossip: ' + g.name }))]
  const [suspect, setSuspect] = useState('')
  const [motive, setMotive] = useState('')
  const [clue, setClue] = useState('')
  const [busy, setBusy] = useState(false)
  const go = async () => {
    setBusy(true)
    try {
      const r = await accuse(chatId, { suspect, motive, clue })
      const g = (r as { grade?: string }).grade
      toast(r.result === 'solved'
        ? (g === 'full' ? 'You named the killer and proved it. The confrontation plays in the next reply.' : 'You named the killer, but your case had holes. The truth comes out in the next reply.')
        : r.result === 'failed' ? 'No accusations left. The truth comes out in the next reply.' : 'Wrong person. One accusation used, and the real killer grows bolder.')
      onOpenChange(false)
      onDone()
    } catch (e) {
      err(e)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Accuse</DialogTitle>
          <DialogDescription>Name the killer, their motive and the one clue that proves it. The right killer closes the case; the motive and the clue decide how well you proved it. You have {view.accusations} {view.accusations === 1 ? 'try' : 'tries'} left.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <Select value={suspect || null} onValueChange={(v) => setSuspect(v ?? '')}>
            <SelectTrigger className="h-10 w-full md:h-9" aria-label="Who did it"><SelectValue placeholder="Who did it" /></SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>{suspects.map((p) => <SelectItem key={p.id} value={p.id} disabled={cleared.has(p.id)}>{cleared.has(p.id) ? `${p.name} (already accused)` : p.name}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={motive || null} onValueChange={(v) => setMotive(v ?? '')}>
            <SelectTrigger className="h-10 w-full md:h-9" aria-label="Why"><SelectValue placeholder="Why" /></SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>{view.motives.map((m) => <SelectItem key={m.id} value={m.id}>{m.text}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={clue || null} onValueChange={(v) => setClue(v ?? '')}>
            <SelectTrigger className="h-10 w-full md:h-9" aria-label="The key clue"><SelectValue placeholder="The key clue" /></SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>{keys.map((k) => <SelectItem key={k.id} value={k.id}>{k.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <DialogFooter>
          <Button variant="ghost" className="max-md:h-10" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="max-md:h-10" disabled={busy || !suspect || !motive || !clue} onClick={() => void go()}><Gavel aria-hidden="true" /> Accuse</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * The whole Dashboard in Mystery mode: who is in the scene (the Dashboard sensor still reads it) and the case board.
 * The strip, the phone sheet and the full view render this instead of their own panels.
 */
export function CaseOnlyDash({ chatId, present, avatars, tick, floating = false }: { chatId: string; present: string[]; avatars: Record<string, string | undefined>; tick?: unknown; floating?: boolean }) {
  const phone = useIsMobile()
  const floats = useCaseFloat((s) => s.on) && !phone
  // detached: the docked Dashboard keeps only a note and the way back
  if (floats && !floating) {
    return (
      <div className="flex flex-col items-start gap-2 px-3 py-4" data-testid="dash-case-docked-note">
        <p className="text-caption text-muted-foreground">The case board is in a floating window over the chat. Drag it by its bar, fold it with −, or bring it back here.</p>
        <Button variant="outline" size="sm" onClick={() => setCaseFloat(false)}>
          <ArrowSquareIn aria-hidden="true" />
          Dock it here
        </Button>
      </div>
    )
  }
  return (
    <div className="flex min-w-0 flex-col" data-testid="dash-case-only">
      <div className="flex flex-col gap-2 border-b border-border px-3 py-3">
        <div className="flex items-center gap-2">
          <span className="flex-1 text-caption font-semibold text-muted-foreground">Here now</span>
          {!floating && !phone && (
            <Button variant="ghost" size="sm" className="h-7 rounded-none px-2 text-caption" onClick={() => setCaseFloat(true)} title="Detach the case board into a floating window">
              <ArrowSquareOut aria-hidden="true" />
              Float
            </Button>
          )}
        </div>
        {present.length === 0 ? (
          <p className="text-caption text-muted-foreground">Nobody known yet: the Dashboard reads it after the next reply.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {present.map((n) => (
              <li key={n} className="flex items-center gap-1.5 border border-border px-1.5 py-1">
                <AvatarImg name={n} url={avatars[n]} className="size-7" />
                <span className="text-[13px]">{n}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <CasePanel chatId={chatId} tick={tick} />
    </div>
  )
}
