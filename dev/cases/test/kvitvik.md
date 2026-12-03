# Kvitvik — Murder Mystery World

A snowed-in Norwegian fjord town. The victim is fixed: grocer Halvard Nygaard. The killer is picked at random each game from the six other residents, and the case can be solved whichever one it is.

## World and rules

```
[WORLD: Kvitvik]
Setting: a small fishing town at the end of a Norwegian fjord, present day, January
Tone: quiet, cold, polite on the surface; everyone knows everyone's business
Why nobody leaves: an avalanche closed the only road, and the storm has stopped the ferry
Common knowledge: Halvard Nygaard runs the grocery in the market hall and lends money to half the town; the church roof fund is short; the fish stall had a bad winter

[RULES]
Victim: Halvard Nygaard
Weapon: a blow to the head; sleeping pills in his coffee, then left in the cold; pushed off the quay into the fjord
Difficulty: medium
```

No one is protected: any of the six other residents can be the killer, including the wife.

## NPCs

Seven residents: the victim, his wife and five neighbours. Every Mark is shared by two or three suspects.

```
[NPC: Halvard Nygaard]
--- public ---
Role: runs the grocery in the market hall; lends money on the side
Look: 60, broad, red-faced, always in a grey wool cap
Personality: friendly in the shop, hard as stone when you owe him
Relationships: Sigrid Nygaard - wife of 30 years; Liv - their daughter, lives in Bergen; Bjørn Aasen and Eirik Lunde - owe him money
Routine: opens the shop at 8, closes at 18, does the accounts in the back room until late
--- private ---
Marks: none (fixed victim)
Weak point: keeps a debt book with half the town in it, and is not above using it

[NPC: Sigrid Nygaard]
--- public ---
Role: Halvard's wife; teaches at Kvitvik school
Look: neat grey bob, reading glasses on a chain, always knitting
Personality: calm, precise, a teacher's patience that runs out quietly
Relationships: Halvard Nygaard - husband; Liv - daughter in Bergen; Marit Vik - knitting circle
Routine: school by day, knitting circle at Marit's on Thursdays, home in the evening
--- private ---
Marks: left-handed, has a key to the market hall, knits with red wool, has sleeping pills
Weak point: has been seeing Bjørn Aasen behind Halvard's back
Tells: knits faster and drops stitches

[NPC: Bjørn Aasen]
--- public ---
Role: owns Sjøbua, the town's only bar
Look: 50s, beard, fisherman's sweater, smells of woodsmoke
Personality: jovial host, sulks when the till is empty
Relationships: Halvard Nygaard - borrowed money from him; Tor Solberg - snowmobile friend
Routine: at Sjøbua from 16 until closing at 01; rides his snowmobile on the fjord path at night
--- private ---
Marks: uses snus, drives a snowmobile, owes Halvard money, out after midnight
Weak point: the bar is going under, and he is seeing Sigrid Nygaard
Tells: wipes the counter that is already clean

[NPC: Eirik Lunde]
--- public ---
Role: the parish priest
Look: thin, small and neat, dark coat, collar always straight
Personality: gentle, well-spoken, avoids conflict
Relationships: Halvard Nygaard - lent money to the church; Marit Vik - church organist
Routine: church in the mornings, home visits in the afternoon, writes sermons at the parsonage at night
--- private ---
Marks: left-handed, small feet, owes Halvard money, has a church key
Weak point: borrowed from Halvard to hide a hole in the church roof fund that he caused himself
Tells: quotes scripture and looks at his hands

[NPC: Ingrid Haugen]
--- public ---
Role: runs the fish stall in the market hall
Look: 40s, small and wiry, rubber boots, fish-scale hands
Personality: blunt, funny, quick-tempered
Relationships: Halvard Nygaard - shares the market hall with him, constant quarrels over rent; Tor Solberg - cousin
Routine: at the stall from 7 to 15; walks the quay late when she can't sleep
--- private ---
Marks: uses snus, has a key to the market hall, small feet, out after midnight
Weak point: sells fish bought off the books from a foreign trawler
Tells: swears and changes the subject to the weather

[NPC: Tor Solberg]
--- public ---
Role: mechanic and the town's snowplough driver
Look: 30s, huge, oil-stained overalls, cap backwards
Personality: quiet, loyal, slow to speak
Relationships: Ingrid Haugen - cousin; Bjørn Aasen - snowmobile friend; Halvard Nygaard - looks after the market hall boiler
Routine: ploughing from 5 in the morning; in his workshop by day; out on the snowmobile some nights
--- private ---
Marks: uses snus, has a key to the market hall, drives a snowmobile, out after midnight
Weak point: drove drunk last winter and hit Halvard's car; Halvard knows and has kept quiet, for a price
Tells: goes silent and rubs the back of his neck

[NPC: Marit Vik]
--- public ---
Role: retired district nurse; church organist
Look: 70, tall, red knitted shawl, sharp eyes
Personality: warm, nosy, knows everything about everyone
Relationships: Sigrid Nygaard - knitting circle; Eirik Lunde - plays organ in his church
Routine: church on Sundays and for practice on Wednesday nights; hosts the knitting circle on Thursdays
--- private ---
Marks: left-handed, knits with red wool, has sleeping pills, has a church key
Weak point: still takes medicines from her old nursing bag and gives them to neighbours who ask
Tells: becomes extra cheerful and offers coffee
```

## Locations

Six houses plus the bar, church, school and market hall, all in one town.

