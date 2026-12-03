# Mystery Engine — World Authoring Guide

## How it works

You describe a place, its people and the objects lying around. Every time a new game starts, the engine secretly decides who died, who did it, why, and what each clue really means. The same world plays out differently every time.

*(Diagram: how a mystery world becomes a case — world entries and the case file go in, the engine picks victim, killer, weapon and clue meanings each game.)*

Nothing you write should decide the crime. If an entry gives away the answer, the engine can't hide it or reroll it.

## Golden rules

You write the world. The engine writes the crime. Every rule below protects that split.

1. **Write facts, never solutions.** Describe people, places and objects. Never say who did it, why, or what a clue proves.
2. **Every main-cast NPC could be guilty.** Each case draws its suspects from the main cast (NPCs with Marks), and the killer is always one of them. Every main-cast NPC needs a reason they *could* have done it. Protect someone only with a rule (see Optional rules).
3. **Everyone in the main cast hides something.** Give every main-cast NPC a weak point (a debt, an affair, a theft). Then innocents lie too, and lying stops being proof of murder.
4. **Clues are neutral.** "A muddy boot print by the back door" is good. "The killer's boot print" is broken: the engine can't reassign it.
5. **Every trait belongs to at least two people.** If only one NPC smokes a pipe, pipe ash names the killer on its own. Spread each trait over two or more NPCs.
6. **Use the same words in Marks and Can point to.** The engine matches them. "Smokes a pipe" in one place and "pipe smoker" in another may not link.
7. **Size matters.** The difficulty sets how many suspects a case has: 3 on Low, 4 on Medium, 5 on High, 6 on Extreme. So the main cast needs at least that many NPCs besides the victim (6 for Extreme, plus one more if the victim is random). Add as many townsfolk as you like on top, and at least 4 locations and 8 clues.
8. **Leave no gaps.** Whatever the file doesn't say, the story makes up. Write what is where, who owns what, and what happened at what time (see Detail keeps the story honest below).

## Detail keeps the story honest

The story is told by a language model, and a model fills every gap it meets. When {{user}} asks where the knife is kept, what is in a drawer or who sat next to whom at dinner, and your file doesn't say, the model makes something up. The made-up thing is then part of the story: {{user}} chases it, and it leads nowhere or contradicts the case. The engine tells the story not to invent evidence, but it can only hold back what you leave unsaid. Every fact you write is one the model doesn't have to guess.

Write down:

- **The day and the weather.** What happened that day, hour by hour, as everyone saw it (The day), and the weather and light (Weather and light). The engine builds every game's hidden timeline around them, so cover stories and clue times fit one and the same evening.
- **Every person's hours and things.** Where they are at each hour (Routine, with clock times) and what they own, carry and keep, and where (Belongings).
- **What is in every place.** The ordinary things at each Searchable spot (Things here). A search where no clue is hidden then finds exactly those, not something new.
- **Every way to kill.** What the weapon is, where it is kept, who can get at it, what is left where it was and where it ends up (a \[WEAPON\] entry for each).
- **Everyone who might be asked.** The shopkeeper, the ferryman, the neighbour at the window: write them as townsfolk, so the story never has to invent a witness.

The test: read your file as a stranger who has to play every person in it. Every question you can't answer from the file (where is that, who has that, what's in there, when did that happen) will be answered by the model, by inventing. Write the answer in.

Keep the detail plain and public. The day, Belongings and Things here are things anyone in town could know, and they go into the World records the story reads. Never put the crime in them: no "a bloody knife", no "the note the killer wrote".

## Tags and the world entry

The engine finds everything by tag. Each entry starts with a tag line on its own: `[WORLD: Name]`, `[NPC: Name]`, `[LOCATION: Name]`, `[CLUE: Name]`, `[WEAPON: Name]` or `[RULES]`. Field names end with a colon. You can leave out a field, but every field you leave out is something the story may invent. Optional extra: \[GOSSIP: Name\] for rumors.

One world entry sets the stage:

```
[WORLD: Name of the place]
Setting: where and when, in one or two lines
Tone: the mood you want (gloomy, cosy, pulp, noir)
Why nobody leaves: storm, quarantine, locked estate, train stuck in snow
Common knowledge: what everyone in town knows and talks about
The day: what happened that day, hour by hour, as everyone saw it (17:00 dancing; 19:00 dinner; 22:00 the storm)
Weather and light: the weather through the day and night, when it got dark, when the rain or snow stopped
```

"Why nobody leaves" matters more than it looks: it keeps every suspect in reach and stops the model from writing the killer out of town.

The day and Weather and light are fixed facts of the world. The engine builds every game's hidden timeline to fit them, and the story reads them, so a clue's time ("made after the snow stopped") and everyone's story agree about one evening. Write the day up to the point where people went their own ways ("about midnight the party broke up"), never what happened after: that is the crime, and the engine writes it.

## NPCs

Each NPC has a **public** half (anyone could tell you this) and a **private** half (only the engine reads it).

```
[NPC: Full name]
--- public ---
Role: job or place in town
Look: two or three visible details
Personality: how they talk and behave
Relationships: Name - how they relate (one line each)
Routine: where they usually are, and when (with clock times)
Schedule: where they were on the day of the murder, hour by hour, until people went their own ways
Sleeps: where they sleep that night, and with whom (who can vouch for them)
Sees: townsfolk only, optional - what they can watch at night, with a clock window
Belongings: what they own, carry and keep, and where (a pipe; a key ring with the boathouse key; pills in the bathroom cabinet)
--- private ---
Marks: short traits clues can match, comma-separated
Weak point: the secret they'd lie to protect
Tells: how they act when nervous or lying
```

