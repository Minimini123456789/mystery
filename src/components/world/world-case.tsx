// The Case tab of a saved world (plugins/cases): the mystery layer on this world's records. Marks, weak points and
// tells per person, hiding spots per place, the clues, the gossip and the rules. Plus the dialog that imports a
// case text (the authoring format) as a new saved world with its case file.

import { useEffect, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { Detective, FileArrowUp, Plus, Trash, WarningCircle, CheckCircle } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useConfirm } from '@/components/ui/confirm'
import { cn } from '@/lib/utils'
import {
  CASE_DIFFICULTIES, deleteCaseFile, getCaseFile, importCase, listCaseFiles, saveCaseFile,
  type CaseCheck, type CaseDifficulty, type CaseFile, type CaseWorldRecord,
} from '@/lib/cases'

const DIFF_LABEL: Record<CaseDifficulty, string> = { low: 'Low', medium: 'Medium', high: 'High', extreme: 'Extreme' }
const CLUE_TYPES = ['object', 'trace', 'document', 'overheard']
const TRUTHS = ['random', 'true', 'false', 'twisted']
const list = (s: string) => s.split(/\s*[,;]\s*/).map((x) => x.trim()).filter(Boolean)
const err = (e: unknown) => toast.error(e instanceof Error ? e.message : String(e))

const emptyFile = (worldId: string, name: string): CaseFile => ({
  v: 1, id: '', name, worldId, world: { setting: '', tone: '', why: '', common: '' }, people: {}, places: {}, clues: [], gossip: [],
  rules: { victim: 'random', neverKiller: [], alwaysSuspect: [], weapons: [], difficulty: 'medium', accusations: null }, at: Date.now(),
})

