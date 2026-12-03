import { test, expect } from "bun:test";
import fs from "node:fs";
import * as C from "../../../plugins/cases/plugin.js";

const kv = fs.readFileSync(new URL("./kvitvik.md", import.meta.url), "utf8");
// the Harrowmere example inside the guide
const guide = fs.readFileSync(new URL("./guide.md", import.meta.url), "utf8");
const harrow = guide.slice(guide.indexOf("[WORLD: Harrowmere]"));

function memFs(files: Record<string, string> = {}) {
  return {
    files,
    read: (p: string) => { if (!(p in files)) throw new Error("ENOENT " + p); return files[p]; },
    write: (p: string, c: string) => { files[p] = c; },
    list: (p: string) => { const pre = p.replace(/\/$/, "") + "/"; const out = Object.keys(files).filter((k) => k.startsWith(pre)).map((k) => k.slice(pre.length).split("/")[0]); if (!out.length) throw new Error("ENOENT"); return [...new Set(out)].sort(); },
    remove: (p: string) => { delete files[p]; },
    stat: () => null,
  };
}

test("import Kvitvik", () => {
  const { world, file, warnings } = C.importCase(kv, { worldId: "w-test1", fileId: "cf-test1" });
  expect(warnings).toEqual([]);
  expect(world.entities.filter((e: any) => e.kind === "person").length).toBe(7);
  expect(world.entities.filter((e: any) => e.kind === "place").length).toBe(11);
  expect(file.clues.length).toBe(10);
  expect(file.clues.every((c: any) => c.foundAt.length > 0)).toBe(true);
  const victim = world.entities.find((e: any) => e.id === file.rules.victim);
  expect(victim.name).toBe("Halvard Nygaard");
  const chk = C.checkFile(file, world.entities);
  expect(chk.killers.length).toBe(6);
});

test("import Harrowmere (random victim)", () => {
  const { world, file, warnings } = C.importCase(harrow, { worldId: "w-test2", fileId: "cf-test2" });
  expect(warnings).toEqual([]);
  expect(file.rules.victim).toBe("random");
  expect(file.gossip.length).toBe(2);
  const chk = C.checkFile(file, world.entities);
  expect(chk.killers.length).toBeGreaterThan(0);
});

test("every built case is fair and keeps its clues placed", () => {
  for (const src of [kv, harrow]) {
    const { world, file } = C.importCase(src, { worldId: "w-x", fileId: "cf-x" });
    for (let seed = 1; seed <= 300; seed++) {
      for (const d of C.DIFFICULTIES) {
        const sk = C.buildSkeleton(file, world.entities, { seed, difficulty: d });
        if (!sk) continue;
        const real = file.clues.filter((c: any) => sk.clues[c.id] && sk.clues[c.id].meaning === "real");
        expect(real.length).toBeGreaterThanOrEqual(2);
        expect(C.fitting(file, sk.suspects, real)).toEqual([sk.killer]);
        for (const c of Object.values(sk.clues) as any[]) expect(c.place).toBeTruthy();
        expect(sk.killer).not.toBe(sk.victim);
        expect(sk.starting.some((id: string) => sk.clues[id].meaning === "real")).toBe(true);
      }
    }
  }
});

test("same seed, same case", () => {
  const { world, file } = C.importCase(kv, { worldId: "w-x", fileId: "cf-x" });
  const a = C.buildSkeleton(file, world.entities, { seed: 42, difficulty: "medium" });
  const b = C.buildSkeleton(file, world.entities, { seed: 42, difficulty: "medium" });
  expect(JSON.stringify(a)).toBe(JSON.stringify(b));
});

function setup(difficulty = "medium", seed = 7) {
  const { world, file } = C.importCase(kv, { worldId: "w-aaaa1", fileId: "cf-aaaa1" });
  const files: Record<string, string> = {};
  const fsx = memFs(files);
  files["world/library/w-aaaa1.json"] = JSON.stringify(world);
  files["cases/files/cf-aaaa1.json"] = JSON.stringify(file);
  files["world/state/c1.json"] = JSON.stringify({ entities: world.entities });
  files["chats/c1.meta.json"] = JSON.stringify({ title: "Kvitvik", characterId: "det", userName: "Ola" });
  files["characters/det/card.json"] = JSON.stringify({ name: "Inspector Brekke" });
  files["chats/c1.jsonl"] = [
    JSON.stringify({ id: "m1", role: "char", name: "Inspector Brekke", text: "Welcome to Kvitvik.", greeting: true, swipe: 0 }),
    JSON.stringify({ id: "m2", role: "user", name: "Ola", text: "Let's look around the market hall.", swipe: 0 }),
  ].join("\n") + "\n";
  return { world, file, files, fsx };
}

test("start route: two-phase, solution hidden from the view", () => {
  const { fsx, files } = setup();
  let asked: any = null;
  const host1: any = { fs: fsx, llm: { request: (k: string, r: any) => { asked = { k, r }; }, results: {} } };
  const r1: any = C.handleRoute({ path: "/cases/start", method: "POST", body: { chatId: "c1", fileId: "cf-aaaa1" } }, host1);
  expect(r1.__llmPending).toBe(true);
  expect(asked.k).toBe("case_writer");
  expect(asked.r.messages[0].content).toContain("[KILLER]");
  const writer = { motive: "Money.", method: "Pills.", time: "23:00-00:30", found: "Found in the snow.", timeline: [], people: {}, explain: {}, extra: [] };
  const host2: any = { fs: fsx, llm: { request: () => {}, results: { case_writer: { text: JSON.stringify(writer), model: "m" } } } };
  const r2: any = C.handleRoute({ path: "/cases/start", method: "POST", body: { chatId: "c1", fileId: "cf-aaaa1" }, stash: r1.stash }, host2);
  expect(r2.status).toBe(200);
  expect(r2.json.ok).toBe(true);
  const view = JSON.stringify(r2.json.view);
  expect(view).not.toContain("Money.");
  expect(view).not.toContain('"role"');
  const st = JSON.parse(files["cases/state/c1.json"]);
  expect(st.solution.motive).toBe("Money.");
  expect(r2.json.view.clues.length).toBeGreaterThanOrEqual(2);
});

function started(difficulty = "medium") {
  const env = setup(difficulty);
  const host: any = { fs: env.fsx, llm: { request: () => {}, results: { case_writer: { text: "not json" } } } };
  const r: any = C.handleRoute({ path: "/cases/start", method: "POST", body: { chatId: "c1", fileId: "cf-aaaa1", difficulty } }, host);
  expect(r.json.ok).toBe(true);
  expect(r.json.writer.ok).toBe(false);
  return { ...env, host };
}