What each private field does:

- **Marks** are what make clues stick. Physical traits (left-handed, small feet), access (has the chapel key, can get laudanum) and habits (smokes a pipe, works the docks at night). Aim for 3–5 per NPC.
- **Weak point** is motive material. The engine either turns it into the killer's motive or keeps it as the innocent secret that makes them lie.
- **Tells** let the "Read them" action give useful hints instead of generic ones.

Don't write a motive for murder. The engine builds one from the weak point and the relationships, so any NPC can be the killer.

**Belongings** is public: what the person owns, carries and keeps, and where. It lets the story answer "has she got a key?" or "where does he keep his pipe?" without inventing. A belonging may show a Mark (a tin of snus, a key ring with the boathouse key): Marks are meant to be found out, and clues only count once they're found.

### Motives

You never write who wanted the victim dead. You write what each person stands to lose, and the engine turns that into a motive for whoever is the killer this game. Make it something worth killing for:

- **Tie every weak point to the victim.** A secret is only a motive if the victim threatens it: they know about it, hold the debt, are about to cut the person out, or found the book. "Sells the estate's timber on the side" works because the victim owns the timber. A secret the victim has nothing to do with gives a thin, made-up motive.
- **Give the victim a weak point that touches everyone.** One fact about the victim that several people have reason to fear: a new will to be signed on Monday, a debt book with half the town in it. Write it in the victim's Weak point, and let the suspects' Relationships show how it touches each of them.
- **Make every suspect's motive believable.** In Accuse, {{user}} picks the motive from a list with one per suspect. If one stands out as the only real reason to kill, the list gives the killer away. Weigh them evenly: money, fear of exposure, love, an old wrong.
- **Let motives come out in play.** Pressing someone with the right evidence breaks their story, and an innocent then admits their own secret, which takes them off the list. Gossip about a weak point ("the bank has been asking after Erik") is how {{user}} first hears of it. Write at least one rumour for most weak points.
- **Keep the reason human.** "The victim was going to ruin her" plays better than "she is evil". Everyone in the main cast should be someone you could believe did it, and someone you could believe didn't.

### Main cast and townsfolk

An NPC **with Marks** is main cast: a possible suspect, and so a possible killer. An NPC **without Marks** is townsfolk: they fill the town, talk, gossip and can witness things, but they are never a suspect and never the killer. Write plenty of townsfolk (the shopkeeper, the ferryman, the neighbour who sees everything). A full town gives the story real people to use, so it does not invent its own, and it gives gossip somewhere to come from. Townsfolk need only the public half; leave Marks, Weak point and Tells empty.

A townsfolk entry is just the public half:

```
[NPC: Kari Nilsen]
Role: works the grocery counter in the market hall
Look: 30s, blonde plait, an old shop coat
Personality: brisk, loyal, badly shaken
Relationships: Halvard Nygaard - her employer
Routine: at the counter from 09:00 until closing at 21:30; helps lock up
```

**Write Routine with clock times** for everyone ("at the bar from 16 until closing at 01", "in her window over the square day and night"). The engine builds each game's hidden timeline and everyone's cover story from routines, and clock times are what let {{user}} catch a lie on the Timeline.

### The night: where everyone was

The heart of a case is pinning down where each person was when the victim died. Three lines make that possible.

- **Schedule** (main cast, public): where they were on the day of the murder, hour by hour, up to the point where people went their own ways ("19:00-23:30 dinner, leading the songs; 23:30 goes up to bed"). These hours are fixed in every game. The engine's hidden night, with everyone's truth and lies, starts where the schedule ends, so a lie can only hide in the hours nobody shares.
- **Sleeps** (main cast, public): where they sleep that night and with whom ("the guest cottage, with Johan"). This is who can vouch for them. A roommate backs a true story and was asleep or unsure for a false one. Someone who sleeps alone has nobody to back them up.
- **Sees** (two or three townsfolk): what they can watch at night, with a clock window: "from her guest-room window with her opera glasses, the lake path and the jetty, 23:00-02:00". Name the locations exactly as in \[LOCATION\]. Each game, anyone whose hidden route through the night passes a watched place inside the window is **seen**: the watcher saw *someone* there at a clock time, described the way they look from afar ("a figure in a pale coat, walking fast"), never by name. The engine works this out in code from the hidden night, so every sighting is true. When {{user}} talks to the watcher, they tell what they saw, and it lands on the board like a rumour.

Casebook's **Whereabouts** tab puts it together: one row per person with their fixed day, where they slept and who could vouch, and their story, then every sighting heard, by the clock. Leave some places unwatched (a sauna, a back storeroom): the gaps are where the killer could pass unseen.

## Locations

Locations are where clues get hidden and where NPCs are seen. The engine uses them to build the timeline, so connections and visitors matter.

```
[LOCATION: Name]
Description: what you see when you walk in (2-3 lines)
Who goes there: NPC names, and when
Connected to: other locations next door or one path away
Searchable: drawers, the loft, under the floorboards - places a clue can hide
Things here: what is normally at each Searchable spot (in the kitchen drawer, string, matches and the house keys; in the cellar, ale barrels)
```

