import { test, expect } from "bun:test";
import fs from "node:fs";
import * as C from "../plugins/cases/plugin.js";

const kv = fs.readFileSync(new URL("./fixtures/cases-kvitvik.md", import.meta.url), "utf8");
// the Harrowmere example inside the guide
const guide = fs.readFileSync(new URL("./fixtures/cases-guide.md", import.meta.url), "utf8");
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

test("search finds what is in the named spot, nothing is lost by a miss", () => {
  const env = started();
  const st = JSON.parse(env.files["cases/state/c1.json"]);
  const [cid, c] = Object.entries(st.clues).find(([, c]: any) => !c.found && c.spot) as any;
  const r1: any = C.handleRoute({ path: "/cases/action", method: "POST", body: { chatId: "c1", kind: "search", place: c.place, spot: "nowhere special" } }, env.host);
  expect(r1.json.found).toEqual([]);
  const r2: any = C.handleRoute({ path: "/cases/action", method: "POST", body: { chatId: "c1", kind: "search", place: c.place, spot: c.spot } }, env.host);
  expect(r2.json.found).toContain(cid);
  expect(r2.json.view.clues.some((x: any) => x.id === cid)).toBe(true);
});

test("press cracks only with contradicting evidence; accusation solves", () => {
  const env = started("low");
  const st = JSON.parse(env.files["cases/state/c1.json"]);
  const killer = st.solution.killer;
  const realId = Object.entries(st.clues).find(([, c]: any) => c.meaning === "real" && c.found)![0];
  // pressing an innocent with a real clue does not crack them
  const innocent = Object.keys(st.npcs).find((id) => st.npcs[id].role === "innocent" || st.npcs[id].role === "herring")!;
  const p1: any = C.handleRoute({ path: "/cases/action", method: "POST", body: { chatId: "c1", kind: "press", npc: innocent, evidence: realId } }, env.host);
  expect(p1.json.result).toBe("wrong");
  const p2: any = C.handleRoute({ path: "/cases/action", method: "POST", body: { chatId: "c1", kind: "press", npc: killer, evidence: realId } }, env.host);
  expect(p2.json.result).toBe("cracked");
  // wrong accusation costs a try
  const a1: any = C.handleRoute({ path: "/cases/accuse", method: "POST", body: { chatId: "c1", suspect: innocent, motive: "m:" + innocent, clue: realId } }, env.host);
  expect(a1.json.result).toBe("wrong");
  expect(a1.json.view.accusations).toBe(4);
  const a2: any = C.handleRoute({ path: "/cases/accuse", method: "POST", body: { chatId: "c1", suspect: killer, motive: "m:" + killer, clue: realId } }, env.host);
  expect(a2.json.result).toBe("solved");
  expect(a2.json.view.ended.solution.killer).toBeTruthy();
});

test("running out of accusations ends the case", () => {
  const env = started("extreme");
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