```
[LOCATION: Nygaard house]
Description: yellow house by the square; tidy kitchen, Halvard's study full of ledgers, Sigrid's knitting chair by the window
Who goes there: Halvard and Sigrid (home); Marit (visits)
Connected to: The market hall, Kvitvik school
Searchable: Halvard's study desk, the kitchen bin, the bathroom cabinet, the hallway coat rack

[LOCATION: Aasen house]
Description: small red house above the bar, snowmobile parked by the door
Who goes there: Bjørn (home)
Connected to: Sjøbua
Searchable: the shed, the kitchen table, the coat pockets by the door

[LOCATION: The parsonage]
Description: old white wooden house beside the church, books everywhere
Who goes there: Eirik (home); Marit (church business)
Connected to: Kvitvik church
Searchable: Eirik's writing desk, the hall cupboard, the boot rack

[LOCATION: Haugen house]
Description: blue house on the quay, nets drying in the porch
Who goes there: Ingrid (home); Tor (family visits)
Connected to: The market hall, the quay
Searchable: the porch, the freezer, the kitchen drawer

[LOCATION: Solberg house]
Description: workshop with a flat above, plough truck in the yard
Who goes there: Tor (home and work); Bjørn (snowmobile repairs)
Connected to: Kvitvik school, the main road
Searchable: the workshop bench, the snowmobile trailer, the key board by the door

[LOCATION: Vik house]
Description: cosy cottage on the hill, smells of coffee, yarn baskets in every corner
Who goes there: Marit (home); Sigrid (knitting circle, Thursdays)
Connected to: Kvitvik church
Searchable: the yarn baskets, the old nursing bag, the sideboard

[LOCATION: Sjøbua]
Description: the only bar; low ceiling, fishing photos, a wood stove, open until 01
Who goes there: Bjørn (always); Tor, Ingrid and Halvard (evenings)
Connected to: Aasen house, the quay, the market hall
Searchable: behind the bar, the back door step, the coat hooks, the toilet window sill

[LOCATION: Kvitvik church]
Description: white wooden church on a rise above the fjord, graveyard under deep snow
Who goes there: Eirik (mornings); Marit (Sunday service, Wednesday organ practice)
Connected to: The parsonage, Vik house
Searchable: the side door, the sacristy, the organ loft, the path through the graveyard

[LOCATION: Kvitvik school]
Description: small school with one long corridor, schoolyard used as a shortcut to the square
Who goes there: Sigrid (weekdays); Tor (ploughs the yard every morning)
Connected to: Nygaard house, Solberg house
Searchable: Sigrid's classroom desk, the staff room, the schoolyard

[LOCATION: The market hall]
Description: old timber hall on the square; Halvard's grocery at one end, Ingrid's fish stall at the other, a back storeroom and a boiler room
Who goes there: Halvard and Ingrid (daytime); Tor (boiler checks)
Connected to: Nygaard house, Haugen house, Sjøbua
Searchable: Halvard's counter, the back storeroom, the back door, the snow behind the hall
```

## Clues

Ten neutral clues, one for each Mark. None names a person.

```
[CLUE: Smudged note]
Type: document
Found at: The market hall, Nygaard house
Description: a short unsigned note, "We need to talk tonight", the ink smeared along its left side
Can point to: left-handed

[CLUE: Snus pouch]
Type: trace
Found at: The market hall, Kvitvik church
Description: a used snus pouch, still damp, pressed into the snow
Can point to: uses snus

[CLUE: Unforced back door]
Type: trace
Found at: The market hall
Description: the market hall's back door was locked again from outside; no marks of forcing
Can point to: has a key to the market hall

[CLUE: Snowmobile tracks]
Type: trace
Found at: The market hall, Kvitvik school
Description: fresh snowmobile tracks crossing the snow from the fjord path, made after the last snowfall
Can point to: drives a snowmobile

[CLUE: Small boot print]
Type: trace
Found at: The market hall, Kvitvik church
Description: a small boot print, about size 37, frozen into the slush
Can point to: small feet

[CLUE: Red wool]
Type: object
Found at: The market hall, Sjøbua
Description: a tuft of red knitting wool caught on a nail by a door
Can point to: knits with red wool

[CLUE: Empty blister pack]
Type: object
Found at: Nygaard house, Sjøbua
Description: an empty blister pack of prescription sleeping pills, label torn off
Can point to: has sleeping pills

[CLUE: Torn debt book]
Type: document
Found at: Nygaard house, The market hall
Description: Halvard's debt book; one page has been cut out with a knife
Can point to: owes Halvard money

[CLUE: Figure on the square]
Type: overheard
Found at: Sjøbua
Description: a regular saw someone cross the square well after midnight, too far away to see who
Can point to: out after midnight

[CLUE: Unlocked side door]
Type: overheard
Found at: Kvitvik church
Description: the church's side door, always locked at night, was found open the next morning
Can point to: has a church key
```

## Solvability check

Every suspect has a unique set of four Marks, so whoever the engine picks, their four real clues point to them alone. Checked by script: each suspect can be singled out with as few as two of their clues.

| Suspect | Marks (one clue each) | Closest look-alike | Told apart by |
| --- | --- | --- | --- |
| Sigrid Nygaard | left-handed, market hall key, red wool, sleeping pills | Marit Vik | market hall key vs church key |
| Bjørn Aasen | snus, snowmobile, owes Halvard, out after midnight | Tor Solberg | owes Halvard vs market hall key |
| Eirik Lunde | left-handed, small feet, owes Halvard, church key | Marit Vik | small feet, owes Halvard |
| Ingrid Haugen | snus, market hall key, small feet, out after midnight | Tor Solberg | small feet vs snowmobile |
| Tor Solberg | snus, market hall key, snowmobile, out after midnight | Ingrid Haugen | snowmobile vs small feet |
| Marit Vik | left-handed, red wool, sleeping pills, church key | Sigrid Nygaard | church key vs market hall key |

Each Mark is shared by two or three suspects, so no single clue gives the answer away. Because the killer is random, reading this world doesn't spoil the case.
