# SIFT

Spatial Inference and Feature Tracking

## Play offline

Extract the entire SIFT folder. On Windows, double-click **Play.cmd**. It opens the game in an Edge or Chrome app window when available. You can also open **index.html** directly in your browser. The game needs no account, installer, server or internet connection.

Press **Play**. Look at four cards for as long as you like. When you tap **Ready**, the board disappears and you get your first question.

If you played Loci, open **Settings → Saved progress → Export save** in the old game first. Use **Load save** in SIFT to import that JSON file. The old level, skill ranks and recent scores carry over. Detailed replays start with rounds played in SIFT. Loading a save replaces your current progress after confirmation.

## Train

- **Recall** asks about pictures, colors, groups and real-world properties.
- **Positions** asks where cards were. Neighbors share a side. Diagonals do not count.
- **Signals** asks which objects had an effect. All seven effects work with animation on or off.
- **Schulte** asks you to find every match for a rule and remember the scene. Hidden search reveals the rule after the cards disappear.
- **Swaps** asks you to exchange two cards in your head, including their effects. Use Replay after answering to watch the move.
- **Sequence** lights up a path. Tap the spots in the requested order, then confirm. Replay shows the original path, even if you were asked to answer backwards.

Adaptive play gives each skill its own rank, board size and pace. Two fast perfect rounds or three steady wins in the last four can raise a rank. Repeated misses ease that skill. Missed question types can return on fresh boards. Levels unlock new content and stay earned.

A perfect adaptive round gives 3 XP. Half credit or more gives 1 XP. A visible Schulte search and the questions that follow are worth half each. Wrong selections count against partial credit. Sequence gives credit by position in the requested order.

**Custom game** opens all six skills and the full deck. Choose four to 25 cards, set the timers or expand **Advanced** to adjust the tasks. Use **Settings** for adaptive session length, auto-advance, sound, animated effects, object names and color labels.

## Review

- **Progress → Overview** shows your score, median correct response time and board size. Select a metric and tap or focus a point for its value. Use the filters to compare similar rounds.
- **Skills** breaks each skill down by question and board size. Pick a question to compare recent attempts at the same board size, revisit a miss or practice six fresh rounds.
- **History** lets you review sessions, filter missed or timed-out rounds and export all retained results as CSV.
- **Benchmark** uses two rounds per skill with fixed question types, board sizes and time limits. Only complete runs enter the comparison. The boards change every time.
- **Unlocks** shows which features open at each level.

Only adaptive play changes your ranks and XP. Scores measure performance in SIFT. They are not an IQ score or a clinical assessment.

## Controls and saves

Use a mouse, touch or keyboard. Space or Enter starts, hides or confirms. Use 1–9 for displayed choices or small grid spots. Type the answer for a count. On larger grids use the arrow keys to move, Space to select and Enter to confirm. Backspace undoes a sequence step. Escape pauses. Resuming starts a fresh board of the same difficulty.

Progress is saved in this browser after each completed round when storage is available. The journal keeps 2,400 rounds, including replays for the latest 240. Export a save before moving the folder, changing browsers or clearing site data. CSV is for analysis. Use the JSON save to restore the game.

## Project files

- `src/engine` contains the deck, rules, question generation, adaptive training, scoring, journal and saves.
- `src/ui` contains the screens, charts, animation and synthesized sounds.
- `src/main.js` handles timing, navigation and input.
- `styles` contains the stylesheets. `assets/cards` contains 48 editable SVG illustrations. Bundled fonts and licenses are in `assets/fonts`.
- `tests` covers the generator, rules, replay, scores and progress. Run `npm test` with Node.js 20 or newer. No packages are required.
- `npm run dev` is optional for browser development. For static hosting, keep `index.html`, `src`, `assets` and `styles` together.

The original 16 illustrations and memory and swap mechanics come from the supplied Out of Sight prototype. Object metadata was adapted from the supplied Semantic Schulte v3 table. Eucalculia informed the gradual introduction of new rules. Size and weight questions use rough real-world comparisons with large differences.
