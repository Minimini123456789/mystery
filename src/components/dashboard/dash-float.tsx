// The case Dashboard as a floating window over the chat (desktop): dragged by its bar, resized from its corner,
// folded into a round chip, docked back with one button. Built on the same box as the places map (lib/float-box.ts);
// where it stands is kept per chat in this browser, whether it floats at all is one switch (useCaseFloat).

import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowSquareIn, Detective, Minus } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { stageArea } from '@/components/chat/expression-panel'
import { useIsMobile } from '@/hooks/use-mobile'
import { CHIP, boxRect, dragTo, loadBox, resizeTo, saveBox, setFolded, type FloatBox } from '@/lib/float-box'
import { setCaseFloat, useCaseFloat } from '@/lib/cases'
import { cn } from '@/lib/utils'
import { CaseOnlyDash } from './dash-case'

const NAME = 'case'
const TAP_SLOP = 8
const storage = (): Storage | null => { try { return localStorage } catch { return null } }

export function DashFloat({ chatId, present, avatars, tick }: { chatId: string; present: string[]; avatars: Record<string, string | undefined>; tick?: unknown }) {
  const phone = useIsMobile()
  const on = useCaseFloat((s) => s.on)
  const ask = useCaseFloat((s) => s.ask)
  const [box, setBox] = useState<FloatBox>(() => loadBox(NAME, chatId, storage()))
  const [forChat, setForChat] = useState(chatId)
  if (forChat !== chatId) {
    setForChat(chatId)
    setBox(loadBox(NAME, chatId, storage()))
  }
  const boxRef = useRef(box)
  boxRef.current = box
  const update = useCallback((fn: (b: FloatBox) => FloatBox, transient = false) => {
    const next = fn(boxRef.current)
    boxRef.current = next
    setBox(next)
    if (!transient) saveBox(NAME, chatId, next, storage())
  }, [chatId])

  const [, bump] = useState(0)
  useEffect(() => {
    const re = () => bump((n) => n + 1)
    window.addEventListener('resize', re)
    return () => window.removeEventListener('resize', re)
  }, [])
  const area = stageArea(chatId)
  const areaRef = useRef(area)
  areaRef.current = area

  // pressing "Float" opens the window, at a size that fits the case board the first time
  useEffect(() => {
    if (!ask) return
    update((b) => setFolded(b.w === null ? { ...b, w: 400, h: Math.min(640, Math.round(areaRef.current.h * 0.8)) } : b, false, areaRef.current, false))
  }, [ask, update])

  const dragRef = useRef<{ dx: number; dy: number; sx: number; sy: number; moved: boolean } | null>(null)
  const resizeRef = useRef<{ x: number; y: number; w: number; h: number } | null>(null)
  const movedRef = useRef(false)
  useEffect(() => {
    const up = () => {
      if (!resizeRef.current && !dragRef.current) return
      resizeRef.current = null
      dragRef.current = null
      update((b) => b)
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.buttons === 0) { up(); return }
      const rs = resizeRef.current
      if (rs) {
        update((b) => resizeTo(b, { w: rs.w + (e.clientX - rs.x), h: rs.h + (e.clientY - rs.y) }, areaRef.current, false), true)
        return
      }
      const d = dragRef.current
      if (!d) return
      if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < TAP_SLOP) return
      d.moved = true
      movedRef.current = true
      update((b) => dragTo(b, { x: e.clientX - d.dx, y: e.clientY - d.dy }, areaRef.current, false), true)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [update])
  const startDrag = (e: React.PointerEvent) => {
    const r = boxRect(boxRef.current, areaRef.current, false)
    update((b) => ({ ...b, x: r.x, y: r.y }), true)
    dragRef.current = { dx: e.clientX - r.x, dy: e.clientY - r.y, sx: e.clientX, sy: e.clientY, moved: false }
    movedRef.current = false
  }
  const fold = (v: boolean) => update((b) => setFolded(b, v, areaRef.current, false))

  if (!on || phone) return null
  const r = boxRect(box, area, false)

  if (box.folded) {
    return (
      <div className="fixed z-30 touch-none select-none" style={{ left: r.x, top: r.y, width: CHIP, height: CHIP }} onPointerDown={startDrag} data-testid="case-float-chip">
        <button
          type="button"
          onClick={() => { if (movedRef.current) { movedRef.current = false; return } fold(false) }}
          className="flex size-full items-center justify-center rounded-full border border-amber-500/60 bg-card text-amber-600 shadow-lg ring-amber-500/50 hover:ring-2 focus-visible:ring-2 dark:text-amber-300"
          aria-label="Open the case board"
          title="Open the case board (drag to move)"
        >
          <Detective className="size-6" weight="duotone" aria-hidden="true" />
        </button>
      </div>
    )
  }

  return (
    <div
      role="dialog"
      aria-label="Case board"
      data-testid="case-float"
      className="fixed z-30 flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-xl"
      style={{ left: r.x, top: r.y, width: r.w, height: r.h }}
    >
      <div
        className="flex shrink-0 cursor-grab touch-none select-none items-center gap-1 border-b border-border px-2 py-1 active:cursor-grabbing"
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button, input')) return
          try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* a drag without capture still works */ }
          startDrag(e)
        }}
        title="Drag to move"
      >
        <Detective className="size-4 shrink-0 text-amber-700 dark:text-amber-300" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate text-sm font-medium">Case board</span>
        <Button variant="ghost" size="icon" className="size-8 shrink-0" onClick={() => fold(true)} aria-label="Fold into a chip" title="Fold into a chip">
          <Minus className="size-4" aria-hidden="true" />
        </Button>
        <Button variant="ghost" size="icon" className="size-8 shrink-0" onClick={() => setCaseFloat(false)} aria-label="Dock back into the Dashboard" title="Dock back into the Dashboard">
          <ArrowSquareIn className="size-4" aria-hidden="true" />
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <CaseOnlyDash chatId={chatId} present={present} avatars={avatars} tick={tick} floating />
      </div>
      <span
        onPointerDown={(e) => {
          e.stopPropagation()
          try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* a resize without capture still works */ }
          resizeRef.current = { x: e.clientX, y: e.clientY, w: r.w, h: r.h }
        }}
        onDoubleClick={() => update((b) => ({ ...b, w: 400, h: 600 }))}
        className={cn('absolute bottom-0 right-0 flex size-7 cursor-nwse-resize touch-none items-end justify-end bg-card/80 p-1 text-muted-foreground')}
        role="separator"
        aria-label="Resize"
        title="Drag to resize"
      >
        <svg viewBox="0 0 10 10" className="size-2.5" aria-hidden="true"><path d="M9 1 1 9M9 5 5 9" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinecap="round" /></svg>
      </span>
    </div>
  )
}