test("the note: opening, hidden clues at the scene's place, never the killer's name as killer", () => {
  const env = started();
  const st = JSON.parse(env.files["cases/state/c1.json"]);
  const killerName = env.world.entities.find((e: any) => e.id === st.solution.killer).name;
  env.files["dashboard/state/c1.json"] = JSON.stringify({ snapshots: { "m2#0": { turn: 1, clock: { place: "the market hall" }, present: [killerName, "Inspector Brekke"] } } });
  const out: any = C.llmRequest({ key: "reply", request: { sessionId: "c1", messages: [{ role: "user", content: "hi" }] }, turn: { op: "send" } }, env.host);
  const note = out.messages[out.messages.length - 1].content;
  expect(note).toContain("Case notes");
  expect(note).toContain("is dead");
  expect(note.toLowerCase()).not.toContain("killer");
  expect(note).toContain(killerName + ":");
  expect(note).not.toContain("finds:");
  // the reply lands; a swipe of it gets the same note
  env.files["chats/c1.jsonl"] += JSON.stringify({ id: "m3", role: "char", name: "Inspector Brekke", text: "...", swipe: 0 }) + "\n";
  const again: any = C.llmRequest({ key: "reply", request: { sessionId: "c1", messages: [{ role: "user", content: "hi" }] }, turn: { op: "swipe" } }, env.host);
  expect(again.messages[again.messages.length - 1].content).toBe(note);
});

// the board's buttons draft a line for the player's message; the action happens when that message is sent
function sendLine(env: any, text: string) {
  env.files["chats/c1.jsonl"] += JSON.stringify({ id: "u" + Math.random().toString(36).slice(2, 7), role: "user", name: "You", text, swipe: 0, at: Date.now() + 1000 }) + "\n";
  C.llmRequest({ key: "reply", request: { sessionId: "c1", messages: [{ role: "user", content: text }] }, turn: { op: "send" } }, env.host);
  return JSON.parse(env.files["cases/state/c1.json"]);
}

test("a search button drafts a line; the clue is found only when that line is sent", () => {
  const env = started();
  const st = JSON.parse(env.files["cases/state/c1.json"]);
  const [cid, c] = Object.entries(st.clues).find(([, c]: any) => !c.found && c.spot) as any;
  const r: any = C.handleRoute({ path: "/cases/action", method: "POST", body: { chatId: "c1", kind: "search", place: c.place, spot: c.spot } }, env.host);
  expect(r.json.text).toContain(c.spot);
  expect(JSON.parse(env.files["cases/state/c1.json"]).clues[cid].found).toBe(false);
  const after = sendLine(env, "Hm. " + r.json.text + " Anything?");
  expect(after.clues[cid].found).toBe(true);
  expect(after.drafts).toEqual([]);
});

test("a drafted line taken out of the message does nothing", () => {
  const env = started();
  const st = JSON.parse(env.files["cases/state/c1.json"]);
  const [cid, c] = Object.entries(st.clues).find(([, c]: any) => !c.found && c.spot) as any;
  C.handleRoute({ path: "/cases/action", method: "POST", body: { chatId: "c1", kind: "search", place: c.place, spot: c.spot } }, env.host);
  const after = sendLine(env, "Let's go and talk to someone instead.");
  expect(after.clues[cid].found).toBe(false);
  expect(after.drafts).toEqual([]);
});

test("person buttons need the person present; press cracks only with contradicting evidence; accusation solves", () => {
  const env = started("medium");
  const st = JSON.parse(env.files["cases/state/c1.json"]);
  const killer = st.solution.killer;
  const realId = Object.entries(st.clues).find(([, c]: any) => c.meaning === "real" && c.found)![0];
  const innocent = Object.keys(st.npcs).find((id) => st.npcs[id].role === "innocent" || st.npcs[id].role === "herring")!;
  const nm = (id: string) => env.world.entities.find((e: any) => e.id === id).name;
  // nobody known in the scene yet: refused
  const no: any = C.handleRoute({ path: "/cases/action", method: "POST", body: { chatId: "c1", kind: "read", npc: innocent } }, env.host);
  expect(no.status).toBe(400);
  env.files["dashboard/state/c1.json"] = JSON.stringify({ snapshots: { "m2#0": { turn: 1, clock: { place: "the market hall" }, present: [nm(innocent), nm(killer)] } } });
  const p1: any = C.handleRoute({ path: "/cases/action", method: "POST", body: { chatId: "c1", kind: "press", npc: innocent, evidence: realId } }, env.host);
  let after = sendLine(env, p1.json.text);
  expect(after.npcs[innocent].cracked || 0).toBe(0);
  const p2: any = C.handleRoute({ path: "/cases/action", method: "POST", body: { chatId: "c1", kind: "press", npc: killer, evidence: realId } }, env.host);
  after = sendLine(env, p2.json.text);
  expect(after.npcs[killer].cracked).toBeGreaterThan(0);
  const a1: any = C.handleRoute({ path: "/cases/accuse", method: "POST", body: { chatId: "c1", suspect: innocent, motive: "m:" + innocent, clue: realId } }, env.host);
  expect(a1.json.result).toBe("wrong");
  expect(a1.json.view.accusations).toBe(1);
  expect(a1.json.view.accused).toEqual([innocent]);
  // the same innocent cannot be accused twice
  const again: any = C.handleRoute({ path: "/cases/accuse", method: "POST", body: { chatId: "c1", suspect: innocent, motive: "m:" + innocent, clue: realId } }, env.host);
  expect(again.status).toBe(400);
  expect(again.json.error).toContain("already accused");
  const a2: any = C.handleRoute({ path: "/cases/accuse", method: "POST", body: { chatId: "c1", suspect: killer, motive: "m:" + killer, clue: realId } }, env.host);
  expect(a2.json.result).toBe("solved");
  expect(a2.json.grade).toBe("full");
  expect(a2.json.view.ended.grade).toBe("full");
  expect(a2.json.view.ended.solution.killer).toBeTruthy();
});

test("running out of accusations ends the case", () => {
  const env = started("low");
  const st = JSON.parse(env.files["cases/state/c1.json"]);
  const innocent = Object.keys(st.npcs).find((id) => st.npcs[id].role !== "killer" && st.npcs[id].role !== "victim")!;
  const a: any = C.handleRoute({ path: "/cases/accuse", method: "POST", body: { chatId: "c1", suspect: innocent, motive: "x", clue: "" } }, env.host);
  expect(a.json.result).toBe("failed");
  expect(a.json.view.ended.result).toBe("failed");
});

