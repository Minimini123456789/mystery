// Characters: every character card (groups too). A tile continues the card's latest chat, or starts one.

import { Users } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { useApp } from '@/lib/store'
import { DEFAULT_AVATAR } from '@/lib/utils'
import { BlockCard, BlockHead, EmptyLine } from '@/components/home/home-frame'
import { latestChatOf } from '@/components/home/block-library'

export interface CharacterTile { id: string; name: string; avatar: string | null; group: boolean }

export function CharactersView({ items, onOpen, onAll }: { items: CharacterTile[]; onOpen: (id: string) => void; onAll: () => void }) {
  return (
    <BlockCard>
      <BlockHead
        tone="violet"
        icon={Users}
        title="Characters"
        aside={
          <>
            {items.length > 0 && <span className="text-caption tabular-nums">{items.length}</span>}
            <Button variant="ghost" size="sm" className="max-md:h-10" onClick={onAll}>Manage</Button>
          </>
        }
      />
      {items.length === 0 ? (
        <EmptyLine>No characters yet. Make one on the Characters page.</EmptyLine>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-3 p-4">
          {items.map((c) => (
            <li key={c.id} className="min-w-0">
              <button type="button" onClick={() => onOpen(c.id)} className="flex w-full min-w-0 flex-col gap-1.5 rounded-lg p-1 text-left transition-colors hover:bg-accent">
                <span className="relative block aspect-[3/4] w-full overflow-hidden rounded-lg border border-border">
                  <img src={c.avatar || DEFAULT_AVATAR} alt="" aria-hidden="true" className="size-full object-cover" />
                  {c.group && <span className="absolute top-1.5 right-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[11px] text-white">Group</span>}
                </span>
                <span className="truncate text-caption font-medium">{c.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </BlockCard>
  )
}

export function CharactersBlock() {
  const characters = useApp((s) => s.characters)
  const chats = useApp((s) => s.chats)
  const openChat = useApp((s) => s.openChat)
  const startChatAndOpen = useApp((s) => s.startChatAndOpen)
  const navigate = useApp((s) => s.navigate)
  const items = [...characters]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((c) => ({ id: c.id, name: c.name, avatar: c.avatar || null, group: c.isGroup === true }))
  return (
    <CharactersView
      items={items}
      onAll={() => navigate('characters')}
      onOpen={(id) => {
        const latest = latestChatOf(chats, id)
        if (latest) openChat(latest.id)
        else void startChatAndOpen(id)
      }}
    />
  )
}
