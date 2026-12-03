# Mystery Engine — World Authoring Guide

## How it works

You describe a place, its people and the objects lying around. Every time a new game starts, the engine secretly decides who died, who did it, why, and what each clue really means. The same world plays out differently every time.

- **You write (once):** world and optional rules; NPCs with a public and a private half; locations and hiding spots; neutral clues; gossip; the detective card (basic info).
- **The engine (each new game):** picks victim and killer, builds the motive from a weak point, lays out the real timeline, gives clues their meaning, hands out NPC secrets, runs a fair-play check and re-rolls if the case can't be solved.
- **In play:** the model sees the public world plus this turn's slice only; the detective gets 2–3 clues; you search, question and read people; you accuse when you're sure.

Nothing you write should decide the crime. If an entry gives away the answer, the engine can't hide it or reroll it.

## Golden rules

You write the world. The engine writes the crime. Every rule below protects that split.

1. **Write facts, never solutions.** Describe people, places and objects. Never say who did it, why, or what a clue proves.
2. **Everyone could be guilty.** Every NPC needs a reason they *could* have done it. If one person is obviously harmless, they're out of the game before it starts. Protect someone only with a rule (see Optional rules).
3. **Everyone hides something.** Give every NPC a weak point (a debt, an affair, a theft). Then innocents lie too, and lying stops being proof of murder.
4. **Clues are neutral.** "A muddy boot print by the back door" is good. "The killer's boot print" is broken: the engine can't reassign it.
5. **Every trait belongs to at least two people.** If only one NPC smokes a pipe, pipe ash names the killer on its own. Spread each trait over two or more NPCs.
6. **Use the same words in Marks and Can point to.** The engine matches them. "Smokes a pipe" in one place and "pipe smoker" in another may not link.
7. **Size matters.** Minimum: 4 possible suspects, 4 locations, 8 clues. Comfortable: 6 suspects, 6 locations, 12 clues. If the victim is picked at random, add one more NPC, since the victim comes out of the cast.

## Tags and the world entry

The engine finds everything by tag. Each entry starts with a tag line on its own: `[WORLD: Name]`, `[NPC: Name]`, `[LOCATION: Name]`, `[CLUE: Name]` or `[RULES]`. Field names end with a colon. Leave out fields you don't need. Optional extra: `[GOSSIP: Name]` for rumors.

One world entry sets the stage:

```
[WORLD: Name of the place]
Setting: where and when, in one or two lines
Tone: the mood you want (gloomy, cosy, pulp, noir)
Why nobody leaves: storm, quarantine, locked estate, train stuck in snow
Common knowledge: what everyone in town knows and talks about
```

"Why nobody leaves" matters more than it looks: it keeps every suspect in reach and stops the model from writing the killer out of town.

## NPCs

Each NPC has a **public** half (anyone could tell you this) and a **private** half (only the engine reads it).