test("a spot is named only by all its words", () => {
  expect(C.spotNamed("I check the snow behind the hall", "the snow behind the hall")).toBe(true);
  expect(C.spotNamed("Let's look around the market hall", "the snow behind the hall")).toBe(false);
  expect(C.spotNamed("I open the freezer", "the freezer")).toBe(true);
});

test("mystery mode switches only its own keys and gives them back", () => {
  const s: any = {};
  const meta = { promptBoard: { v: 1, off: ["plugin:relations", "book:x"] } };
  const on = C.applyMystery(meta, s, true);
  expect(on.promptBoard.off).toEqual(expect.arrayContaining([...C.MYSTERY_KEYS, "book:x"]));
  expect(s.mystery.added).not.toContain("plugin:relations");
  const off = C.applyMystery(on, s, false);
  expect(off.promptBoard.off.sort()).toEqual(["book:x", "plugin:relations"]);
  const s2: any = {};
  const clean = C.applyMystery(C.applyMystery({}, s2, true), s2, false);
  expect(clean.promptBoard).toBeUndefined();
});

test("starting a case turns mystery mode on in the chat meta", () => {
  const env = started();
  const meta = JSON.parse(env.files["chats/c1.meta.json"]);
  expect(meta.promptBoard.off).toEqual(expect.arrayContaining(C.MYSTERY_KEYS));
  C.handleRoute({ path: "/cases/state", method: "DELETE", query: { chatId: "c1" } }, env.host);
  expect(JSON.parse(env.files["chats/c1.meta.json"]).promptBoard).toBeUndefined();
});

test("the timeline starts with the locked time the body was found; entries are the player's own", () => {
  expect(C.clockOf("Tor found him at 7.15, by the door")).toBe("07:15");
  const env = started();
  const st = JSON.parse(env.files["cases/state/c1.json"]);
  st.solution.found = "The body was found at 07:15 behind the hall.";
  delete st.solution.foundTime;
  env.files["cases/state/c1.json"] = JSON.stringify(st);
  const board = (b: any) => C.handleRoute({ path: "/cases/board", method: "PUT", body: { chatId: "c1", ...b } }, env.host) as any;
  const v0: any = C.handleRoute({ path: "/cases/state", method: "GET", query: { chatId: "c1" } }, env.host);
  const view0 = v0.json.view;
  expect(view0.timeline[0]).toMatchObject({ id: "found", time: "07:15", locked: true, sure: "known" });
  expect(board({ op: "tl-edit", id: "found", text: "x" }).status).toBe(400);
  expect(board({ op: "tl-del", id: "found" }).status).toBe(400);
  const r = board({ op: "tl-add", time: "22:40", text: "Seen leaving the bar", sure: "claimed" });
  const e = r.json.view.timeline.find((x: any) => x.id !== "found");
  expect(e).toMatchObject({ time: "22:40", text: "Seen leaving the bar", sure: "claimed" });
  const r2 = board({ op: "tl-edit", id: e.id, time: "23:10", sure: "doubtful" });
  expect(r2.json.view.timeline.find((x: any) => x.id === e.id)).toMatchObject({ time: "23:10", sure: "doubtful" });
  const r3 = board({ op: "tl-del", id: e.id });
  expect(r3.json.view.timeline.length).toBe(1);
});

test("on a send the player's line is read from the request (the chat file does not have it yet)", () => {
  const env = started();
  const st = JSON.parse(env.files["cases/state/c1.json"]);
  const [cid, c] = Object.entries(st.clues).find(([, c]: any) => !c.found && c.spot) as any;
  const r: any = C.handleRoute({ path: "/cases/action", method: "POST", body: { chatId: "c1", kind: "search", place: c.place, spot: c.spot } }, env.host);
  C.llmRequest({ key: "reply", request: { sessionId: "c1", messages: [{ role: "user", content: r.json.text }] }, turn: { op: "send" } }, env.host);
  expect(JSON.parse(env.files["cases/state/c1.json"]).clues[cid].found).toBe(true);
});

test("a Fate card never names the killer", () => {
  const env = started("high");
  const base = JSON.parse(env.files["cases/state/c1.json"]);
  const killer = base.solution.killer;
  const kname = env.world.entities.find((e: any) => e.id === killer).name;
  const file = JSON.parse(env.files["cases/files/cf-aaaa1.json"]);
  for (let i = 0; i < 60; i++) {
    const s = JSON.parse(JSON.stringify(base));
    s.seed = base.seed + i * 7;
    const card = C.drawFate(s, C.cleanFile(file), env.world.entities, i % 2 === 0);
    if (!card) continue;
    expect(s.pending[s.pending.length - 1].line).not.toContain(kname);
  }
});

test("Read them is kept on the suspect card: the tell or nothing, with what was asked", () => {
  const env = started("low");
  const st = JSON.parse(env.files["cases/state/c1.json"]);
  const killer = st.solution.killer;
  const nm = (id: string) => env.world.entities.find((e: any) => e.id === id).name;
  env.files["dashboard/state/c1.json"] = JSON.stringify({ snapshots: { "m2#0": { turn: 1, clock: { place: "the market hall" }, present: [nm(killer)] } } });
  const r: any = C.handleRoute({ path: "/cases/action", method: "POST", body: { chatId: "c1", kind: "read", npc: killer } }, env.host);
  sendLine(env, r.json.text + " Where were you at midnight?");
  const v: any = C.handleRoute({ path: "/cases/state", method: "GET", query: { chatId: "c1" } }, env.host);
  const p = v.json.view.people.find((x: any) => x.id === killer);
  expect(p.reads.length).toBe(1);
  expect(p.reads[0].context).toContain("Where were you at midnight?");
  expect(p.reads[0].suspicious).toBe(!!JSON.parse(env.files["cases/state/c1.json"]).npcs[killer].tells);
});

