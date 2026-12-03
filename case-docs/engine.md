# Mystery Engine — System Spec (Molfar: the Mystery app)

Status: built and in use, updated 2026-12-01 (talk recaps; the Mystery app; Casebook draws clue pictures; graded accusations; guardrails)
Companion doc: *Mystery Engine — World Authoring Guide* (how worlds and case files are written)

## 1. Goal

A murder-mystery system where **{{user}} is the investigator** and does not know the solution. A detective (a Narrator card, e.g. Cormac Thursby) has hired {{user}} and guides them. The system works with **any world and case file** written in the authoring format: it reads the cast, places, clues and gossip, then secretly builds a new case every game.

## 2. Ground rules

- **One plugin, `plugins/cases`,** in the **Mystery** app (`apps/mystery`, a fork of Vertep made for murder mysteries; section 15). Vertep's own copy (`apps/roleplay`) is no longer updated. Every chat has the Case function and a case-only Dashboard; the other Dashboard trackers (mood, outfit, held items) are off.
- **The truth is locked.** Once a case starts, the solution never changes.
- **Two model calls of its own:** the case writer, once at case start (section 4), and a short recap when a private talk ends (section 8). It uses the chat's model unless `cases/config.json` names another.
- **The card stays basic.** The detective card holds personality only; every case detail comes from the system.
- **Token economy:** each reply gets a short case note with only what that moment needs, never the whole case.
- **No inventions.** Only the people in the World and case file exist, and only the clues the case gives exist. The detective card's system prompt and every case note say so.

## 3. Parts at a glance

| Part | What it does | Model sees | {{user}} sees |
| --- | --- | --- | --- |
| World (library) | People, places, lore | The World entries | Through the story |
| Case file | Cast with marks, clues, weapons, gossip, rules, difficulty | Never whole | Never |
| Case state (per chat) | The locked solution and game progress | A per-reply slice | Never |
| Case note | One short system note per reply | Yes | No |
| Board actions | Search, take aside, watch, press, confront, rumour | The result | Yes (as a line in their message) |
| Fate cards | Events that push a stuck case | When drawn | Through the story |
| Case board | Dashboard: suspects, clues, gossip, timeline, places, accuse | No | Yes |
| Clue pictures | A picture of every clue found, posted in the chat | No | Yes |