- **Searchable** gives the engine hiding spots and gives you specific spots to Search. Three to five per location, more for a place many clues or weapons can be found at: the engine hides each find at a spot of its own, so a busy place with few spots runs out. The story describes a spot only when it is searched.
- **Who goes there** feeds alibis. If nobody ever visits a place, nobody can be placed there at the time of the murder.
- **Things here** is what a search finds when no clue is hidden there. Name the ordinary contents of every Searchable spot, plus anything else in the room worth knowing, and the story never has to invent an object.

## Clues

A clue is a thing you can find. Its *meaning* is decided by the engine each game: it may point at the killer, frame an innocent, or mean nothing.

```
[CLUE: Short name]
Type: object / trace / document / overheard
Found at: Location name (or several - the engine picks one)
Description: what {{user}} sees, written neutrally
Can point to: one or more Marks, in the same words as the NPC entries
When: optional - what the clue itself shows about time
Picture: optional - what its picture should show, in plain looks
```

The engine picks the killer, then uses clues whose **Can point to** matches the killer's Marks. Clues that match innocents become red herrings.

Fair play is checked in code: the killer needs at least two real clues, and must be the **only** suspect whose Marks fit all of them together. A pipe smoker with small feet is caught by pipe ash *and* a small boot print, even when another suspect smokes and a third has small feet. Give the main cast overlapping but different combinations of Marks, and the engine can make almost any of them the killer.

| Bad (gives it away) | Good (neutral) | Can point to |
| --- | --- | --- |
| The killer's muddy boot print | A small muddy boot print by the stable door | small feet |
| Edda's pipe ash on the sill | Fresh pipe ash on the windowsill | smokes a pipe |
| A suicide note forged by a left-handed hand | A note smudged along its left side, as if the hand dragged through wet ink | left-handed |
| The poison the doctor used | An empty laudanum vial in the gutter | can get laudanum |

Tips:

- Mix types. Objects and traces are found by searching; overheard clues come from talking to NPCs.
- Name no one in a description. If a clue only makes sense for one person, drop it or give that Mark to a second NPC.
- A clue with no **Can point to** is fine. It becomes pure scenery or a dead end, which makes the real clues harder to spot.
- **When** is what an investigator could read about time from the clue itself, not the hidden truth: "made after the snow stopped, so after about 01:00", "the ink is still wet", "dusty: dropped months ago". It shows on the clue card and fills in the time when you add the clue to the Timeline. Leave it out and the engine writes one each game to fit that game's hidden timeline; write it yourself when the time is a fixed fact of the world (the snow stopped at 01:00 whoever the killer is). Keep it as vague as the evidence is: "after 01:00", never "at 01:37".

**Only the clues you write exist.** The story is told not to invent evidence: a search where nothing is hidden finds ordinary things, and nothing the story improvises ever lands on the Case board. If the world needs a piece of evidence, write it as a clue.

**Every clue spot gets a button.** The board lists, for each place, the Searchable spots you wrote plus the spot of every clue hidden there, including the extra clues the case writer adds at the start. So a clue can sit at a spot you didn't list, and it can still be searched from the board. Overheard clues have no spot: they come from being in the right place with the right people.

## Weapons

Every way the victim can die gets its own `[WEAPON]` entry: a real object in the world, with a place it is kept, a sign that it's gone, and a place it ends up. Each game the engine picks one weapon, the way it picks the killer, and the two are not tied together: any killer can use any weapon. How they got hold of it (took it, found it, borrowed it, picked it up on the way) is part of the mystery, and the engine decides it each game to fit the hidden timeline.

```
[WEAPON: An oar]
Method: a blow to the head with an oar on the jetty, then into the water
Kept at: The boathouse, the oar rack
Who can get it: whoever has a boathouse key (the one in the kitchen drawer, Erik's, Nils's), or anyone who finds the boathouse open
Missing sign: one oar is gone from the oar rack, its two pegs empty, while the oars beside it hang dry and dusty
Ends up: The jetty, the rowing boats
Description: an oar lying across the bottom of a rowing boat, wet to the handle, a corner of the blade splintered and stained dark
Picture: a long wooden oar lying in the bottom of a green rowing boat, the corner of its blade splintered and stained dark
```

What each line does:

- **Method** is how it was done, in one plain line. The ending tells it, with how the killer got the weapon.
- **Kept at** is a location and a spot in it, written exactly as in that location's Searchable. Searching there finds the Missing sign.
- **Who can get it** is who has easy access. It is a lead, not a rule: the killer may not be on it, and then how they got the weapon is what {{user}} has to work out.
- **Missing sign** is what an investigator sees where the weapon is kept, now that it's gone. Write something you can see: two empty pegs, an open tin, a clean line in the frost.
- **Ends up** is where it lies after the murder, a location and a spot. Searching there finds the weapon itself, as Description says.
- **Description** and **Picture** are the weapon as it is found, written like a clue's.

In a game the two finds ("Missing: An oar" and "An oar") are clues that point at nobody. They tell {{user}} how it was done and turn the question to who could get at it: who has a key, who was near the boathouse, who was seen with it. Both spots get a Search button on the board.

Tips:

