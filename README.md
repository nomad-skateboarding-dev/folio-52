# Folio 52

https://folio52.app/

An offline-first card magic workbench built around the Simon Aronson stack, S. W. Erdnase's public-domain classic *The Expert at the Card Table*, and Simon Aronson's freely distributed introduction *Memories Are Made of This*.

## What's Inside
- **Deck, Aronson Lab & Faro Lab**: Interactive 52-card Aronson stack chart, custom peg notes with a Major System **Peg Key** reference, flashcard drills, ACAAN/cut-card lookup, **Aronson Lab** (Speed Sorter, Non-Sequential Study, Endpoints, Counting, Open Index, and Recitation Grid), and an Out/In Faro simulator with US NDO, Si Stebbins, and custom stack support.
- **Routines & Beats**: Working set builder with blueprint templates, patter/sleight/cue beats, full-screen practice overlay with lap timer, effect design audit & scorecard, performance ratings, landed/miss counters, pre-show setup checklists, and compact `⋯` action menus.
- **Catalog, Sleight Craft & Theory**: Searchable card effects, Active vs. All sleight filtering, category/book/difficulty filters, book technical cues, 1-5 proficiency tracking, and a fullscreen **Sleight Drill Overlay** (cold-streak targets, 4-point Invisibility Check, and personal handling notes), plus presentation scripts and editable theory/glossary notes.
- **Practice Calendar**: Monthly session planner with streak tracking, quick-schedule chips, and `.ics` export for external calendars.

## Sources & Credits
- ***Memories Are Made of This*** by Simon Aronson: Offered as a free PDF on [Simon Aronson's Magicians Only website](http://magicians.simonaronson.com/) ([direct PDF](http://simonaronson.com/Memories%20Are%20Made%20of%20This.pdf)). All rights remain with Simon Aronson.
- ***The Expert at the Card Table*** (1902) by S. W. Erdnase: Public domain. Read the digitized original at the [Library of Congress (PDF)](https://tile.loc.gov/storage-services/service/rbc/rbc0001/2010/2010houd11604/2010houd11604.pdf) or on the [Internet Archive](https://archive.org/details/expertatcardtabl0000erdn).

## Repo Layout
- `index.html`: Modular HTML entry point linking `styles.css` and `app.js`.
- `styles.css`: High-contrast light/dark/system theme, mobile bottom navigation, hubs, and overlays.
- `app.js`: Core application logic; fetches `catalog.json` on startup before loading saved state.
- `catalog.json`: Standalone catalog dataset (2 books, 19 effects, 31 sleights, 22 theory entries) for easy editing and expansion.

> **Local preview note:** Because `app.js` loads `catalog.json` via `fetch()`, run the modular files through GitHub Pages, Spacefast, or a local web server rather than opening `index.html` directly over `file://`.

## Storage & Backups
Progress persists locally in the browser under `folio52_generic_v1`. Open **Settings** (gear icon in the top bar) to use **Backup JSON**, **Restore JSON**, or **Export Clean Catalog JSON** when moving data between devices.
