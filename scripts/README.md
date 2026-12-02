# Scripts

## Releasing: `release.js`

Every release takes the same steps, in two halves.

    node scripts/release.js prepare --title "Short title" --note "<strong>What</strong> &mdash; what changed, in plain words."

`prepare`:

- bumps the version (for example 3.0.677 to 3.0.678) in `app.js`, `index.html` and
  `service-worker.js`;
- adds the update note people see in the app;
- re-syncs the data-file versions (`sync-sw-versions.js`);
- checks the spelling (`americanize-spelling.py`);
- runs `npm test`.

Repeat `--note` for more than one bullet.

    node scripts/release.js ship --message msg.txt --pr-title "Title" --pr-body body.md

`ship`:

- commits and pushes the current branch;
- opens a pull request into main;
- waits for the tests on GitHub, then merges;
- brings the branch up to date with main;
- waits until the new version is live on GitHub Pages.

Both halves stop at the first problem. If `ship` is interrupted, run it again: it
skips the commit when there is nothing new and picks up where it left off.

## Release helpers

- `sync-sw-versions.js`: keeps the offline cache asking for the same version of
  each data file that the app asks for. `release.js prepare` runs it.
- `americanize-spelling.py`: American spelling across the app text
  (`--dry` to only report). `release.js prepare` runs it with `--dry`.

## Hebrew word sheet data

- `build-lxx-here.js`: "Septuagint here", the Greek Old Testament's word for
  each Hebrew word in the same verse (`data/lxx-here/`). Runs the app's own
  verse pairing in a headless browser.
- `build-hebrew-senses.js`: merges the per-meaning English keyword lists
  (`data/hebrew-sense-keys.jsonl`) into the Hebrew word studies for "Meaning
  here", and reports how many verses get a confident answer. Bump
  `DEEP_HEBREW_LEXICON_VERSION` in `js/reader/lexicon.js` after running it.