test("a private talk ends with a recap on the suspect card, made only from what was said", () => {
  const env = started("low");
  const st = JSON.parse(env.files["cases/state/c1.json"]);
  const id = Object.keys(st.npcs).find((k) => st.npcs[k].role !== "victim" && k !== st.solution.killer)!;
  const nm = (x: string) => env.world.entities.find((e: any) => e.id === x).name;
  env.files["dashboard/state/c1.json"] = JSON.stringify({ snapshots: { "m2#0": { turn: 1, clock: { place: "the market hall", day: 2, time: "15:04" }, present: [nm(id)] } } });
  const q: any = C.handleRoute({ path: "/cases/action", method: "POST", body: { chatId: "c1", kind: "question", npc: id } }, env.host);
  sendLine(env, q.json.text + " Where were you last night?");
  env.files["chats/c1.jsonl"] += JSON.stringify({ id: "r1", role: "char", name: "Inspector Brekke", text: '"I was home by 22:00," she says.', swipe: 0, at: Date.now() + 2000 }) + "\n";
  const l: any = C.handleRoute({ path: "/cases/action", method: "POST", body: { chatId: "c1", kind: "leave" } }, env.host);
  const after = sendLine(env, l.json.text);
  expect(after.recapsDue.length).toBe(1);
  let asked: any = null;
  const h1: any = { fs: env.fsx, llm: { request: (k: string, r: any) => { asked = { k, r }; }, results: {} } };
  const p1: any = C.handleRoute({ path: "/cases/recap", method: "POST", body: { chatId: "c1" } }, h1);
  expect(p1.__llmPending).toBe(true);
  expect(asked.k).toBe("case_recap");
  const said = asked.r.messages[0].content;
  expect(said).toContain("home by 22:00");
  expect(said).not.toContain(st.solution.motive || "@@none@@");
  const h2: any = { fs: env.fsx, llm: { request: () => {}, results: { case_recap: { text: "Says she was home by 22:00." } } } };
  const p2: any = C.handleRoute({ path: "/cases/recap", method: "POST", body: { chatId: "c1" }, stash: p1.stash }, h2);
  const card = p2.json.view.people.find((x: any) => x.id === id);
  expect(card.talks[0].text).toBe("Says she was home by 22:00.");
  expect(card.talks[0].day).toBe(2);
  expect(p2.json.view.recapsDue).toBe(0);
});

test("with the case writer failing, Accuse still offers a motive for every suspect, so none is singled out", () => {
  for (const seed of [1, 2, 3, 4]) {
    const env = setup();
    const host: any = { fs: env.fsx, llm: { request: () => {}, results: { case_writer: { text: "not json" } } } };
    const r: any = C.handleRoute({ path: "/cases/start", method: "POST", body: { chatId: "c1", fileId: "cf-aaaa1" }, stash: { seed } }, host);
    expect(r.json.view.motives.length).toBe(r.json.view.people.length);
    expect(r.json.view.motives.every((m: any) => m.text.trim().length > 0)).toBe(true);
  }
});

test("a picture attached in Casebook is handed over only once its clue is found", () => {
  const env = started();
  const st = JSON.parse(env.files["cases/state/c1.json"]);
  const [cid] = Object.entries(st.clues).find(([, c]: any) => !c.found) as any;
  const key = C.attachedKey(st, JSON.parse(env.files["cases/files/cf-aaaa1.json"]), cid);
  const png = "data:image/png;base64,iVBORw0KGgo=";
  const peer = { read: (app: string, rel: string) => {
    if (app === "casebook" && rel === "img/" + key + ".txt") return png;
    if (app === "casebook" && rel === "clue-images.json") return JSON.stringify({ v: 1, items: { [key]: { at: 5 } } });
    throw new Error("peer read: not found"); } };
  const host: any = { ...env.host, peer };
  const before: any = C.handleRoute({ path: "/cases/clue-image", method: "GET", query: { chatId: "c1", clue: cid } }, host);
  expect(before.json.none).toBe(true);
  st.clues[cid].found = true;
  env.files["cases/state/c1.json"] = JSON.stringify(st);
  const after: any = C.handleRoute({ path: "/cases/clue-image", method: "GET", query: { chatId: "c1", clue: cid } }, host);
  expect(after.json.dataUrl).toBe(png);
  const noGrant: any = C.handleRoute({ path: "/cases/clue-image", method: "GET", query: { chatId: "c1", clue: cid } }, env.host);
  expect(noGrant.json.none).toBe(true);
});

test("a clue picture follows the case into a fresh import of the same text", () => {
  const a = C.importCase(kv, { worldId: "w-one", fileId: "cf-one" });
  const b = C.importCase(kv, { worldId: "w-two", fileId: "cf-two" });
  for (const c of a.file.clues) {
    const other = b.file.clues.find((x: any) => x.name === c.name);
    const ka = C.attachedKey({ fileId: "cf-one", chatId: "c1", clues: {} }, a.file, c.id);
    const kb = C.attachedKey({ fileId: "cf-two", chatId: "c2", clues: {} }, b.file, other.id);
    expect(ka).toBe(kb);
    expect(ka).toMatch(/^c\.[a-z0-9-]+\.[a-z0-9-]+$/);
  }
  // every case-file clue has its own key
  const keys = a.file.clues.map((c: any) => C.attachedKey({ fileId: "cf-one", chatId: "c1", clues: {} }, a.file, c.id));
  expect(new Set(keys).size).toBe(keys.length);
});

test("accusations are always fewer than suspects, on every level and with a case file's own number", () => {
  for (const lv of ["low", "medium", "high", "extreme"]) {
    const env = started(lv);
    const st = JSON.parse(env.files["cases/state/c1.json"]);
    const suspects = Object.values(st.npcs).filter((n: any) => n.role !== "victim").length;
    expect(st.progress.accusations).toBeGreaterThanOrEqual(1);
    expect(st.progress.accusations).toBeLessThan(suspects);
  }
  expect(C.triesFor(5, 3)).toBe(2);
  expect(C.triesFor(9, 4)).toBe(3);
  expect(C.triesFor(1, 6)).toBe(1);
  expect(C.triesFor(3, 1)).toBe(1);
});

test("naming the killer always ends the case, graded by the motive and the clue", () => {
  for (const [motive, useClue, grade] of [["right", false, "motive"], ["wrong", false, "name"]] as const) {
    const env = started("medium");
    const st = JSON.parse(env.files["cases/state/c1.json"]);
    const killer = st.solution.killer;
    const other = Object.keys(st.npcs).find((id) => id !== killer && st.npcs[id].role !== "victim")!;
    const a: any = C.handleRoute({ path: "/cases/accuse", method: "POST", body: { chatId: "c1", suspect: killer, motive: motive === "right" ? "m:" + killer : "m:" + other, clue: useClue ? "" : "" } }, env.host);
    expect(a.json.result).toBe("solved");
    expect(a.json.grade).toBe(grade);
    expect(a.json.view.ended.result).toBe("solved");
    const after = JSON.parse(env.files["cases/state/c1.json"]);
    expect(after.pending.some((p: any) => p.kind === "end")).toBe(true);
  }
});

