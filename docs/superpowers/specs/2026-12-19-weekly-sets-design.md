# Weekly sets PWA: design (approved 2026-12-19)

**Why.** Opened before training to see at a glance how many direct sets each muscle
has this week and decide what to train today. Viewing and planning come first; logging is secondary.

**Constraints.** Vite + React + TypeScript, Dexie (IndexedDB), no server, no external API.
UI in Catalan only; code, comments and file names in English. Mobile first, dark mode, GitHub Pages.

## Approaches
- **Live calculation (chosen).** Totals are never stored. Hevy entries keep their original title and
  resolve through the map, so fixing the map or catalogue fixes past weeks too.
- Storing the resolved exercise at import: simpler reads, but every map fix would need a re-import.
- `idb` instead of Dexie: smaller, but we would have to write our own change notifications.

## Data model
- Muscle: id, name, order, priority, hidden, customTarget?, region, bodyZone?
- Exercise: id, name, muscleIds, variable, elbow? {open, closed}, origin, archived
- Workout: id, date (local `YYYY-MM-DD`), startTime?, title, source, entries, hevyKey?, importId?, rawRows?, planId?, supersededBy?
- Entry: id, exerciseId?, hevyTitle?, elbow, sets per set type
- HevyMap, Import, Plan, Template, Settings: added in the phase that first uses them.

## Rules
- Only direct sets. One set adds 1 to each muscle of the exercise. Warm-ups never count.
- Elbow is fixed on each entry. Unknown elbow = "pending": shown, but adds to no muscle.
- A manually finished plan is superseded by a Hevy workout of the same day (no double counting).
- Need order: most missing sets first. A muscle over the maximum is red but not "in need".
- A muscle at 0 has no colour and no missing count.
- "Days left" includes today.

## Privacy
The real Hevy CSV is git-ignored. Tests that use it run locally and are skipped in CI.

## Phases (stop after each)
1. Data model, weekly calculation, dashboard with cards, Pages workflow, sample data
2. Hevy import and map
3. Plan today and "Què em falta?"
4. Settings
5. Body map (and zone assignment), history, templates (and their management), manual log
