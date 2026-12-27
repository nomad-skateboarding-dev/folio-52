# Folio 52

https://folio52.app/

An offline-first card magic workbench built around the Simon Aronson stack and public-domain sources (*The Expert at the Card Table* by S. W. Erdnase and *Memories Are Made of This* by Simon Aronson).

## What's Inside
- **Stack Trainer & Faro Lab**: Interactive 52-card Aronson stack chart, peg notes, flashcard drills, ACAAN/cut-card lookup, and Out/In Faro simulator (plus US NDO and Si Stebbins presets).
- **Routines & Beats**: Working set builder with patter, sleight, and cue beats, practice timer/overlay, effect design audit checklists, and landed/miss counters with reset.
- **Catalog, Sleights & Theory**: Searchable card effects, sleight proficiency tracking (1–5), presentation scripts, and theory/glossary entries.
- **Practice Calendar**: Session scheduling and `.ics` export for external calendars.

## Repo Layout
- `index.html` — Modular HTML entry point (or use the standalone single-file HTML for quick Spacefast drops).
- `styles.css` — Light/dark/system theme and layout styles.
- `app.js` — App logic, stack arrays, and default catalog state.
- `catalog.json` — Standalone catalog data file for editing and expanding entries.

## Storage & Backups
Data persists locally in the browser under `folio52_generic_v1`. Use **Backup JSON** and **Restore** in the sidebar to move progress between devices.
