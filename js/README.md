# Code moved out of app.js

app.js grew to about 59,000 lines. Its parts are moving here, one area at a
time, so each piece is easier to find and safer to change.

## The one rule: these files only define things

Every file here loads just before app.js and does nothing while it loads. It
only defines functions, data and constants. Nothing runs at that moment: no
reading the page, no listeners, no calls into app.js.

Because nothing runs early, load order doesn't matter. app.js and everything
after it see exactly the same names as when the code was inside app.js.
`npm test` checks this by running each file in an empty sandbox (no window, no
page, no app code), and the sandbox throws on any load-time use of them.
Code inside functions can use anything, because functions run later.

Code that does something when the app starts (listeners, start-up calls,
`window.x = ...`) stays in app.js.

## Layout

- `data/`: large built-in data (practice sentences, Bible journeys, verses per
  chapter for reading plans, Advanced
  Greek check and quiz answers).
- `studies.js`, `study-community.js`: personal studies, the library and
  workspace, the word log, and the community study board.
- `maps.js`: Bible journeys and the atlas.
- `reading-trail.js`: the reading plan drawn as a painted road (pictures in
  `assets/trail`, made by `scripts/build-trail-art.py`). `reading-plan.js`
  owns the plans and dates.
- `reading-plan.js`, `device-backup.js`, `memorization.js`, `habits.js`: one
  file per tool.
- `greek-lessons.js`, `greek-practice-tools.js`: the Greek lesson system
  (checks, quizzes, completion, cheat sheets, locks) and the vocab/ending tests.
- `themes.js`: color themes and skins.
- `profile.js`, `friends.js`, `leaderboard.js`, `praises-community.js`,
  `notifications.js`: the people side of the app.
- `reader/`: the Bible reader, one file per part: state and versions, OT
  numbering, highlights, verse marks and selection, Compare and Trails, word by
  word, interpretations, the English dictionary, morphology, data loading, the
  reader shell and panels, the side menu, copy mode and pickers, the top bar
  and scrolling, verse rendering, syntax, the word sheet, Hebrew, and the lexicon.
  `reader/hebrew-senses.js` is new code, not moved: the "Meaning here" matcher
  for Hebrew words, shared with `scripts/build-hebrew-senses.js`.
- `navigation.js`, `home.js`, `launch.js`, `account.js`, `startup.js`,
  `tours.js`, `sermons.js`, `desktop.js`, `multi-view.js`: the app's frame
  and the remaining tools.

What is left in app.js: shared state at the top, every line that runs at
start-up, `APP_VERSION`, `RHEMA_DATA_VERSIONS` and `UPDATE_NOTES_HTML` (the
release steps and `scripts/sync-sw-versions.js` read them there), and the few
names declared twice.

Within each file the code keeps its original order. A tool's start-up lines
(listeners, `window.x = ...` exports, values read from storage) stay in app.js.

## Adding a file

Each new file needs:

- a `<script>` tag in `index.html`, before `app.js`;
- an entry in `FILES_TO_CACHE` in `service-worker.js`.

The release `sed` updates both versions, and `npm test` checks both.

## Checking a move

`tests/tools/globals-snapshot.js` opens the app, tours the main screens, and
opens every tool on the All Tools page, and records every top-level name from
app.js and js/, plus any page errors.
Compare a checkout from before the move with the current one:

    git worktree add ../before origin/main
    node tests/tools/globals-snapshot.js before.json ../before
    node tests/tools/globals-snapshot.js before2.json ../before   # second untouched run
    node tests/tools/globals-snapshot.js after.json
    node tests/tools/globals-snapshot.js --diff before.json after.json before2.json

The diff should report `0 differ`.
