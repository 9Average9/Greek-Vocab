# Feature stylesheets

These files hold the styles of single features (memorization, reading plans,
the leaderboard, and so on). They were moved out of `style.css` as-is: same
rules, same order, nothing rewritten.

## Order matters

`index.html` links them right after `style.css`, in a fixed order. The service
worker caches each one at the app version, like every other asset.

Because they load after `style.css`, a rule in one of these files beats an
equally specific rule in `style.css`. That is why some rules for these
features were left in `style.css`. Moving them would have changed which rule
wins on an element that two features share (for example `.lb-tabs.comm-tabs`),
or a rule that a later override in `style.css` still needs to beat.

## Adding styles

- Styles for one feature go in that feature's file.
- Overrides for skins (candy, notebook, chalkboard, terminal) or dark mode
  that touch several features stay in `style.css`.
- A new file needs a `<link>` in `index.html` (after `style.css`) and an
  entry in `FILES_TO_CACHE` in `service-worker.js`. The release `sed`
  updates both versions. `npm test` checks all of this.

## Checking a CSS move

`tests/tools/style-snapshot.js` records the final computed style of every
element across six looks and seven screens. Take a snapshot before and after
the move, then compare them:

    node tests/tools/style-snapshot.js before.json
    node tests/tools/style-snapshot.js before2.json   # second untouched run
    # ...make the change...
    node tests/tools/style-snapshot.js after.json
    node tests/tools/style-snapshot.js --diff before.json after.json before2.json

The diff should report `0 changed`.