test("guardrails: cooler, shorter replies; people know only their own; empty searches stay empty; the detective waves off non-clues", () => {
  const env = started("medium");
  const out: any = C.llmRequest({ key: "reply", request: { sessionId: "c1", messages: [{ role: "user", content: "hi" }], presetParams: { temperature: 1.1, max_tokens: 4000 } }, turn: { op: "send" } }, env.host);
  expect(out.presetParams.temperature).toBe(0.65);
  expect(out.presetParams.max_tokens).toBe(900);
  const note = out.messages[out.messages.length - 1].content;
  expect(note).toContain("Each person knows only what these notes give them");
  expect(note).toContain("counts as evidence only the clues");
  expect(note).toContain("about 250 words at most");
  // a cooler preset is kept; a thinking model gets no length cap
  const cool: any = C.llmRequest({ key: "reply", request: { sessionId: "c1", messages: [{ role: "user", content: "hi" }], presetParams: { temperature: 0.4 }, reasoning: "high" }, turn: { op: "send" } }, env.host);
  expect(cool.presetParams.temperature).toBe(0.4);
  expect(cool.presetParams.max_tokens).toBeUndefined();
  // config: the reply settings survive a save that sends only the model
  C.handleRoute({ path: "/cases/config", method: "PUT", body: { temperature: 0.5, words: 300 } }, env.host);
  const cfg: any = C.handleRoute({ path: "/cases/config", method: "PUT", body: { model: "" } }, env.host);
  expect(cfg.json.config.temperature).toBe(0.5);
  expect(cfg.json.config.words).toBe(300);
});