- Make each weapon belong to the world and its era, and keep it where such a thing would really be: an oar in the boathouse on an island, a spanner on the mechanic's workshop bench, a boat hook in the porch of the house on the quay.
- Write at least five weapons, kept in different places, so a weapon alone never points at one house. The case check warns when there are fewer than five.
- Don't name the weapon in its place's Things here or in anyone's Belongings. Write what is around it ("a pegboard of tools, each with its outline painted behind it"), or the story may show it hanging there after it's gone. A habit is fine ("leaves his walking stick in the umbrella stand").
- A case with no `[WEAPON]` entries still runs on a Weapon line in \[RULES\], but then the story has to make the weapon up. The case check warns about it.

## Gossip

Gossip is **not** a clue. It's what the town says: sometimes true, sometimes false, often twisted. {{user}} collects it in its own Gossip tab on the Case board and decides what to take seriously.

```
[GOSSIP: Short name]
About: an NPC or a place
Says: the rumor, as townsfolk tell it
Heard from: who spreads it, or where it's heard
Truth: true / false / twisted / random (default: random)
Can point to: optional - a Mark, as in a clue; the engine then decides the truth from the crime
Start: optional - yes if the town already talks about it when the case opens
```

- Leave **Truth** on random in most entries. The engine decides each game, so the same rumor can be a lead one time and a trap the next.
- **Can point to** ties a rumour to the killer. Give it a Mark, exactly as in a clue, and the engine sets its truth from each game's crime: it fits the killer, **true** (a real lead); it fits an innocent set up to look guilty, **twisted** (it sounds right and misleads); it fits nobody, **false**. Truth is then ignored. Put to someone who fits it, a true one shakes the killer into a slip and a twisted one makes the innocent explain it with their own secret; a true one also counts as proof when {{user}} accuses the right person. Write these rumours about a place or an event, never naming a person ("somebody sat on the jetty bench smoking a pipe long after the fiddle stopped"), and leave them unmarked by Start, so they are earned. Three to five per case is a good number, covering most of the main cast's Marks.
- Gossip can be about anything: affairs, debts, old feuds. It doesn't have to touch the murder.
- A rumour comes up when {{user}} is near its source: a person named in **Heard from** who is in the scene, or the place named there. Then the story is asked to pass it on, and it lands on the board (Gossip, and a note on the Casebook corkboard) only once a reply has actually told it; a reply that skips it leaves it for the next time its source is around. One rumour at a time. Townsfolk make the best sources. Rumours that carry a time ("the bar was dark before ten") feed the Timeline. On the board {{user}} can mark a rumour Important, or as a clue to press someone with.
- **Some talk is known from the start.** Mark the rumours the whole town already talks about with **Start: yes**: they are on the board when the case opens, and the story may bring them up. With none marked, the engine picks up to two each game, rumours heard at a place first. Leave a rumour that should be earned (from one person, at one place) unmarked.

## The detective card

Every case has its own detective: a character card written for that case, its era and its place, who has hired {{user}}. The card is sent every turn and never changes during a game, so it holds who the detective is and why they are here, never the crime itself, which the engine builds anew every game.

Put in the card:

- Name, look, voice, personality and how they work a case (methodical, gruff, theatrical), dressed and spoken for the case's era and season.
- Why they are here and why they hired {{user}}, in this case's own terms ("the länsman rowed over before the storm closed the lake; the family will never talk to the police").
- Their place in this world: outsider, old local, police or private, and how they know the family or the town. They may know the setting, its places and its people by reputation.
- A first message set in this case: its weather, its place and how the detective arrived.

Leave out of the card:

- **Any clue, suspect or theory.** The engine changes them every game (it hands the detective starting clues: 2 on Low, 3 on the other difficulties), so the card must work whoever the killer is.
- **The victim's name**, unless the world fixes the victim (see Optional rules).
- **Any line about the killer.** He doesn't know who did it, and he can be wrong.
- **A habit a clue points to.** If the detective smokes a pipe and a clue is pipe ash, the story may blame them for the evidence. Give them habits no clue in the case uses.

Don't list the detective as an `[NPC]` in the world. The engine never picks the card character as killer or victim.