/** The case file of one saved world: created on demand, edited in place, saved with one button. */
export function WorldCase({ worldId, worldName, onNewChat }: { worldId: string; worldName: string; onNewChat: () => void }) {
  const [fileId, setFileId] = useState<string | null | undefined>(undefined)
  const [file, setFile] = useState<CaseFile | null>(null)
  const [records, setRecords] = useState<CaseWorldRecord[]>([])
  const [check, setCheck] = useState<CaseCheck | null>(null)
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [confirm, confirmDialog] = useConfirm()

  useEffect(() => {
    let live = true
    listCaseFiles()
      .then((r) => { if (live) setFileId(r.files.find((f) => f.worldId === worldId)?.id ?? null) })
      .catch(() => { if (live) setFileId(null) })
    return () => { live = false }
  }, [worldId])

  useEffect(() => {
    if (!fileId) return
    let live = true
    getCaseFile(fileId)
      .then((r) => { if (!live) return; setFile(r.file); setRecords(r.world?.records ?? []); setCheck(r.check); setDirty(false) })
      .catch(err)
    return () => { live = false }
  }, [fileId])

  const edit = (f: (c: CaseFile) => CaseFile) => { setFile((c) => (c ? f(c) : c)); setDirty(true) }

  const create = async () => {
    setBusy(true)
    try {
      const r = await saveCaseFile(emptyFile(worldId, worldName))
      setFileId(r.file.id)
    } catch (e) { err(e) } finally { setBusy(false) }
  }
  const save = async () => {
    if (!file) return
    setBusy(true)
    try {
      const r = await saveCaseFile(file)
      setFile(r.file)
      setCheck(r.check)
      setDirty(false)
      toast.success('Case saved.')
    } catch (e) { err(e) } finally { setBusy(false) }
  }
  const remove = async () => {
    if (!file || !(await confirm({ title: 'Delete this case?', description: "The world stays; only its mystery layer (marks, clues, gossip, rules) is deleted. Running cases in chats stop working.", actionLabel: 'Delete', destructive: true }))) return
    try { await deleteCaseFile(file.id); setFile(null); setFileId(null) } catch (e) { err(e) }
  }

  if (fileId === undefined) return <p className="text-sm text-muted-foreground">…</p>
  if (!fileId || !file) {
    return (
      <div className="flex flex-col items-start gap-3 border border-border p-4">
        <p className="text-sm text-muted-foreground">This world has no case yet. A case adds a murder mystery on top of its people and places: you mark who could have done what, place the clues, and every new chat builds a fresh, hidden solution.</p>
        <Button onClick={() => void create()} disabled={busy || fileId === undefined} className="max-md:h-10"><Detective aria-hidden="true" /> Make this world a case</Button>
        {confirmDialog}
      </div>
    )
  }

  const people = records.filter((r) => r.kind === 'person' && r.status !== 'past')
  const places = records.filter((r) => r.kind === 'place' && r.status !== 'past')
  const nameOf = (id: string) => records.find((r) => r.id === id)?.name ?? id

  return (
    <div className="flex flex-col gap-4" data-testid="world-case">
      <CheckBox check={check} nameOf={nameOf} />

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void save()} disabled={!dirty || busy} className="max-md:h-10">Save the case</Button>
        <Button variant="outline" onClick={onNewChat} className="max-md:h-10">New chat in this world</Button>
        <Button variant="outline" className="border-destructive/50 text-destructive hover:bg-destructive/10 max-md:h-10" onClick={() => void remove()}><Trash aria-hidden="true" /> Delete case</Button>
      </div>
      <p className="text-caption text-muted-foreground">To play: start a new chat in this world with the detective's card, then open the Dashboard's Case tab and start the case.</p>

      <Section title="Rules">
        <Row label="Victim">
          <Select value={file.rules.victim} onValueChange={(v) => v && edit((c) => ({ ...c, rules: { ...c.rules, victim: v } }))}>
            <SelectTrigger className="h-10 w-full md:h-9"><SelectValue /></SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              <SelectItem value="random">Random each game</SelectItem>
              {people.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </Row>
        <Row label="Difficulty">
          <Select value={file.rules.difficulty} onValueChange={(v) => v && edit((c) => ({ ...c, rules: { ...c.rules, difficulty: v as CaseDifficulty } }))}>
            <SelectTrigger className="h-10 w-full md:h-9"><SelectValue /></SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>{CASE_DIFFICULTIES.map((d) => <SelectItem key={d} value={d}>{DIFF_LABEL[d]}</SelectItem>)}</SelectContent>
          </Select>
        </Row>
        <Row label="Accusations (empty = the difficulty's)">
          <Input type="number" min={1} max={9} value={file.rules.accusations ?? ''} onChange={(e) => { const n = Number(e.target.value); edit((c) => ({ ...c, rules: { ...c.rules, accusations: Number.isInteger(n) && n >= 1 && n <= 9 ? n : null } })) }} className="h-10 md:h-9" />
        </Row>
        <Row label="Never the killer">
          <Chips options={people} picked={file.rules.neverKiller} onChange={(ids) => edit((c) => ({ ...c, rules: { ...c.rules, neverKiller: ids } }))} />
        </Row>
        <Row label="Always a red herring">
          <Chips options={people} picked={file.rules.alwaysSuspect} onChange={(ids) => edit((c) => ({ ...c, rules: { ...c.rules, alwaysSuspect: ids } }))} />
        </Row>
        <Row label="Ways it was done (one per line)">
          <Textarea rows={2} value={file.rules.weapons.join('\n')} onChange={(e) => edit((c) => ({ ...c, rules: { ...c.rules, weapons: e.target.value.split('\n').map((x) => x.trim()).filter(Boolean) } }))} />
        </Row>
      </Section>

      <Section title="The setting (for the case writer)">
        <Row label="Setting"><Textarea rows={2} value={file.world.setting} onChange={(e) => edit((c) => ({ ...c, world: { ...c.world, setting: e.target.value } }))} /></Row>
        <Row label="Tone"><Input value={file.world.tone} onChange={(e) => edit((c) => ({ ...c, world: { ...c.world, tone: e.target.value } }))} className="h-10 md:h-9" /></Row>
        <Row label="Why nobody leaves"><Input value={file.world.why} onChange={(e) => edit((c) => ({ ...c, world: { ...c.world, why: e.target.value } }))} className="h-10 md:h-9" /></Row>
        <Row label="Common knowledge"><Textarea rows={2} value={file.world.common} onChange={(e) => edit((c) => ({ ...c, world: { ...c.world, common: e.target.value } }))} /></Row>
      </Section>

      <Section title="People (private: only the case engine reads this)">
        {people.length === 0 && <p className="text-caption text-muted-foreground">This world has no people records yet. Add them in its World book.</p>}
        {people.length > 0 && <p className="text-caption text-muted-foreground">People with marks are the main cast: each case draws its suspects (and the killer) from them, 3 on Low, 4 on Medium, 5 on High, 6 on Extreme. People without marks are townsfolk who fill out the world: they talk, gossip and witness, but are never suspects.</p>}
        {people.map((p) => {
          const v = file.people[p.id] ?? { marks: [], weak: '', tells: '' }
          const set = (patch: Partial<typeof v>) => edit((c) => ({ ...c, people: { ...c.people, [p.id]: { ...v, ...patch } } }))
          return (
            <div key={p.id} className="flex flex-col gap-1.5 border-t border-border pt-2 first:border-t-0 first:pt-0">
              <span className="font-semibold">{p.name} <span className="text-caption font-normal text-muted-foreground">{v.marks.length ? 'main cast' : 'townsfolk'}</span></span>
              <Row label="Marks (comma-separated traits clues can match)"><Input value={v.marks.join(', ')} onChange={(e) => set({ marks: list(e.target.value) })} className="h-10 md:h-9" /></Row>
              <Row label="Weak point (the secret they lie to protect)"><Textarea rows={2} value={v.weak} onChange={(e) => set({ weak: e.target.value })} /></Row>
              <Row label="Tells (how they act when lying)"><Input value={v.tells} onChange={(e) => set({ tells: e.target.value })} className="h-10 md:h-9" /></Row>
            </div>
          )
        })}
      </Section>

      <Section title="Places: hiding spots">
        {places.map((p) => (
          <Row key={p.id} label={p.name}>
            <Input value={(file.places[p.id]?.spots ?? []).join(', ')} onChange={(e) => edit((c) => ({ ...c, places: { ...c.places, [p.id]: { spots: list(e.target.value) } } }))} placeholder="the desk, the cellar, under the floorboards" className="h-10 md:h-9" />
          </Row>
        ))}
      </Section>

      <Section title="Clues (write them neutrally: what you see, never what it proves)">
        {file.clues.map((cl, i) => {
          const set = (patch: Partial<typeof cl>) => edit((c) => ({ ...c, clues: c.clues.map((x, k) => (k === i ? { ...x, ...patch } : x)) }))
          return (
            <div key={cl.id} className="flex flex-col gap-1.5 border-t border-border pt-2 first:border-t-0 first:pt-0">
              <div className="flex gap-1.5">
                <Input value={cl.name} onChange={(e) => set({ name: e.target.value })} placeholder="Short name" className="h-10 min-w-0 flex-1 md:h-9" />
                <Select value={cl.type} onValueChange={(v) => v && set({ type: v })}>
                  <SelectTrigger className="h-10 w-32 md:h-9"><SelectValue /></SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>{CLUE_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
                <Button variant="ghost" size="icon" aria-label={'Remove ' + cl.name} onClick={() => edit((c) => ({ ...c, clues: c.clues.filter((_, k) => k !== i) }))}><Trash /></Button>
              </div>
              <Textarea rows={2} value={cl.text} onChange={(e) => set({ text: e.target.value })} placeholder="What the investigator sees" />
              <Row label="Can point to (marks, same words as above)"><Input value={cl.points.join(', ')} onChange={(e) => set({ points: list(e.target.value) })} className="h-10 md:h-9" /></Row>
              <Row label="When (optional: what the clue itself shows about time, e.g. after the snow stopped, so after 01:00)"><Input value={cl.when ?? ''} onChange={(e) => set({ when: e.target.value })} className="h-10 md:h-9" /></Row>
              <Row label="Found at (the engine picks one)"><Chips options={places} picked={cl.foundAt} onChange={(ids) => set({ foundAt: ids })} /></Row>
            </div>
          )
        })}
        <Button variant="outline" size="sm" className="self-start max-md:h-10" onClick={() => edit((c) => ({ ...c, clues: [...c.clues, { id: 'k' + (c.clues.reduce((m, x) => Math.max(m, Number(x.id.slice(1)) || 0), 0) + 1), name: '', type: 'object', foundAt: [], text: '', points: [] }] }))}><Plus aria-hidden="true" /> Add a clue</Button>
      </Section>

      <Section title="Gossip (rumours: true, false or twisted)">
        {file.gossip.map((g, i) => {
          const set = (patch: Partial<typeof g>) => edit((c) => ({ ...c, gossip: c.gossip.map((x, k) => (k === i ? { ...x, ...patch } : x)) }))
          return (
            <div key={g.id} className="flex flex-col gap-1.5 border-t border-border pt-2 first:border-t-0 first:pt-0">
              <div className="flex gap-1.5">
                <Input value={g.about} onChange={(e) => set({ about: e.target.value })} placeholder="About (a person or a place)" className="h-10 min-w-0 flex-1 md:h-9" />
                <Select value={g.truth} onValueChange={(v) => v && set({ truth: v })}>
                  <SelectTrigger className="h-10 w-32 md:h-9"><SelectValue /></SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>{TRUTHS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
                <Button variant="ghost" size="icon" aria-label="Remove the rumour" onClick={() => edit((c) => ({ ...c, gossip: c.gossip.filter((_, k) => k !== i) }))}><Trash /></Button>
              </div>
              <Textarea rows={2} value={g.says} onChange={(e) => set({ says: e.target.value, name: g.name || e.target.value.slice(0, 40) })} placeholder="The rumour, as townsfolk tell it" />
              <Row label="Heard from (people or places)"><Chips options={[...people, ...places]} picked={g.from} onChange={(ids) => set({ from: ids })} /></Row>
            </div>
          )
        })}
        <Button variant="outline" size="sm" className="self-start max-md:h-10" onClick={() => edit((c) => ({ ...c, gossip: [...c.gossip, { id: 'g' + (c.gossip.reduce((m, x) => Math.max(m, Number(x.id.slice(1)) || 0), 0) + 1), name: '', about: '', says: '', from: [], truth: 'random' }] }))}><Plus aria-hidden="true" /> Add a rumour</Button>
      </Section>

      <Button onClick={() => void save()} disabled={!dirty || busy} className="self-start max-md:h-10">Save the case</Button>
      {confirmDialog}
    </div>
  )
}

function CheckBox({ check, nameOf }: { check: CaseCheck | null; nameOf: (id: string) => string }) {
  if (!check) return null
  const good = check.killers.length > 0
  return (
    <div className={cn('flex flex-col gap-1 border p-3 text-sm', good ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-amber-500/40 bg-amber-500/10')}>
      <span className="flex items-center gap-1.5 font-semibold">
        {good ? <CheckCircle className="size-4" aria-hidden="true" /> : <WarningCircle className="size-4" aria-hidden="true" />}
        {good ? 'Solvable: ' + check.killers.length + ' possible killer' + (check.killers.length === 1 ? '' : 's') + ' (' + check.killers.map(nameOf).join(', ') + ')' + (check.maxSuspects ? ', up to ' + check.maxSuspects + ' suspects' : '') : 'Not solvable yet'}
      </span>
      {check.problems.map((p, i) => <span key={i} className="text-caption">{p}</span>)}
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 border border-border p-3">
      <h3 className="font-heading text-base">{title}</h3>
      {children}
    </section>
  )
}

/** A field with its caption; a group (not a label), so a row of chips is not clicked by its caption. */
function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-1 text-sm">
      <span className="text-caption text-muted-foreground">{label}</span>
      {children}
    </div>
  )
}

function Chips({ options, picked, onChange }: { options: CaseWorldRecord[]; picked: string[]; onChange: (ids: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-1">
      {options.map((o) => {
        const on = picked.includes(o.id)
        return (
          <button key={o.id} type="button" aria-pressed={on} onClick={() => onChange(on ? picked.filter((x) => x !== o.id) : [...picked, o.id])} className={cn('min-h-7 border px-2 text-[12px] max-md:min-h-10', on ? 'border-pink-500 bg-pink-500/12' : 'border-border text-muted-foreground')}>
            {o.name}
          </button>
        )
      })}
      {options.length === 0 && <Badge variant="outline" className="rounded-none">none in this world</Badge>}
    </div>
  )
}

/** Paste a case text (the World Authoring Guide's format): it becomes a new saved world and its case. */
export function ImportCaseDialog({ open, onOpenChange, onImported }: { open: boolean; onOpenChange: (o: boolean) => void; onImported: (worldId: string) => void }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const go = async () => {
    setBusy(true)
    try {
      const r = await importCase(text)
      if (r.warnings.length) toast.warning(r.warnings.slice(0, 3).join(' '))
      toast.success(r.check.killers.length ? 'Imported. ' + r.check.killers.length + ' possible killers.' : 'Imported, but the case is not solvable yet: see its Case tab.')
      setText('')
      onOpenChange(false)
      onImported(r.worldId)
    } catch (e) { err(e) } finally { setBusy(false) }
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Import a case</DialogTitle>
          <DialogDescription>Paste a world written with [WORLD], [NPC], [LOCATION], [CLUE], [GOSSIP] and [RULES] entries. The public parts become a saved world; the private parts become its case.</DialogDescription>
        </DialogHeader>
        <Textarea rows={14} value={text} onChange={(e) => setText(e.target.value)} placeholder="[WORLD: Kvitvik]&#10;Setting: …" className="font-mono text-caption" />
        <DialogFooter>
          <Button variant="ghost" className="max-md:h-10" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="max-md:h-10" disabled={busy || !text.trim()} onClick={() => void go()}><FileArrowUp aria-hidden="true" /> Import</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