**Import a case** turns one pasted case text into two things: a **World** (the town's people and places, listed under Worlds) and a **case file** tied to it (the mystery: cast with marks, clues and their spots, weapons, gossip, rules). The public detail lines go into the World records the story reads: `The day` and `Weather and light` into the town's record (and the case file, for the case writer), `Belongings` into each person's, `Things here` into each place's. Every import gets new ids. A **game** is made per chat when the case is built, at the difficulty picked then: victim, killer, weapon, which clues are real, which innocents are set up to look guilty, clue spots, extra noise clues and the writer's timeline, all saved in that chat's case state. The case file itself is never changed; its `Difficulty:` only sets which difficulty the picker starts on.

Files, all under `apps/mystery/data/`:

| Data | Where |
| --- | --- |
| Case files | `cases/files/<id>.json` |
| World library | `world/library/<id>.json` |
| A chat's World (the one the story plays in) | `world/state/<chatId>.json` |
| Case state | `cases/state/<chatId>.json` |
| Case settings (writer model, reply settings) | `cases/config.json` |
| The World DM's Case keeper profile | `world/profiles/p-case-keeper.json` |

## 4. Case start

Started from **Home → Cases → Start** (difficulty picked on the case's row, the detective in the start window: a new chat in the case's World, then the case is built), or from a chat's Case tab ("Build the case").

1. **Main cast and townsfolk.** People with marks are the main cast; people without marks are townsfolk who fill out the world and are never suspects.
2. **Victim** (fixed or random) and **suspects** from the main cast. The victim is never a suspect. The case's **doctor** (`Doctor:` in [RULES], `rules.doctor`) is never the victim, a suspect or the killer: they examine the body and give the time of death, named in the known facts ("Sven Rosell puts the time of death…"). The check asks for a Doctor line. The number of suspects is set by difficulty (section 9), at least 3, and the killer is always one of them.
3. **Clue meanings.** Real clues match the killer's marks. The difficulty's number of innocent suspects are **red herrings**, set up to look guilty: non-real clues that fit their marks point at them (an innocent no clue fits can't be framed). The rest is noise and means nothing. Each clue is placed at one of its places and spots.
4. **Weapon.** One of the case's `[WEAPON]` entries, picked at random and not tied to the killer's marks (any killer can use any weapon). It adds two findable traces that point at nobody: **Missing: <weapon>** (the Missing sign, at the Kept at place and spot) and **<weapon>** itself (its Description, at the Ends up place and spot), with meaning `weapon`, kept as `wk` and `we` in the game's extra clues; both spots get Search buttons. Every case should have at least five weapons kept in different places; the check warns about fewer. A case file with no `[WEAPON]` entries falls back to the rules' `Weapon:` methods (no traces), and the check warns about that too.
5. **Fair-play check.** The killer must be the only suspect who fits all real clues together. A case file that cannot give that is refused with a clear message.
6. **The case writer** (one model call) gets the world's `The day` and `Weather and light` as fixed facts the timeline must fit, and the weapon (where it is kept, who can get at it, where it ends up), and is told who the doctor is (not a suspect, not the finder) and that how the body was found names only the body, the place, the time and the finder, told plainly with no suspicion cast on anyone (not "claiming he had gone to…"), and writes motives, how the killer got hold of the weapon (`weaponGot`, added to the method shown at the end), cover stories, a hidden timeline with clock times, each person's timed claims, the time the body was found, the death window, the last sighting, a `when` for each clue, and the extra noise clues for the difficulty. A failed writer falls back to plain stand-ins. `plainFind` then drops any sentence after the first of the finding text that names a weapon or a clue (by the last word of its name), so the opening never hands over evidence.
7. **Starting clues:** the detective hands over the starting clues: one real and one other on Low (2), one real and two others on the rest (3).
8. **Rumour truth:** a rumour with `Can point to` (a Mark, like a clue) gets its truth from the crime: it fits the killer, `true`; it fits a red herring, `twisted`; else `false`. Other rumours keep their Truth, `random` picked per game. Put to a person who fits it (a pointed rumour taken as a clue), a true or twisted one cracks them (the killer slips, an innocent admits their own secret), a false one makes them call it a lie. In Accuse, a heard pointed rumour that is true counts as proof against the right killer, as does any rumour that broke the killer's story. The check flags a rumour that points at a Mark nobody has.
9. **The night: where everyone was.** Main-cast `Schedule:` (the day of the murder, hour by hour, until people went their own ways) and `Sleeps:` (where, and with whom: who can vouch) are public lines in each person's record ("Today: …", "Sleeps: …") and in the case file; the case writer's hidden night starts where each schedule ends, and a roommate backs a true story but is asleep or unsure for a false one. The writer also gives each suspect a `route` (clock time + place they really passed through after their schedule) and `seenAs` (how they look from afar, never a name). Townsfolk with `Sees:` (places named in it, a clock window that may run past midnight) are watchers: `sightingsOf` matches every route point a watcher's places and window cover (the killer's first, at most two per watcher, eight in all) into a **sighting**, "At about 00:40 I saw a figure in a pale coat at the lake path." Made in code from the hidden night, so always true; the look reads inside the sentence ("I saw a tall man…"). A rumour about the killer with random truth is always true, since their secret is what the motive is built on. Sightings join that game's rumours (`gameFile`, ids `s1`…, truth `true`, from the watcher): a watcher in the scene tells theirs before any rumour, and it lands on the board once a reply has told it. The check asks for Schedule and Sleeps for the whole main cast and at least one watcher.
10. **Starting rumours:** the town's talk {{user}} already knows: the rumours marked `Start: yes` (keep pointed rumours unmarked, so they are earned), else up to two picked each game (rumours heard at a place first). They are on the board from the start ("Known from the start"), and the opening note tells the story that people here are already talking (neutral wording, so it fits an island estate as well as a town).
11. **Board start:** the timeline opens with the locked known facts (section 8).

## 5. Each reply: the case note

The plugin adds one short system note to every send, continue and swipe. It holds only:

- **Cast:** who exists in the case, so the model invents no one.
- **Known police facts:** when and where the body was found, the doctor's window, the last sighting.
- **Fixed evidence:** no evidence exists beyond what the note gives.
- **People present:** what each one claims, including clock times if asked. The truth is given only for innocents, never for the killer.
- **Trait questions:** when {{user}} asks who has a trait ("who is left-handed?"), everyone in the case file with it. People say who they know of and may admit they can't vouch for everyone ("there could be others I don't know about"), but never claim or hint that others, or people in general, have it (a story once said "half the men in the parish" smoke a pipe; fixed 2026-12-03).
- **The detective's doubts:** about what a clue means, or that he doesn't know everyone; never facts that weaken a clue (others with the trait, a common habit, an explanation nobody gave).
- **Finds:** a clue found this turn, described plainly, with what it shows about time.
- **Rumours:** when a rumour's source (a person present, or the place) is in the scene, the note asks the story to pass it on in this reply. It is **offered**, not yet heard: it lands on the board only once a reply has told it (`settleRumours`, a loose match on the rumour's own words or its subject plus one of them, checked when the board reads the case after the reply). A reply that skips it frees it at the next turn, to come up again later. One rumour at a time.
- **Fate card** (if one was drawn), never involving the killer.

