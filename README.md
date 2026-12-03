# Mystery & Casebook

A roleplay murder mystery where **you** are the investigator. It's made as two apps for Molfar: **Mystery** and **Casebook**. [Casebook](https://github.com/Minimini123456789/Casebook) is shipped as an  extra addon. Every game hides a different killer in the same case file, which you, a friend or an LLM writes.

- **Mystery** is where you play: the chat with your detective, plus the case board, where you search places, question and press suspects, collect clues and gossip, build your timeline and accuse.
- **Casebook** is your case file in a tab of its own: a corkboard with red wool, people files, everyone's whereabouts through the night, gossip, and the clue pictures. Open it side by side with Mystery.

## What's in this repo

This repository is the **Mystery** app itself (`manifest.json` at the root). Mystery works fully on its own. **Casebook** is an optional add-on with its own repository: install it after Mystery if you want the corkboard and the Whereabouts view in a tab of their own.

| Folder | What it is |
|---|---|
| (root) | The Mystery app: a fork of Molfar's Vertep roleplay app (its original README is `README-vertep.md`), with the Cases engine in `plugins/cases` and the two cases and their detectives in `data/` |
| `cases/` | The case texts, ready to paste into **Home → Create a case** |
| `case-docs/authoring-guide.md` | How to write your own case |
| `case-docs/engine.md` | How the engine works (for developers) |
| `dev/cases/` | The engine's source, build script and tests |

Included cases:

- **Kvitvik**: a snowed-in Norwegian fjord town, present day. Detective: Cormac Thursby.
- **Lindgården**: Midsummer on an island estate in Lake Mälaren, 1956. Detective: Karl Ödman.

## Install

1. Install this repository as a Molfar app (Store, or launcher → Import app with this repository's URL), or copy it into your Molfar apps folder (`data/users/<you>/apps/`) as `mystery`. Keep that name: the Casebook add-on finds Mystery's cases by it.
2. Open **Mystery**. It builds itself the first time it opens.
3. **Approve the plugins** when Molfar shows what they can do.
4. If you add Casebook, allow its read permission when Molfar asks (it reads Mystery's cases, worlds and clue pictures), and Mystery's permission to read Casebook's pictures.
5. Pick a model in Mystery's settings. For clue pictures, also set up Tools → Image Generation (the cases were tested with ComfyUI and Z-Image Turbo).
6. **Home → Cases**: pick a difficulty and press **Start**.

## Write your own case

Read `case-docs/authoring-guide.md`, write one text file with `[WORLD]`, `[NPC]`, `[LOCATION]`, `[CLUE]`, `[WEAPON]`, `[GOSSIP]` and `[RULES]` entries, and paste it into **Home → Create a case**. The built-in check tells you whether the case can be solved and what's missing. `cases/` has two complete examples.

## Developing

The Cases engine lives in `dev/cases` as three parts (`head.js`, `chatstore.js`, `body.js`). After a change:

```sh
sh dev/cases/build.sh        # → plugins/cases/plugin.js
cd dev/cases && bun test     # engine tests
```

Never edit `plugins/cases/plugin.js` by hand. Casebook's plugin is built from this same engine code, so rebuild Casebook too (see its README) after an engine change.

## Not in this repo

Nobody's play data is shipped: no chats, games in progress, chat worlds, dashboards, logs or personal settings. Clue pictures aren't shipped yet either. `.gitignore` keeps all of these out if you play from a clone.