test("clue pictures: a Picture line is kept and shown; clues are hidden at spots that fit them; the clue style", () => {
  const text = kv.replace(/(\[CLUE: Smudged note\][^\[]*?)(\n\n|\n\[)/, (m, a, b) => a + "\nPicture: a small square of paper, the ink of one line smeared to the left" + b);
  const { file } = C.importCase(text, { worldId: "w-p", fileId: "cf-p" });
  const note = file.clues.find((c: any) => c.name === "Smudged note");
  expect(note.picture).toContain("square of paper");
  expect(C.cleanFile(JSON.parse(JSON.stringify(file))).clues.find((c: any) => c.name === "Smudged note").picture).toContain("square of paper");
  // a door clue goes to the door spot
  expect(C.spotFor({ name: "Unforced back door", text: "the back door was locked again from outside" }, ["Halvard's counter", "the back door", "the boiler room"], () => 0.99)).toBe("the back door");
  expect(["a", "b"]).toContain(C.spotFor({ name: "Snus", text: "pouch" }, ["a", "b"], () => 0.1));
  // the style: Casebook's own, else the default
  const peer = { read: (app: string, rel: string) => { if (app === "casebook" && rel === "picture-style.json") return JSON.stringify({ style: "ink wash" }); throw new Error("nf"); } };
  const r: any = C.handleRoute({ path: "/cases/picture-style", method: "GET" }, { fs: { read: () => { throw new Error("nf"); } }, peer });
  expect(r.json.style).toBe("ink wash");
  const d: any = C.handleRoute({ path: "/cases/picture-style", method: "GET" }, { fs: { read: () => { throw new Error("nf"); } } });
  expect(d.json.style).toBe(C.CLUE_STYLE_DEFAULT);
});

test("rumours: some known at the start; the rest land on the board only once a reply tells them", () => {
  // the test case has no rumours: add three, heard from people and a place
  const gossipText = kv + `

[GOSSIP: Debts at the hall]
About: Halvard Nygaard
Says: the grocer owes the bank more money than the whole hall is worth
Heard from: Ingrid Haugen

[GOSSIP: Late lights]
About: Nygaard house
Says: lamps burned in the Nygaard house long after midnight on the night it happened
Heard from: Marit Vik

[GOSSIP: The ferry]
About: Tor Solberg
Says: the ferryman refused a passenger without papers last winter
Heard from: Nygaard house
`;
  const env0 = setup("medium");
  const imp = C.importCase(gossipText, { worldId: "w-aaaa1", fileId: "cf-aaaa1" });
  env0.files["cases/files/cf-aaaa1.json"] = JSON.stringify(imp.file);
  const host: any = { fs: env0.fsx, llm: { request: () => {}, results: { case_writer: { text: "not json" } } } };
  expect((C.handleRoute({ path: "/cases/start", method: "POST", body: { chatId: "c1", fileId: "cf-aaaa1", difficulty: "medium" } }, host) as any).json.ok).toBe(true);
  const env: any = { ...env0, host };
  const file = imp.file;
  let st = JSON.parse(env.files["cases/state/c1.json"]);
  const start = file.gossip.filter((g: any) => st.gossip[g.id].heard);
  expect(start.length).toBeGreaterThanOrEqual(1);
  expect(start.length).toBeLessThanOrEqual(2);
  for (const g of start) expect(st.gossip[g.id].how).toBe("start");
  // a rumour whose source is a person: put them in the scene
  const rec = (id: string) => env.world.entities.find((e: any) => e.id === id);
  const g = file.gossip.find((x: any) => !st.gossip[x.id].heard && x.from.some((id: string) => rec(id)?.kind === "person"));
  expect(g).toBeTruthy();
  const who = rec(g.from.find((id: string) => rec(id)?.kind === "person")).name;
  env.files["dashboard/state/c1.json"] = JSON.stringify({ snapshots: { "m2#0": { turn: 1, clock: { place: "the market hall" }, present: [who] } } });
  const out: any = C.llmRequest({ key: "reply", request: { sessionId: "c1", messages: [{ role: "user", content: "hi" }] }, turn: { op: "send" } }, env.host);
  expect(out.messages[out.messages.length - 1].content).toContain(g.says);
  st = JSON.parse(env.files["cases/state/c1.json"]);
  expect(st.gossip[g.id].heard).toBe(false);
  expect(st.gossip[g.id].offered).toBeGreaterThan(0);
  const view = () => (C.handleRoute({ path: "/cases/state", method: "GET", query: { chatId: "c1" } }, env.host) as any).json.view;
  expect(view().gossip.some((x: any) => x.id === g.id)).toBe(false);
  // the reply skips it: still off the board; the next turn frees it to come up again
  env.files["chats/c1.jsonl"] += JSON.stringify({ id: "r9", role: "char", name: "Inspector Brekke", text: "The wind rattles the shutters. Nobody says much.", swipe: 0, at: Date.now() + 5000 }) + "\n";
  expect(view().gossip.some((x: any) => x.id === g.id)).toBe(false);
  C.llmRequest({ key: "reply", request: { sessionId: "c1", messages: [{ role: "user", content: "and?" }] }, turn: { op: "send" } }, env.host);
  st = JSON.parse(env.files["cases/state/c1.json"]);
  expect(st.gossip[g.id].heard).toBe(false);
  // offered again (the source is still here); this time the reply tells it, so the board shows it at once
  expect(st.gossip[g.id].offered).toBeGreaterThan(0);
  env.files["chats/c1.jsonl"] += JSON.stringify({ id: "r10", role: "char", name: who, text: "\"Between us,\" " + who + " says, \"" + g.says + "\"", swipe: 0, at: Date.now() + 9000 }) + "\n";
  expect(view().gossip.some((x: any) => x.id === g.id)).toBe(true);
});

test("a rumour told in other words still counts; an unrelated line does not", () => {
  const g = { says: "strangers from the city came asking for the doctor last month", about: "Dr. Lennart Bly" };
  expect(C.rumourTold("Some city folk were asking after the doctor a while back, she whispers.", g)).toBe(true);
  expect(C.rumourTold("Lennart? Men came up from the city for him, people say.", g)).toBe(true);
  expect(C.rumourTold("The snow keeps falling over the harbour.", g)).toBe(false);
  const marked = { gossip: [{ id: "g1", start: true, from: [] }, { id: "g2", from: [] }, { id: "g3", from: [] }], places: {} };
  expect(C.startingRumours(marked)).toEqual(["g1"]);
  expect(C.startingRumours({ gossip: [{ id: "g1", from: [] }], places: {} })).toEqual([]);
});

test("a case can name the detective card it is written for", () => {
  const t = kv.replace("Difficulty: medium", "Difficulty: medium\nDetective: Länsman Karl Ödman");
  const { file } = C.importCase(t, { worldId: "w-d", fileId: "cf-d" });
  expect(file.rules.detective).toBe("Länsman Karl Ödman");
  expect(C.cleanFile(JSON.parse(JSON.stringify(file))).rules.detective).toBe("Länsman Karl Ödman");
  expect(C.importCase(kv, { worldId: "w-e", fileId: "cf-e" }).file.rules.detective).toBe("");
});

test("weapons: kept, gone and found; any killer may use any weapon; the writer says how it was got", () => {
  const lg = fs.readFileSync(new URL("./lindgarden.txt", import.meta.url), "utf8");
  const { world, file, warnings } = C.importCase(lg, { worldId: "w-lgw1", fileId: "cf-lgw1" });
  expect(warnings).toEqual([]);
  expect(file.weapons.length).toBe(5);
  const oar = file.weapons.find((w: any) => w.name === "An oar");
  const place = (id: string) => world.entities.find((e: any) => e.id === id).name;
  expect(place(oar.kept.place)).toBe("The boathouse");
  expect(oar.kept.spot).toBe("the oar rack");
  expect(place(oar.ends.place)).toBe("The jetty");
  expect(C.checkFile(file, world.entities).problems).toEqual([]);
  // the new public lines go into the records the story reads
  expect(world.entities.find((e: any) => e.name === "Erik Lind").text).toContain("Belongings: ");
  expect(world.entities.find((e: any) => e.name === "The boathouse").text).toContain("Things here: ");
  expect(world.entities[0].text).toContain("The day, as everyone saw it: ");
  expect(file.world.day).toContain("17:00");
  const used = new Set<string>();
  for (let seed = 1; seed <= 60; seed++) {
    const sk = C.buildSkeleton(file, world.entities, { seed, difficulty: "medium" });
    const w = file.weapons.find((x: any) => x.id === sk.weaponId);
    expect(sk.weapon).toBe(w.method);
    used.add(sk.killer + ":" + w.id);
    const s = C.assembleCase({ file, records: world.entities, sk, writer: { method: "M.", weaponGot: "Took it at 23:00." }, difficulty: "medium", chatId: "c-w", seed, now: 1 });
    // the gap where it is kept and the weapon where it ends up: findable, pointing at nobody
    expect(s.clues.wk).toMatchObject({ meaning: "weapon", place: w.kept.place, spot: w.kept.spot, owner: "", found: false });
    expect(s.clues.we).toMatchObject({ meaning: "weapon", place: w.ends.place, spot: w.ends.spot, owner: "", found: false });
    expect(s.extra.find((x: any) => x.id === "we").text).toBe(w.text);
    expect(s.solution.method).toBe("M. Took it at 23:00.");
    expect(s.solution.weapon).toBe(w.name);
    const input = C.writerInput({ file, records: world.entities, sk, difficulty: "medium" });
    expect(input).toContain("Weapon: " + w.name);
    expect(input).toContain("The day, as everyone saw it");
  }
  // the weapon is not tied to the killer's marks
  expect(used.size).toBeGreaterThan(8);
  // a case with no [WEAPON] entries still runs on the rules' Weapon line, and the check asks for weapons
  const old = C.importCase(kv, { worldId: "w-test1", fileId: "cf-test1" });
  expect(old.file.weapons).toEqual([]);
  expect(C.buildSkeleton(old.file, old.world.entities, { seed: 3, difficulty: "medium" }).weapon).toBeTruthy();
  expect(C.checkFile(old.file, old.world.entities).problems.some((p: string) => p.includes("[WEAPON]"))).toBe(true);
});

test("weapons: a weapon at a place the file lacks is a warning, not a crash", () => {
  const src = kv + "\n[WEAPON: A rope]\nMethod: strangled\nKept at: The lighthouse, the shelf\nMissing sign: gone\nEnds up: Sjøbua, behind the bar\nDescription: a rope\n";
  const { file, warnings } = C.importCase(src, { worldId: "w-test9", fileId: "cf-test9" });
  expect(warnings.some((w: string) => w.includes("The lighthouse"))).toBe(true);
  expect(file.weapons[0].kept).toBeNull();
  expect(file.weapons[0].ends.spot).toBe("behind the bar");
});

test("weapons: the check asks for at least five", () => {
  const lg = fs.readFileSync(new URL("./lindgarden.txt", import.meta.url), "utf8");
  const { world, file } = C.importCase(lg, { worldId: "w-lgw2", fileId: "cf-lgw2" });
  expect(C.checkFile(file, world.entities).problems).toEqual([]);
  const fewer = C.cleanFile({ ...file, weapons: file.weapons.slice(0, 3) });
  expect(C.checkFile(fewer, world.entities).problems.some((p: string) => p.includes("at least 5"))).toBe(true);
});

test("the doctor: never victim, suspect or killer; named for the time of death; the opening hands over no evidence", () => {
  const lg = fs.readFileSync(new URL("./lindgarden.txt", import.meta.url), "utf8");
  const { world, file, warnings } = C.importCase(lg, { worldId: "w-lgd1", fileId: "cf-lgd1" });
  expect(warnings).toEqual([]);
  const doc = world.entities.find((e: any) => e.name === "Sven Rosell");
  expect(file.rules.doctor).toBe(doc.id);
  for (const d of ["low", "medium", "high", "extreme"]) for (let seed = 1; seed <= 40; seed++) {
    const sk = C.buildSkeleton(file, world.entities, { seed, difficulty: d });
    expect(sk.suspects).not.toContain(doc.id);
    expect(sk.killer).not.toBe(doc.id);
  }
  const sk = C.buildSkeleton(file, world.entities, { seed: 4, difficulty: "medium" });
  expect(C.writerInput({ file, records: world.entities, sk, difficulty: "medium" })).toContain("Doctor: Sven Rosell examines the body");
  const s = C.assembleCase({ file, records: world.entities, sk, writer: { found: "Gustaf Lind was found at 06:30 by Margit, floating by the sauna step. His walking stick was on the path.", deathWindow: "between 23:30 and 02:00" }, difficulty: "medium", chatId: "c-d", seed: 4, now: 1 });
  expect(s.solution.found).toBe("Gustaf Lind was found at 06:30 by Margit, floating by the sauna step.");
  expect(s.solution.doctor).toBe("Sven Rosell");
  // a case whose victim is random never kills the doctor either
  const h = C.importCase(harrow, { worldId: "w-hd", fileId: "cf-hd" });
  const hdoc = h.file.rules.doctor;
  expect(hdoc).toBeTruthy();
  for (let seed = 1; seed <= 40; seed++) { const k = C.buildSkeleton(h.file, h.world.entities, { seed, difficulty: "medium" }); expect([k.victim, k.killer, ...k.suspects]).not.toContain(hdoc); }
  // without a Doctor line the check asks for one
  const nodoc = C.cleanFile({ ...file, rules: { ...file.rules, doctor: "" } });
  expect(C.checkFile(nodoc, world.entities).problems.some((p: string) => p.includes("No Doctor"))).toBe(true);
  expect(C.plainFind("Found at dawn by Kari. Nothing else.", file)).toBe("Found at dawn by Kari. Nothing else.");
});

test("rumours that point like clues: true for the killer, twisted for a red herring, else false; they press and prove", () => {
  const lg = fs.readFileSync(new URL("./lindgarden.txt", import.meta.url), "utf8");
  const { world, file, warnings } = C.importCase(lg, { worldId: "w-lgr1", fileId: "cf-lgr1" });
  expect(warnings).toEqual([]);
  const oars = file.gossip.find((g: any) => g.name === "Oars in the night");
  expect(oars.points).toEqual(["handles boats"]);
  expect(C.checkFile(file, world.entities).problems).toEqual([]);
  const marks = (id: string) => new Set(file.people[id].marks.map((m: string) => m.toLowerCase()));
  let seen = { true: 0, twisted: 0, false: 0 } as any;
  for (let seed = 1; seed <= 80; seed++) {
    const sk = C.buildSkeleton(file, world.entities, { seed, difficulty: "high" });
    for (const g of file.gossip.filter((x: any) => x.points)) {
      const fitsKiller = g.points.some((p: string) => marks(sk.killer).has(p));
      const fitsHerring = sk.herrings.some((h: string) => g.points.some((p: string) => marks(h).has(p)));
      const want = fitsKiller ? "true" : fitsHerring ? "twisted" : "false";
      expect(sk.gossip[g.id].truth).toBe(want);
      seen[want]++;
    }
  }
  expect(seen.true > 0 && seen.twisted > 0 && seen.false > 0).toBe(true);
  // a true pointed rumour, heard, proves the accusation of the right killer
  for (let seed = 1; seed <= 80; seed++) {
    const sk = C.buildSkeleton(file, world.entities, { seed, difficulty: "medium" });
    const g = file.gossip.find((x: any) => x.points && sk.gossip[x.id].truth === "true");
    if (!g) continue;
    const s = C.assembleCase({ file, records: world.entities, sk, writer: null, difficulty: "medium", chatId: "c-r", seed, now: 1 });
    s.gossip[g.id] = { ...s.gossip[g.id], heard: true };
    const r = C.judgeAccusation(s, file, world.entities, { suspect: sk.killer, motive: "m:" + sk.killer, clue: g.id });
    expect(r.grade).toBe("full");
    return;
  }
  throw new Error("no game with a true pointed rumour");
});

test("weapon pictures follow the case", () => {
  const lg = fs.readFileSync(new URL("./lindgarden.txt", import.meta.url), "utf8");
  const { world, file } = C.importCase(lg, { worldId: "w-lgi", fileId: "cf-lgi" });
  const s: any = { chatId: "c9", fileId: "cf-lgi", solution: { weapon: "An oar" }, clues: { wk: {}, we: {} } };
  expect(C.attachedKey(s, file, "we")).toBe("c.lindgarden.weapon-an-oar");
  expect(C.attachedKey(s, file, "wk")).toBe("c.lindgarden.weapon-an-oar-missing");
});

test("the story describes a place's spots only when searched; things are hidden at free spots", () => {
  const lg = fs.readFileSync(new URL("./lindgarden.txt", import.meta.url), "utf8");
  const { world, file } = C.importCase(lg, { worldId: "w-lgs", fileId: "cf-lgs" });
  const sk = C.buildSkeleton(file, world.entities, { seed: 2, difficulty: "medium" });
  const s = C.assembleCase({ file, records: world.entities, sk, writer: null, difficulty: "medium", chatId: "c-s", seed: 2, now: 1 });
  s.opened = true;
  const note = C.buildNote(s, file, world.entities, { scene: { place: "The boathouse", present: [] }, userText: "I look around.", userName: "Ola", cardNames: ["Karl Ödman"], replies: 1, swipe: false });
  expect(note.lines.some((l: string) => l.startsWith("At The boathouse, these spots are described only when {{user}} searches them: the oar rack;"))).toBe(true);
  for (const d of ["low", "medium", "high", "extreme"]) for (let seed = 1; seed <= 40; seed++) {
    const k = C.buildSkeleton(file, world.entities, { seed, difficulty: d });
    const a = C.assembleCase({ file, records: world.entities, sk: k, writer: null, difficulty: d, chatId: "c", seed, now: 1 });
    const keys = Object.values(a.clues).filter((c: any) => c.spot).map((c: any) => c.place + "|" + c.spot.toLowerCase());
    expect(new Set(keys).size).toBe(keys.length);
  }
});

test("a picture drawn in a chat is saved with the case: the next game gets it, Redraw skips it, the newest picture wins", () => {
  const env = started();
  const st = JSON.parse(env.files["cases/state/c1.json"]);
  const [cid] = Object.entries(st.clues).find(([, c]: any) => !c.found) as any;
  const jpg = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
  const put = (h: any) => C.handleRoute({ path: "/cases/clue-image", method: "PUT", query: { chatId: "c1", clue: cid }, body: { dataUrl: jpg } }, h) as any;
  const get = (h: any, fresh = false) => C.handleRoute({ path: "/cases/clue-image", method: "GET", query: { chatId: "c1", clue: cid, ...(fresh ? { fresh: "1" } : {}) } }, h) as any;
  expect(put(env.host).json.ok).toBeUndefined(); // not found yet: nothing saved
  st.clues[cid].found = true;
  env.files["cases/state/c1.json"] = JSON.stringify(st);
  const r = put(env.host).json;
  expect(r.ok).toBe(true);
  expect(env.files["cases/img/" + r.key + ".txt"]).toBe(jpg);
  expect(get(env.host).json).toMatchObject({ dataUrl: jpg, from: "saved" });
  expect(get(env.host, true).json.none).toBe(true);
  // one picture for both apps: the newest one wins, whichever app made it
  const savedAt = JSON.parse(env.files["cases/img/index.json"]).items[r.key].at;
  const png = "data:image/png;base64,iVBORw0KGgo=";
  const cb = (at: number): any => ({ ...env.host, peer: { read: (app: string, rel: string) => {
    if (app === "casebook" && rel === "img/" + r.key + ".txt") return png;
    if (app === "casebook" && rel === "clue-images.json") return JSON.stringify({ v: 1, items: { [r.key]: { at } } });
    throw new Error("nf"); } } });
  expect(get(cb(savedAt + 1000)).json).toMatchObject({ dataUrl: png, from: "casebook" });
  expect(get(cb(savedAt - 1000)).json).toMatchObject({ dataUrl: jpg, from: "saved" });
  const bad = C.handleRoute({ path: "/cases/clue-image", method: "PUT", query: { chatId: "c1", clue: cid }, body: { dataUrl: "javascript:alert(1)" } }, env.host) as any;
  expect(bad.status).toBe(400);
});

test("the night: schedules, who sleeps where, watchers; sightings come from the hidden routes, never name anyone, and are told like rumours", () => {
  const lg = fs.readFileSync(new URL("./lindgarden.txt", import.meta.url), "utf8");
  const { world, file, warnings } = C.importCase(lg, { worldId: "w-lgn", fileId: "cf-lgn" });
  expect(warnings).toEqual([]);
  expect(C.checkFile(file, world.entities).problems).toEqual([]);
  const id = (n: string) => world.entities.find((e: any) => e.name === n).id;
  expect(file.people[id("Elsa Gran")].sees).toEqual({ text: expect.any(String), places: [id("The lake path"), id("The jetty")], from: "23:00", to: "02:00" });
  expect(world.entities.find((e: any) => e.name === "Margit Lind-Hedlund").text).toContain("Sleeps: the guest cottage, with Johan");
  expect(C.inWindow("00:40", "23:00", "02:00")).toBe(true);
  expect(C.inWindow("02:30", "23:00", "02:00")).toBe(false);
  const sk = C.buildSkeleton(file, world.entities, { seed: 9, difficulty: "medium" });
  const killer = world.entities.find((e: any) => e.id === sk.killer).name;
  const writer = { people: { [killer]: { route: [{ time: "00:40", place: "The lake path" }, { time: "00:55", place: "The jetty" }, { time: "01:20", place: "The sauna" }], seenAs: "a figure in a pale coat, walking fast" } } };
  const s = C.assembleCase({ file, records: world.entities, sk, writer, difficulty: "medium", chatId: "c-n", seed: 9, now: 1 });
  const seen = s.sightings.filter((x: any) => x.who === sk.killer);
  expect(seen.length).toBeGreaterThan(0);
  expect(seen.some((x: any) => x.from === id("Elsa Gran") && x.place === id("The lake path") && x.time === "00:40")).toBe(true);
  for (const x of s.sightings) expect(x.says).not.toContain(killer.split(" ")[0]);
  // they join the rumours of this game, always true, from the watcher
  const g = C.gameFile(file, s);
  const elsa = g.gossip.find((x: any) => x.sighting && x.from[0] === id("Elsa Gran"));
  expect(elsa.says).toBe("At about 00:40 I saw a figure in a pale coat, walking fast at the lake path.");
  expect(s.gossip[elsa.id]).toMatchObject({ truth: "true", heard: false });
  // with Elsa in the scene the note asks her to tell it
  s.opened = true;
  const note = C.buildNote(s, g, world.entities, { scene: { place: "The veranda", present: ["Elsa Gran"] }, userText: "Did you see anything last night?", userName: "Ola", cardNames: ["Karl Ödman"], replies: 1, swipe: false });
  expect(note.lines.some((l: string) => l.startsWith("In this reply, Elsa Gran tells {{user}} what they saw that night"))).toBe(true);
});

test("bug test fixes: sightings read well; a rumour about the killer is true", () => {
  const lg = fs.readFileSync(new URL("./lindgarden.txt", import.meta.url), "utf8");
  const { world, file } = C.importCase(lg, { worldId: "w-lgb", fileId: "cf-lgb" });
  const sk = C.buildSkeleton(file, world.entities, { seed: 9, difficulty: "medium" });
  const killer = world.entities.find((e: any) => e.id === sk.killer).name;
  const writer = { people: { [killer]: { route: [{ time: "00:40", place: "The lake path" }], seenAs: "A tall, broad-shouldered man in a work shirt, moving quietly." } } };
  const s = C.assembleCase({ file, records: world.entities, sk, writer, difficulty: "medium", chatId: "c-b", seed: 9, now: 1 });
  expect(s.sightings.find((x: any) => x.time === "00:40").says).toBe("At about 00:40 I saw a tall, broad-shouldered man in a work shirt, moving quietly at the lake path.");
  for (let seed = 1; seed <= 60; seed++) {
    const k = C.buildSkeleton(file, world.entities, { seed, difficulty: "high" });
    for (const g of file.gossip.filter((x: any) => !x.points && x.truth === "random")) {
      const about = world.entities.find((e: any) => e.name === g.about);
      if (about && about.id === k.killer) expect(k.gossip[g.id].truth).toBe("true");
    }
  }
});
