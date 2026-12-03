/**
 * Cases: murder mysteries on top of World (Molfar Vertep, local plugin).
 *
 * World keeps the public world: people, places and groups as records. A case file adds the mystery layer to the
 * records of one saved world (by record id, never a copy): each person's marks, weak point and tells, each place's
 * hiding spots, the clues, the gossip and the rules. When a case starts in a chat, code builds a hidden case from it:
 * the victim, the killer, the meaning of every clue, where each clue lies, who lies about what. One model call (the
 * case writer) adds the prose: motive, method, the night's timeline, each person's cover story. The solution is locked
 * for the whole game; the story model only ever gets the slice of it the scene needs, through `llmRequest`.
 * The player is the investigator and never sees the solution until the case ends.
 *
 * No dice: Search finds what is in the spot named, Press cracks a lie only with evidence that contradicts it, Read them
 * always shows the tell of someone who lies. The only way to lose is wrong accusations.
 *
 * Independent of every other system. It reads (never writes) the Dashboard's newest snapshot for the place and who is
 * present, and the chat's World records for names. It writes the World library only when importing a case text.
 *
 * Files (fs root = the app's data/):
 *   cases/config.json              { v: 1, model }   the case writer's model ("" = the chat's model, else the app's)
 *   cases/files/<fileId>.json      the case file: the mystery layer of one saved world (cleanFile below)
 *   cases/state/<chatId>.json      the running case of a chat (cleanState below); holds the solution
 *
 * Routes (under /v1/apps/roleplay/):
 *   GET    /cases/files                     { files: [row] }
 *   GET    /cases/file?id=                  { file, world: { id, name, records } | null }
 *   PUT    /cases/file  {file}              save (create when no id); { file }
 *   DELETE /cases/file?id=                  { ok }
 *   POST   /cases/import {text, name?}      a case text (the authoring format) → a saved world + a case file; { fileId, worldId, warnings }
 *   POST   /cases/check {fileId}            what a case built from this file would look like: { ok, problems, killers }
 *   GET    /cases/config | PUT {model}
 *   POST   /cases/start {chatId, fileId, difficulty?}   build the case (two-phase: one case-writer call); { ok, view }
 *   GET    /cases/state?chatId=             the player's view (never the solution before the end)
 *   POST   /cases/action {chatId, kind, npc?, spot?, evidence?}   search | question | press | read | leave
 *   PUT    /cases/board {chatId, op, ...}   the player's own marks and notes
 *   POST   /cases/accuse {chatId, suspect, motive, clue}
 *   POST   /cases/toggle {chatId, on}       pause or resume the case notes
 *   POST   /cases/mystery {chatId, on}      Mystery mode: the chat's prompt switches for the other systems (MYSTERY_KEYS)
 *   DELETE /cases/state?chatId=             drop the chat's case
 */