Make the detective a **Narrator card**: he also voices every townsperson and suspect, so the card's own prompt should tell the model to give each of them their own voice. The engine hands him the police's known facts each game (when the victim was last seen, the doctor's estimate of the time of death), so leave those out of the card too.

**Name the card in the case.** Put **Detective:** with the card's exact name in \[RULES\]. Home → Cases → Start then picks that card and says so; the player can still pick another. One card can still serve several cases if it truly fits them all.

## Optional rules

One `[RULES]` entry per world. Every line is optional; anything left out is picked at random.

```
[RULES]
Victim: a name from the NPC list, or random
Never killer: names that can never be guilty
Always suspect: names the engine must include as suspects
Weapon: only for a case without [WEAPON] entries: a short list of methods (knife; poison; the cliff)
Difficulty: low / medium / high / extreme (only where the picker starts; the player picks it for each game)
Accusations: override the difficulty's number of tries (always kept below the number of suspects)
Detective: the exact name of this case's detective card
Doctor: the NPC who examines the body (never the victim, a suspect or the killer)
```

- Use **Never killer** sparingly. A protected name can still be a suspect but never the answer, and the main cast must still give the difficulty its suspects (up to 6 on Extreme).

**Every case needs a doctor.** Name one with `Doctor:` in \[RULES\]: an NPC who examines the body and gives the time of death, and who is never the victim, a suspect or the killer. Make them townsfolk (no Marks) with a reason to be there: the district doctor stranded by the storm, the coroner passing through. Without one, the engine has to pick someone to judge the time of death, and that can be a suspect setting their own alibi window. The case check asks for a Doctor line.

The opening never hands over evidence. How the body was found names only the body, the place, the time and who found it: no weapon, object or trace. Those are found by searching, and the engine drops any later sentence of the opening that names a weapon or a clue.

### Difficulty

The player picks the difficulty when a game starts (Home → Cases, the picker on the case's row), so one case file plays at every level. It sets how much noise the engine adds on top of your world for that game; your case file is never changed. Red herrings are innocent suspects set up to look guilty by the clues that fit their Marks, so on Extreme every main-cast NPC needs a Mark that some clue's Can point to matches.

|  | Low | Medium | High | Extreme |
| --- | --- | --- | --- | --- |
| Suspects (from the main cast) | 3 | 4 | 5 | 6 |
| Extra clues | none | +2 | +4 | +6 |
| Red-herring suspects | 1 | 2 | 3 | all but the killer |
| Detective hints | early, clear | normal | late, vague | rare; he can be confidently wrong |
| Accusations | 1 | 2 | 2 | 2 |
| Fate (when {{user}} is stuck) | none | after 10 replies without a clue: a witness breaks an alibi, an innocent confesses, or someone panics | after 15 replies; a hidden clue can also be moved to another spot | after 20 replies; as High |

**Accusations are always fewer than suspects.** A game never gets as many tries as it has suspects, so a case can't be won by naming each suspect in turn. This holds for an Accusations number in \[RULES\] too, and for a main cast too small to give the difficulty all its suspects. Someone accused wrongly can't be accused again. Naming the killer always closes the case; the motive and the key clue only decide how well it was proved (fully proved, right motive but the clue didn't prove it, right clue but the wrong motive, or a hunch), and the ending says which.

How the extras stay fair:

- **The solution always rests on clues you wrote.** Generated clues add noise, never proof.
- **Extra clues are neutral details.** They follow your world's Setting and Tone and sit in your locations, but point to no Mark: they are there to make the real clues harder to spot.
- **Extras live in that game's hidden case state**, never in your world entries. Every new game starts from your world as written.

## Clue pictures

When image generation is on, every clue found is drawn and posted in the chat: the starting clues when the case begins (2 on Low, 3 otherwise), then each new clue under the reply that found it. The picture shows the object first, up close and just as it was found (your Picture line if the clue has one, else its description), with the spot and place where it was found as a soft backdrop, indoors or out, and the picture style set in Casebook (look only: paint, palette, light). It never uses the hidden parts of the case. A **Redraw** button under each picture draws it again. Every picture drawn in a chat is kept with the case, so the next game shows the same picture, and exporting Mystery and Casebook passes your pictures on to other players. Mystery and Casebook always show the same picture for a clue: the newest one, wherever it was made, so a picture drawn or attached in Casebook, or redrawn in a chat, becomes the clue's picture in both. Remove in Casebook takes it away in both.

Write with the pictures in mind:

- **Write a Picture line for anything unusual.** The image model knows common things and guesses at the rest: a snus pouch comes out as a packet, a net-mending needle as a landing net. "Picture: a tiny white fabric pouch the size of a fingertip, damp, pressed into snow" or "Picture: a thin wooden net-mending needle snapped in two, on dusty floorboards" fixes that. Say the state (broken, half-drunk, caught on a nail) and leave out meaning, people and writing.
- **Marks, not symbols.** Image models know the icon of a thing: "a lipstick print" comes out as a perfect cartoon kiss, "a footprint" as a clean stamp. Describe what is really left behind, partial and worn: "a faint broken smear of red lipstick on one side of the rim, the colour half rubbed off, fingerprints on the glass". Words that help: faint, half, smudged, worn, trodden, crumpled, among other things. Words to avoid: print, kiss, perfect, clear. When a word calls up its icon however you dress it, leave the word out and describe the mark itself: "a thin, broken streak of waxy red on the rim" draws a smear, while anything with "lipstick" in it tends to draw a kiss. Don't fight icons with an Avoid list either: the image model reads those words as part of the picture.
- **Make the clue something you can see.** "Unforced back door" is a fact, not a thing: write what the eye finds ("the back door's padlock hangs shut, its shackle clean, no scratch marks").
- **Describe the clue as an object you can see.** "A tuft of bright red knitting wool caught on a rusty nail" draws well; "evidence that Bjørn was here" can't be drawn, and it gives the game away.
- **Name spots plainly, so it's clear whether they are inside or outside.** "under the fish stall counter", "the kitchen bin" and "the bathroom cabinet" are drawn as rooms; "the schoolyard", "the path through the graveyard" and "the snow behind the hall" are drawn outdoors.
- **Give a clue a spot that fits it.** The engine hides a clue at the Searchable spot whose words the clue uses (a back-door clue at "the back door"), else at any spot of the place, and the picture's backdrop is that spot.
- **Keep the hidden meaning out of the clue text.** The clue text is shown to the player and used for the picture. What it means belongs in Can point to.
- **Keep the picture style to the look only** (for example "a haunting surreal oil painting, blue-grey palette"). A place in the prefix, like "a fjord town", pulls every picture outdoors.

**Your own pictures.** In the Casebook tab (Clues, with Author mode on for clues not found yet) each clue has **+ Picture** to attach an image, and a small sparkle to draw one with the image model. Press as many sparkles as you like: they wait in line and are drawn one after another. Author mode also lists every weapon of the case (its missing sign and the weapon found), so you can draw them all before a game picks one. The Picture style box at the top of the tab sets the look of every clue picture, there and in the chat. A picture there is the one posted when the clue is found. It belongs to the case by name, so it follows the case into every game and into a fresh import of the same text: give each case its own name.

## Where each part goes

Write the whole world as one text and import it from Home → Create a case, or **World → Worlds → Import a case**. The engine splits it in two. The public parts become the World's records, which the story reads; the private parts become the world's **case file**, which only the engine reads. Edit the case file later in World → (the world) → Case, where a check also tells you whether the case is solvable and how many suspects it can give.

| Part | Where it ends up | Who reads it |
| --- | --- | --- |
| `[WORLD]` entry | the town's World record | the story |
| `[NPC]` public half | a person record in the World | the story |
| `[LOCATION]` Description, Who goes there, Connected to | a place record in the World | the story |
| \[WORLD\] The day, Weather and light | the town's World record and the case file | the story and the engine |
| \[NPC\] Belongings; \[LOCATION\] Things here | the person or place record in the World | the story |
| `[NPC]` Marks, Weak point, Tells | the case file | the engine only |
| `[LOCATION]` Searchable | the case file | the engine only |
| `[CLUE]`, `[GOSSIP]`, `[RULES]` | the case file | the engine only |
| \[WEAPON\] | the case file | the engine only (the finds are shown once found) |
| Extra flavour (history, room details) | a Lorebook, keyed by name | the story, when it comes up |

Each game the engine sends the story only what that moment needs, as hidden case notes: how the people here behave and what they claim, what a search turns up, a rumour near its source, the police's known facts. The private parts never appear in the chat as written.

## Pre-flight checklist

- [ ] One `[WORLD]` entry, with a reason nobody can leave
- [ ] Enough main-cast NPCs for the difficulty (3–6 suspects) after the victim and Never killer are taken out
- [ ] Every main-cast NPC has Marks, a Weak point and Tells; townsfolk have none
- [ ] Every Mark is shared by at least two NPCs
- [ ] At least 4 locations, each with Who goes there and Searchable
- [ ] At least 8 clues, none naming a person
- [ ] Every Can point to uses words copied exactly from Marks
- [ ] No entry says who the killer is, or what a clue proves
- [ ] The detective card has no clues, suspects or theories
- [ ] Plenty of townsfolk (NPCs without Marks), so the story never has to invent people
- [ ] Every Routine has clock times
- [ ] Gossip entries, each with a Heard from that is a person or a place
- [ ] The Case tab's check says the case is solvable, with enough suspects for the difficulty you want
- [ ] The day and Weather and light in the world entry, with clock times, ending before the crime
- [ ] Every NPC has Belongings; every location has Things here, covering each Searchable spot
- [ ] At least five \[WEAPON\] entries kept in different places, each with Method, Kept at and Ends up at Searchable spots, a Missing sign you can see, and a Description
- [ ] Read as a stranger playing everyone: no question about who, what, where or when is left for the story to guess
- [ ] A doctor named with Doctor: in \[RULES\], a townsfolk NPC with a reason to be there
- [ ] Three to five rumours with Can point to, about places or events, naming no one, without Start
- [ ] Every main-cast NPC has Schedule (the day, hour by hour) and Sleeps (where, and with whom)
- [ ] Two or three townsfolk have Sees, naming locations and a clock window, with some places left unwatched
- [ ] Every main-cast Weak point names something the victim knows, holds or threatens, and the victim's own Weak point touches several of them

## Example world: Harrowmere

A small but complete world. The victim is random, so any of the five main-cast NPCs can die (never Dr. Hollis, the coroner, who examines the body), and any of the other four can be the killer. Every Mark is shared by two NPCs. It has The day, Belongings and Things here, and five weapons kept in different places.

```
[WORLD: Harrowmere]
Setting: a fishing village on a cold northern coast, autumn 1891
Tone: gloomy, gossipy, everyone knows everyone
Why nobody leaves: the storm washed out the only road
Common knowledge: the herring catch failed this year; money is tight
The day: a Saturday. 06:00 the boats stay in, the sea too rough; 10:00 the doctor's surgery opens; 16:00 dark; 18:00 The Gull fills up; 20:00 the storm breaks and the road washes out; about 23:00 the last drinkers leave The Gull; the rain stops near 02:00
Weather and light: a grey autumn day, a gale from the sea from 20:00 with driving rain until about 02:00; mud everywhere by morning; dark from 16:00, lamps only at the inn and the chapel

[RULES]
Victim: random
Accusations: 3
Doctor: Dr. Edwin Hollis
Difficulty: medium

[NPC: Edda Varg]
--- public ---
Role: runs The Gull, the only inn
Look: grey braid, ink-stained apron, pipe in her teeth
Personality: sharp, warm to paying guests, cold to everyone else
Relationships: Agnes Rook - old rivals; Pip Morrow - her stable boy
Routine: at the inn all day; cleans the chapel on Sunday mornings
Schedule: all day at the inn; 18:00-23:00 serving in the taproom; 23:00 locks up
Sleeps: her room behind the bar at The Gull, alone
Belongings: a clay pipe; the inn's keys and the chapel key on one ring; an apron with deep pockets
--- private ---
Marks: left-handed, smokes a pipe, has the chapel key, owes money
Weak point: waters the ale and owes the brewer more than the inn is worth
Tells: polishes the same glass over and over

[NPC: Tomas Hale]
--- public ---
Role: fisherman, owns two boats
Look: huge hands, tar-black nails, his father's silver watch
Personality: quiet, slow to anger, loyal
Relationships: Pip Morrow - pays him to tar the boats
Routine: on the docks from dusk to dawn
Schedule: the day mending nets, the boats kept in; 18:00-22:00 at The Gull; 22:00 down to the harbour to see to the boats in the storm
Sleeps: his cottage by the harbour, alone
Belongings: his father's silver watch on a chain; a tar brush; oilskins
--- private ---
Marks: handles tar, owns a watch chain, out at night
Weak point: smuggles brandy in the herring barrels
Tells: goes silent and stares at the floor

[NPC: Agnes Rook]
--- public ---
Role: the late vicar's widow, keeps the chapel
Look: black dress, tiny boots, sewing basket
Personality: pious, polite, misses nothing
Relationships: Edda Varg - old rivals; Dr. Lennart Bly - her doctor
Routine: chapel in the mornings, sewing by her window in the evenings
Schedule: 09:00-12:00 the chapel; the afternoon sewing at her window; 19:00 locks the chapel; the evening at home
Sleeps: her house by the chapel, alone
Belongings: a sewing basket; the chapel key; a bottle of laudanum Dr. Bly prescribed for her nerves
--- private ---
Marks: left-handed, small feet, has the chapel key, can get laudanum
Weak point: writes anonymous letters exposing her neighbours
Tells: quotes scripture and changes the subject

[NPC: Dr. Lennart Bly]
--- public ---
Role: the village doctor
Look: good boots, pocket watch on a chain, pipe
Personality: charming, tired, drinks a little too much
Relationships: Agnes Rook - his patient; Edda Varg - he drinks at her inn
Routine: house calls by day, The Gull by night
Schedule: 10:00-16:00 his surgery; 16:00-18:00 house calls; 18:00-23:00 at The Gull
Sleeps: his house, alone
Belongings: a doctor's bag; a pocket watch on a silver chain; a pipe; the key to his medicine cabinet
--- private ---
Marks: can get laudanum, owns a watch chain, smokes a pipe, owes money
Weak point: gambling debts to men from the city
Tells: checks his watch and laughs too loudly

[NPC: Pip Morrow]
--- public ---
Role: stable hand at The Gull, odd jobs on the docks
Look: 19, thin, small feet, always smells of horses and tar
Personality: cheeky, quick, eager to please
Relationships: Edda Varg - his employer; Tomas Hale - tars his boats
Routine: stables in the morning, docks in the afternoon
Schedule: 06:00-12:00 the stables; the afternoon on the docks; 18:00-23:00 fetching and carrying at The Gull
Sleeps: the hay loft over the stables, alone
Belongings: a tar-stained jacket; a pocket full of other people's small things
--- private ---
Marks: small feet, handles tar, out at night
Weak point: steals small things from guests' rooms
Tells: talks fast and offers to help with something

[NPC: Dr. Edwin Hollis]
--- public ---
Role: the county coroner, stranded at The Gull on his way home when the road washed out
Look: 50s, grey whiskers, a travelling coat, a leather bag of instruments
Personality: dry, exact, impatient to be gone
Relationships: Dr. Lennart Bly - knows him from the county hospital; Edda Varg - his landlady for the night
Routine: in his room at The Gull or by its fire, reading, since the road closed
Sees: from his window at The Gull, The Harbour and The Stables, 22:00-02:00
Belongings: a leather bag of instruments; a notebook; a travelling clock

[GOSSIP: The doctor's visitors]
About: Dr. Lennart Bly
Says: strangers from the city came asking for him last month
Heard from: Edda Varg, at The Gull
Truth: random

[GOSSIP: Lights in the chapel]
About: The Chapel
Says: the chapel lamp burns some nights after it's locked
Heard from: fishermen's wives at The Harbour
Truth: random

[LOCATION: The Gull]
Description: low-beamed inn, peat fire, six guest rooms upstairs
Who goes there: Edda (always), Dr. Bly (evenings), Pip (mornings)
Connected to: The Stables, The Harbour
Searchable: the guest rooms, the cellar, behind the bar, the windowsills
Things here: behind the bar, casks, mugs and the till; in the cellar, ale barrels and a lantern; in the guest rooms, beds, washstands and travellers' bags; on the windowsills, candle stubs

[LOCATION: The Harbour]
Description: stone quay, drying racks, boats pulled up from the storm
Who goes there: Tomas (night), Pip (afternoons)
Connected to: The Gull, The Chapel
Searchable: the boats, the net shed, the barrels, the gutter
Things here: boats pulled up on the shingle; in the net shed, nets, oars, tools on hooks along the wall and a tar pot; herring barrels, most of them empty; a gutter running with rain

[LOCATION: The Chapel]
Description: small stone chapel on the cliff path, locked at night
Who goes there: Agnes (mornings), Edda (Sundays)
Connected to: The Harbour, Dr. Bly's House
Searchable: the vestry, the pews, the bell rope loft
Things here: in the vestry, robes, candles and the parish register; plain wooden pews with hymn books; the bell rope going up to the loft

[LOCATION: The Stables]
Description: two horses, hay loft, muddy yard behind the inn
Who goes there: Pip (mornings)
Connected to: The Gull
Searchable: the hay loft, the tack room, the yard
Things here: two horses; hay and a pitchfork in the hay loft; saddles, bridles and a hoof pick in the tack room; a muddy yard

[LOCATION: Dr. Bly's House]
Description: narrow house with a surgery downstairs
Who goes there: Dr. Bly, Agnes (appointments)
Connected to: The Chapel
Searchable: the medicine cabinet, the desk, the waste basket
Things here: in the locked medicine cabinet, rows of brown medicine bottles, salts and powders; on the desk, case notes and unpaid bills; in the waste basket, torn paper and pipe ash

[CLUE: Pipe ash]
Type: trace
Found at: The Gull, The Chapel
Description: fresh pipe ash on a windowsill
Can point to: smokes a pipe

[CLUE: Tar smear]
Type: trace
Found at: The Chapel, Dr. Bly's House
Description: a black tar smear on a door frame, shoulder height
Can point to: handles tar

[CLUE: Smudged note]
Type: document
Found at: The Gull, Dr. Bly's House
Description: an unsigned note, the ink smeared along its left side
Can point to: left-handed

[CLUE: Small boot print]
Type: trace
Found at: The Stables, The Harbour
Description: a small muddy boot print, heel dug in as if running
Can point to: small feet

[CLUE: Empty vial]
Type: object
Found at: The Harbour, The Chapel
Description: an empty brown laudanum vial, cork missing
Can point to: can get laudanum

[CLUE: Chain link]
Type: object
Found at: The Harbour, The Stables
Description: a single broken link of a silver watch chain
Can point to: owns a watch chain

[CLUE: Unlocked chapel]
Type: overheard
Found at: The Chapel
Description: someone saw a lamp in the chapel after it was locked
Can point to: has the chapel key

[CLUE: Torn ledger page]
Type: document
Found at: The Gull, Dr. Bly's House
Description: a page torn from an account book, a sum underlined twice
Can point to: owes money

[CLUE: Lantern on the quay]
Type: overheard
Found at: The Harbour
Description: a fisherman's wife saw a lantern moving on the quay past midnight
Can point to: out at night

[WEAPON: A gutting knife]
Method: stabbed once in the dark, then left in the rain
Kept at: The Harbour, the net shed
Who can get it: anyone on the quay; the net shed is never locked
Missing sign: one hook on the net shed wall is empty, a knife-shaped stain on the plank behind it
Ends up: The Harbour, the gutter
Description: a short gutting knife lying in the running gutter, rain washing over the blade
Picture: a short wooden-handled gutting knife lying in a stone gutter, rainwater running over the blade

[WEAPON: Laudanum]
Method: a heavy dose of laudanum in a mug of hot ale, then a fall on the stairs
Kept at: Dr. Bly's House, the medicine cabinet
Who can get it: Dr. Bly, his patients, and anyone who finds the key on its nail
Missing sign: the medicine cabinet is unlocked and one laudanum bottle is missing from the row, a clean ring in the dust where it stood
Ends up: The Gull, behind the bar
Description: a pewter ale mug, rinsed in a hurry, a bitter brown smell in the bottom
Picture: a dented pewter ale mug on a wet wooden bar, a brown residue in the bottom

[WEAPON: A chapel candlestick]
Method: a blow from an iron candlestick in the dark stable yard
Kept at: The Chapel, the vestry
Who can get it: Agnes and Edda, who hold the chapel key, or anyone who finds the chapel open
Missing sign: one of the two iron candlesticks is gone from the vestry shelf, a ring of old wax where it stood
Ends up: The Stables, the hay loft
Description: an iron candlestick pushed under the hay, its base bent and dark
Picture: a heavy black iron candlestick half hidden in loose hay, its base bent and stained dark

[WEAPON: A cask mallet]
Method: a blow from a wooden cask mallet on the quay
Kept at: The Gull, the cellar
Who can get it: Edda and Pip, and anyone who goes down to the cellar for her
Missing sign: the cask mallet is gone from its nail by the ale barrels, a clean pale patch on the wall where it hung
Ends up: The Harbour, the barrels
Description: a wooden cask mallet dropped into an empty herring barrel, its head split and dark
Picture: a heavy wooden mallet with a split head lying in the bottom of an empty herring barrel

[WEAPON: A halter rope]
Method: strangled with a horse's halter rope, then left at the foot of the chapel bell rope
Kept at: The Stables, the tack room
Who can get it: Pip, and anyone in the yard; the tack room has no lock
Missing sign: one halter hangs in the tack room without its lead rope, the buckle open
Ends up: The Chapel, the bell rope loft
Description: a coiled horse's lead rope, frayed at one end, thrown up into the bell rope loft
Picture: a coiled brown hemp lead rope, frayed at one end, on dusty loft boards beside a bell rope
```