Never included: who the killer is, the motive as fact, the full timeline, or {{user}}'s board marks and notes.

**Timing fix:** the note reads {{user}}'s current message from the request itself, so actions apply on the same turn (they used to lag one turn).

## 6. Board actions

Board buttons don't send anything hidden. Each one **adds a visible line to the message box**, for example *"I search the kitchen bin."* {{user}} can edit or delete it, and the action applies when the message is sent (removing the line cancels it).

| Action | Line | How it resolves |
| --- | --- | --- |
| Search a spot | *I search X.* | A spot with a clue: found and added to the board. Nothing there: "nothing of note". |
| Look around | *I look around P.* | A nudge toward a hidden spot, set by difficulty. |
| Take aside | *I take N aside to talk alone.* | A private talk with one present person. |
| Watch | *I watch N closely as they answer.* | Shows a tell if they are lying. The result goes on their suspect card ("Read: suspicious" or "Read: nothing unusual", with the tell and what was being discussed). |
| Press | *I press N on their story.* | Pushes on their claim. |
| Confront | *I confront N with a clue.* | Evidence against a claim. |
| Put a rumour | *I put the rumour to N: "…".* | Asks about a heard rumour. |
| End private talk | *I end the private talk with N.* | After the reply, a short recap of what they claimed (with the story's day and time) is added to their suspect card. |

Question, watch and press need the person to be present ("N is not here. Find them first.").

Free-text searches also count when they name a spot ("I check the back door").

## 7. The detective

- **One card per case**, written for that case's era, place and season: who the detective is, why they are there and why they hired {{user}}, and a first message set in that case. It never holds clues, suspects or the solution (the engine builds those every game), and the detective gets no habit a clue points to. Kvitvik's detective is Cormac Thursby; Lindgården's is Karl Ödman. Both cases have three to five rumours that point like clues, name their card with `Detective:` and their doctor with `Doctor:` in [RULES] (Kvitvik: Anne Lie, the town's doctor; Lindgården: Sven Rosell, the provincial doctor stranded with Hugo), carry the detail lines and five weapons each (Kvitvik: sleeping pills from Marit's nursing bag, a spanner from Tor's workshop, a boat hook from Ingrid's porch, a brass candlestick from the church sacristy, an iron poker from Sjøbua's stove; Lindgården: sleeping powder from the bathroom cabinet, an oar from the boathouse, Gustaf's walking stick from the veranda, a silk scarf from the hall bureau, a wood axe from the hay barn).
- **`Detective:` in [RULES]** names the case's card (`rules.detective`, listed with each case). Home → Cases → Start picks that card and says so ("Written for …"); the player may pick another, and a missing card is named.

- Card = who the detective is (Narrator card type, quoted speech). Starting clues come from the case.
- He doesn't know the killer. His readings come only from what was found, and he hedges them.
- He guides (where to look, whom to ask) and never names conclusions.
- Hints grow when {{user}} is stuck, capped by difficulty (section 9).

## 8. Case board (Dashboard)

Case-only Dashboard in every chat. Can be detached into a **floating window** (Float / Dock).

- **Suspects:** the suspects for this difficulty, with a "Not met yet" badge, status (unknown, suspect, ruled out), private notes, linked clues, the Read results, and a **Talk** recap for each private talk. A recap is one model call made only from what was said in the talk (never the case notes). It's written when the talk ends, or when {{user}} takes someone else aside.
- **Clues** (amber): where, how found, **When** (what the clue tells about time), links, notes, "+ Timeline".
- **Gossip** (violet): the rumours known from the start, then each one a reply has told; mark important, take as a clue, "+ Timeline".
- **Timeline** (sky): {{user}}'s own, editable. The known facts (body found, last seen, death window) are **locked**. Everything is sorted by time, so events before the find go above it.
- **Places:** every place with a button for **every spot where something can be found**: the case file's spots plus each clue's own spot, including the writer's extra clues. Spots searched are ticked. Overheard clues have no spot by design.
- **Accuse:** suspect + motive + one key clue (any found clue, or any rumour marked as a clue), with tries left; someone already accused wrongly is greyed out (section 11).

Marks and notes are never sent to the model.

## 9. Difficulty

| | Low | Medium | High | Extreme |
| --- | --- | --- | --- | --- |
| Suspects (from the main cast) | 3 | 4 | 5 | 6 |
| Extra noise clues (case writer) | none | +2 | +4 | +6 |
| Innocents set up to look guilty (red herrings) | 1 | 2 | 3 | all of them |
| Accusations (always fewer than suspects) | 1 | 2 | 2 | 2 |
| Stuck after (replies without a clue) | 6 | 10 | 15 | 20 |
| Detective hints | names the place | names the person | a direction | rare |
| Tells when watched | obvious | clear | subtle | very subtle |
| Look-around nudge | points to the spot | names the area | a faint feeling | none |
| Contradictions flagged | yes | no | no | no |
| Fate cards | no | yes | yes | yes |

## 10. Fate cards

Drawn when a case is stuck (Medium and up). **No Fate card ever involves the killer.**

- **Alibi:** an innocent's alibi is confirmed or broken.
- **Confession:** an innocent confesses a side secret, clearing them of the murder.
- **Panic:** an innocent acts suspiciously out of fear.
- **Moved:** a non-real clue is moved to another spot (still findable).

## 11. Accusation and endings

{{user}} picks suspect + motive + one key clue. Code judges it against the locked solution. **Naming the killer always closes the case as solved**; the motive and the clue give the grade: *full* (both right), *motive* (right motive, the clue doesn't prove it), *clue* (the clue holds, wrong motive) or *name* (a hunch). The ending reply plays the confrontation to fit the grade, and the board and Casebook show it. A wrong person costs a try, and that innocent can't be accused again (the Accuse list marks them "already accused"). Tries are capped below the game's number of suspects, including a case file's own Accusations number. With no tries left the case fails and the truth is shown. After any ending the board shows the solution and the hidden timeline.

## 12. Clue pictures

When image generation is on (Tools → Image Generation), every clue found is drawn and **posted in the chat**: not on the board, not in a gallery.

- **When:** the 3 starting clues when a case begins; each later clue under the reply that found it (it waits until the reply is done).
- **Prompt:** built only from the clue card and the case file, never the hidden case notes, object first:
  1. **The object** as a close-up, just as it was found and left (seen at a slight angle, ordinary, with the wear, smudges and dust of real use): the clue's **Picture** line from the case file when the author wrote one (plain looks for unusual things), else its description, with the name in front when the text doesn't say what it is.
  2. **A soft, out-of-focus backdrop** of the spot and place: an interior with walls, floor and furniture for indoor spots, outdoors for yards, paths, snow and the like. No long place description (its names came out as signs).
  3. **A plain-scene line**, in positive words only ("an empty, quiet scene with plain, unmarked surfaces"): image models read "no text" as "text".
  4. **The picture style**, last: set in Casebook's Clues tab (look only), default `CLUE_STYLE_DEFAULT`; the chat's prompt prefix is used only if no style can be read.
- **Marks, not symbols:** Picture lines in both cases describe what is really left behind, worn and partial, and leave out words that call up an icon (the lipstick glass is "a thin, broken streak of waxy red on the rim"; "lipstick" drew a kiss). No extra avoid-list: Molfar puts "(Avoid: …)" inside the prompt and Z-Image Turbo reads those words as part of the picture (tried and taken out 2026-12-03).
- **Install note:** the script that re-imports a case under its old ids must also map the watchers' places (`sees.places`) and the doctor; a missed map gave watchers the wrong places once (fixed 2026-12-03).
- **Spots that fit, and free:** when a game hides a clue, it goes to the Searchable spot whose words the clue uses (`spotFor`), else any spot of the place, and a spot nothing else uses yet comes first (the weapon's two spots are taken first; of a clue's places, one with a free spot is chosen). In tests, no spot holds two finds.
- **No invented evidence:** each picture asks for the object alone in an empty scene.
- **Hidden from the model**, like pictures from `/imagine`. The caption reads "Clue: <name>".
- **Kept with the case:** every picture the chat draws is also saved in Mystery's own data, `cases/img/<key>.txt` (a JPEG data URL, at most 1280 px), under the same key as Casebook's (`attachedKey`: case name + clue name; a weapon's two finds by the weapon's name, `weapon-<name>` and `weapon-<name>-missing`). The next game shows the saved picture instead of drawing again, and exporting Mystery takes the pictures along. **One picture per clue for both apps:** Mystery and Casebook each show the **newest** of the two stores (Mystery's `cases/img/index.json` and Casebook's `clue-images.json`, by `at`; `newestPicture`, shared code), so a picture drawn or attached in Casebook, or drawn or redrawn in a chat, becomes the clue's picture everywhere. Casebook can't delete Mystery's copy, so **Remove** in Casebook is kept as a newer "removed" entry: both apps then show none until the clue is drawn again. Only when no picture is kept does the chat draw a new one. `GET/PUT /cases/clue-image` (only for a found clue; `fresh=1` for Redraw).
- **Redraw:** a button under each clue picture draws it again with the current prompt and prefix (skipping the saved picture), saves the new one with the case, and puts it in the old one's place.
- **Once per clue:** a chat seen for the first time draws only clues found in the last 15 minutes, so an old case doesn't draw everything at once. If drawing fails (for example ComfyUI is closed), a message names the clue, and it isn't retried; use Redraw later.

Setup used now: ComfyUI with Z-Image Turbo (`z-image-turbo-molfar.json`), prompt style Description. Z-Image Turbo knows common objects best, so unusual clues need a Picture line.

## 13. Casebook (its own tab)

A separate, read-only app (`apps/casebook`) that shows the case in its own tab next to the **Mystery** app (`apps/mystery`, the murder-mystery fork of Vertep). Use **Split** to see both at once.

- **Reads Mystery's files only**, through Molfar's read grant, which the user allows once: Mystery's `cases/state`, `cases/files`, `world/library`, `world/state`, the chat titles and `settings.json` (only the four Image Generation values leave it: prefix, avoid-list, model, on/off). It never changes Mystery's files; every change to the case is made on the case board in Mystery.
- **Same view as the board:** its plugin is built from a copy of the Cases plugin and uses the same `playerView`, so it works with any case file the Cases plugin can play, and it never shows the hidden solution while a case runs. Rebuild it (`build.sh`) after changing the Cases plugin.
- **Board (the first tab):** a corkboard in a wooden frame. Suspect files (with a status stamp), photos of the clues found (their attached picture), and rumours on sticky notes, each held by a red pin. Drag a card to move it; drag from a pin to another card to tie **red wool**; click the knot on a strand to cut it; double-click a card to open it in its tab. The victim, the suspects, found clues and heard rumours go up by themselves; townsfolk wait in a tray until pinned, and any card can be taken off. Zoom 40–140 %, **Tidy up** puts every card back in its first place (the wool stays). Kept per case in Casebook's own `board-<chatId>.json` (`GET/PUT /casebook/board`); never sent to Mystery or the model, and it shows nothing the board in Mystery wouldn't.
- **The case-file look:** the other tabs are paper on a dark desk: people as manila files with a paperclip, rumours as taped slips, clues as evidence tags with the picture as a photo.
- **People:** every person in the case's saved World (the authored record, not the chat's rewritten copy), as the victim, the suspects (the board's list) and the rest of the town. Each card shows the record split into labelled lines (Looks, Manner, Routine…), relationships linked to people, and what the player knows: claim, Talk recaps, Read results, linked clues, notes.
- **Gossip:** each heard rumour filed under the people it comes from and is about. "About" is matched by name, so authors should use exact names.
- **Whereabouts:** one row per person (the victim, then the suspects): the fixed day (Today), where they slept and who could vouch (Sleeps), their story once told and their latest talk recaps; above it the known facts (body found, last seen, the doctor's window), below it every sighting heard, sorted through the night.
- **Town map:** a ring of people with lines from the World's Relationships lines; clicking a person shows their card.
- **Refresh** happens when the tab comes back into view, or with the Refresh button.
- **Clues and attached pictures:** the Clues tab lists the found clues; **Author mode** (marked as spoilers) lists every clue in the case file and the game's extra clues. A **+ Picture** on a clue stores a picture in Casebook's own data, shrunk to at most 1280 px JPEG: `img/c.<case-name>.<clue-name>.txt` for a case-file clue (used in every game of that case, and still found after the same case text is imported again, since every import gets new ids) or `img/g.<chatId>.<clueId>.txt` for a writer's extra clue (this game only), indexed in `clue-images.json`. Each clue row also carries the case file's Picture line.
- **Draw with the image model:** the sparkle in each clue card's corner draws the clue with Mystery's image model and avoid-list and the clue picture style, in the same prompt shape as the chat (section 12), and keeps the result as its attached picture (replacing one that is there). The place comes from the case file: the spot the game hid the clue at, or the case file's first place for it.
- **Weapons drawn ahead:** Author mode lists every weapon of the case, not only this game's: its missing sign (`w<n>k`) and the weapon found (`w<n>e`), under the same key a game that picks it uses (`c.<case>.weapon-<name>[-missing]`).
- **A drawing line:** every sparkle pressed joins a line and the clues are drawn one after another ("Drawing X · N waiting", Clear the line); pressing a waiting one again takes it out. Failures are listed and the line goes on.
- **Picture style:** a box at the top of the Clues tab, kept in Casebook's `picture-style.json` (look only: paint, palette, light; no place or weather). Mystery reads it (its manifest reads `picture-style.json` too) through `GET /cases/picture-style` for the chat's pictures.
- **Data folder:** Casebook ships `data/clue-images.json` and `data/img/`, because Molfar does not make a plugin's data folder on its first save. An app export includes the data folder, so attached pictures travel with Casebook.
- **Unified pictures:** Casebook also reads Mystery's saved pictures (`cases/img/index.json`, `cases/img/*.txt`, a read grant approved once) and shows the newest picture per clue, the same one the chat shows; a picture that came from a chat is marked "Picture drawn in the chat".
- **How the chat uses it:** Mystery's manifest reads `clue-images.json` and `img/*.txt` from Casebook (allowed once), and the Cases plugin (permission `peer`) hands a picture over only for a clue that has been **found**. Both plugins use the same key function (`attachedKey`). When a clue appears, the chat posts its attached picture (stored again as Mystery's own asset) in place of a drawn one. This works with image generation off too, and **Redraw** uses the attached picture when there is one.

## 14. Guardrails against inventions

The model never knows the solution, and only the engine's clues count (board, Accuse). On top of that:

- **Detail in the case file** is the first guardrail: whatever the file doesn't say, the model makes up. Cases carry `The day` and `Weather and light` (the evening as everyone saw it, with clock times, up to the crime), `Belongings` for every person, `Things here` for every place (what each spot holds, which is what an empty search finds), and a `[WEAPON]` entry per method (where it is kept, who can get it, the sign it's gone, where it ends up). The World Authoring Guide's "Detail keeps the story honest" sets the standard.

- **Reply settings** (case on, not ended): temperature at most 0.65 and max tokens at most 900 (skipped when the model thinks first), only ever lowered from the preset, plus "about 250 words at most" in the note. Set in `cases/config.json` (`temperature`, `maxTokens`, `words`); saving the writer model keeps them.
- **Spots stay closed until searched:** at a place with Searchable spots, the note lists them and tells the story to describe them only when {{user}} searches one (so a weapon is never shown hanging in its place, nor a drawer's contents, before a search).
- **The case writer reads more:** up to 900 characters of each suspect's record and 1400 of the victim's, so Routine and Belongings reach it.
- **The note:** each person knows only what the notes give them (own account, what they saw, common knowledge, rumours passed on) and otherwise does not know; an empty search shows only ordinary things (no stains, marks, traces, notes or objects out of place); the detective counts only found clues as evidence and waves off anything else.
- **The World DM in a case chat** (Mystery's World plugin, `caseLock`): whenever the chat's case is on, the DM runs at the Chronicler level with the **Case keeper** profile (`world/profiles/p-case-keeper.json`), objects off (the board keeps the clues), Cast off, Learn off, secrets off, and no event waiting. A DM the player switched off stays off; other chats are untouched. Case keeper's rules also forbid recording suspicions, theories, alibis, what evidence means, and any person not already in the record.

## 15. The Mystery app

A copy of Vertep (`apps/roleplay` → `apps/mystery`) kept for murder mysteries, so it can be shared on its own. Its own name and manifest; no update source, so Vertep updates never overwrite it.

- **Home:** Pick up the story; **Cases** (every case file, two rows tall: difficulty picker per case with a box saying what that difficulty does, Start); **Create a case** (opens Import a case; a new case shows in Cases at once); **Characters** (every card; continues its latest chat or starts one). Removed from Mystery's Home: the quests block, the inbox (Waiting on you, with the letters offer), From your library, Did you know?, Favourites, What's new, and From the Marketplace (with its switch in Customize). A Home layout saved before this is replaced by the default once.
- **No scenario and first message dialog:** a chat started in a world (Cases → Start included) opens straight away with the card's greeting. Vertep's "Scenario and first message" dialog is switched off in Mystery (`lib/store.ts`: `startChatWith` reloads and opens the chat; `openWorldOpening` does nothing), since cases are written by hand.
- **Plugin approvals:** the copied plugins carry `"origin": "imported"`, so each needs its permissions approved once. Molfar has no screen for it; approve from Molfar's browser console with `POST /v1/plugins/mystery__<plugin>/approve` per plugin.
- **Casebook follows Mystery:** it reads Mystery's files (section 13).
- **Sharing:** Molfar's app export zips the app folder with its data (not `node_modules`, `dist`, `.git`), so cases, the World and Casebook's pictures go along. Pictures are keyed by case and clue name, so they also match a fresh import of the same case text.

## 16. Known limits

- The weapon picked is not tied to the killer: how they got it is part of the mystery, decided by the case writer. A game already running when a case file gains weapons keeps its old method.
- Weapons have no editor in World → Case; change them in the case text and import it again (the Case tab's Save keeps them).

- The story can still invent colour (a detail, a glance) in its own text; it never becomes evidence. The board is the truth.
- Some invented townsfolk are accepted in the story's text; the Case keeper no longer records them.
- Two case files with the same name that each have a clue with the same name share that clue's picture; give each case its own name.
- If the case writer fails, every suspect still gets a stand-in motive, so the Accuse list never singles out the killer (fixed 2026-12-01).