```
[NPC: Full name]
--- public ---
Role: job or place in town
Look: two or three visible details
Personality: how they talk and behave
Relationships: Name - how they relate (one line each)
Routine: where they usually are, and when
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

## Locations

Locations are where clues get hidden and where NPCs are seen. The engine uses them to build the timeline, so connections and visitors matter.

```
[LOCATION: Name]
Description: what you see when you walk in (2-3 lines)
Who goes there: NPC names, and when
Connected to: other locations next door or one path away
Searchable: drawers, the loft, under the floorboards - places a clue can hide
```

- **Searchable** gives the engine hiding spots and gives you specific spots to Search. Three to five per location is plenty.
- **Who goes there** feeds alibis. If nobody ever visits a place, nobody can be placed there at the time of the murder.

## Clues

A clue is a thing you can find. Its *meaning* is decided by the engine each game: it may point at the killer, frame an innocent, or mean nothing.

```
[CLUE: Short name]
Type: object / trace / document / overheard
Found at: Location name (or several - the engine picks one)
Description: what {{user}} sees, written neutrally
Can point to: one or more Marks, in the same words as the NPC entries
```

The engine picks the killer, then uses clues whose **Can point to** matches the killer's Marks. Clues that match innocents become red herrings.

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

## Gossip

Gossip is **not** a clue. It's what the town says: sometimes true, sometimes false, often twisted. {{user}} collects it in its own Gossip tab on the Case board and decides what to take seriously.

```
[GOSSIP: Short name]
About: an NPC or a place
Says: the rumor, as townsfolk tell it
Heard from: who spreads it, or where it's heard
Truth: true / false / twisted / random (default: random)
```

- Leave **Truth** on random in most entries. The engine decides each game, so the same rumor can be a lead one time and a trap the next.
- Gossip can be about anything: affairs, debts, old feuds. It doesn't have to touch the murder.
- The engine also makes gossip during play, from {{user}} asking questions in public.

## The detective card

The detective is a normal character card who has hired {{user}}. The card is sent every turn and never changes, so it holds only who he is.

Put in the card:

- Name, look, voice, personality, how he works a case (methodical, gruff, theatrical).
- Why he hired {{user}}: a line or two, kept general ("needs someone locals will talk to").
- His relationship to the town: outsider, old local, police or private.

Leave out of the card:

- **Any clue, suspect or theory.** The engine hands him 2–3 starting clues each game, so one card works for every world and every case.
- **The victim's name**, unless the world fixes the victim (see Optional rules).
- **Any line about the killer.** He doesn't know who did it, and he can be wrong.

Don't list the detective as an `[NPC]` in the world. The engine never picks the card character as killer or victim.

## Optional rules

One `[RULES]` entry per world. Every line is optional; anything left out is picked at random.

```
[RULES]
Victim: a name from the NPC list, or random
Never killer: names that can never be guilty
Always suspect: names the engine must give a strong red herring
Weapon: a short list to pick from (knife, poison, the cliff)
Difficulty: low / medium / high / extreme (default medium)
Accusations: override the difficulty's number of tries
Generated killer: allowed (default: not allowed)
```

- Use **Never killer** sparingly. Each protected name is one less real suspect, so keep the minimum of 4 possible suspects after it.

### Difficulty

Difficulty sets how much noise the engine adds on top of your world each game.

| | Low | Medium | High | Extreme |
| --- | --- | --- | --- | --- |
| Extra clues | none | +2–3 | +4–6 | +6–10 |
| Extra NPCs | none | none | +1 | +2–3 |
| Red-herring suspects | 1 | 2 | 3 | all but the killer |
| Detective hints | early, clear | normal | late, vague | rare; he can be confidently wrong |
| Accusations | 5 | 3 | 2 | 1 |
| Extra twists | none | none | an unrelated secret muddies the trail | the killer plants false evidence; Fate can destroy red herrings |

How the extras stay fair:

- **The solution always rests on clues you wrote.** Generated clues add noise, never proof.
- **Generated NPCs are never the killer**, unless `Generated killer: allowed` is set. They get the same public and private fields as your NPCs, so they can't be spotted and ignored.
- **Extras are built from your world.** They follow its Setting and Tone and reuse existing Marks, which is what makes them convincing red herrings.
- **Extras are capped by world size:** at most one extra NPC per 3 authored NPCs, and no more extra clues than authored ones.
- **Extras live in that game's hidden case state**, never in your world entries. Every new game starts from your world as written.

## Where each part goes

**To be confirmed in Molfar.** This split is the plan until we know how World Info and the Lorebook are sent to the model.

| Part | Where | Why |
| --- | --- | --- |
| `[WORLD]` entry | World Info | The model needs the setting every turn |
| `[NPC]` public half | World Info | Anyone in town could tell you this |
| `[LOCATION]` Description, Connected to | World Info | Needed to move around the map |
| Extra flavor (history, rumors, room details) | Lorebook, keyed by name | Only sent when the place or topic comes up |
| `[NPC]` private half (Marks, Weak point, Tells) | Engine only | In the chat, the model would hint at secrets |
| `[CLUE]` entries | Engine only | The engine decides where and when they turn up |
| `[GOSSIP]` entries | Engine only | The engine decides each rumor's truth and when it's heard |
| `[RULES]` | Engine only | Settings, not story |

Open question: can a Molfar system read World Info and Lorebook entries directly while keeping the private parts out of the chat? If not, the private parts go in a world file the engine reads instead, in the same tag format.

## Pre-flight checklist

- [ ] One `[WORLD]` entry, with a reason nobody can leave
- [ ] At least 4 possible suspects after the victim and Never killer are taken out
- [ ] Every NPC has Marks, a Weak point and Tells
- [ ] Every Mark is shared by at least two NPCs
- [ ] At least 4 locations, each with Who goes there and Searchable
- [ ] At least 8 clues, none naming a person
- [ ] Every Can point to uses words copied exactly from Marks
- [ ] No entry says who the killer is, or what a clue proves
- [ ] The detective card has no clues, suspects or theories

## Example world: Harrowmere

A small but complete world. The victim is random, so any of the five NPCs can die, and any of the other four can be the killer. Every Mark is shared by two NPCs.

```
[WORLD: Harrowmere]
Setting: a fishing village on a cold northern coast, autumn 1891
Tone: gloomy, gossipy, everyone knows everyone
Why nobody leaves: the storm washed out the only road
Common knowledge: the herring catch failed this year; money is tight

[RULES]
Victim: random
Accusations: 3
Difficulty: medium

[NPC: Edda Varg]
--- public ---
Role: runs The Gull, the only inn
Look: grey braid, ink-stained apron, pipe in her teeth
Personality: sharp, warm to paying guests, cold to everyone else
Relationships: Agnes Rook - old rivals; Pip Morrow - her stable boy
Routine: at the inn all day; cleans the chapel on Sunday mornings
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
--- private ---
Marks: small feet, handles tar, out at night
Weak point: steals small things from guests' rooms
Tells: talks fast and offers to help with something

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

[LOCATION: The Harbour]
Description: stone quay, drying racks, boats pulled up from the storm
Who goes there: Tomas (night), Pip (afternoons)
Connected to: The Gull, The Chapel
Searchable: the boats, the net shed, the barrels, the gutter

[LOCATION: The Chapel]
Description: small stone chapel on the cliff path, locked at night
Who goes there: Agnes (mornings), Edda (Sundays)
Connected to: The Harbour, Dr. Bly's House
Searchable: the vestry, the pews, the bell rope loft

[LOCATION: The Stables]
Description: two horses, hay loft, muddy yard behind the inn
Who goes there: Pip (mornings)
Connected to: The Gull
Searchable: the hay loft, the tack room, the yard

[LOCATION: Dr. Bly's House]
Description: narrow house with a surgery downstairs
Who goes there: Dr. Bly, Agnes (appointments)
Connected to: The Chapel
Searchable: the medicine cabinet, the desk, the waste basket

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
```
