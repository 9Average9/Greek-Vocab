# Tests

`npm test` runs everything; `npm run test:fast` runs only the quick checks (no browser).

- `static.test.js`: offline-cache entries exist and match the page's asset versions; app, cache and update-note versions agree; the feature stylesheets in `css/` are linked after `style.css` and cached; the `js/` files load before `app.js`, are cached, and only define things (each runs cleanly in an empty sandbox); every script parses; no duplicate element IDs; every lesson link resolves; every knowledge check matches its answer data; 30 well-formed practice questions per lesson; the Greek New Testament has no cut-short verses; the Hebrew "Meaning here" keyword lists line up with each word's meanings.
- `app.test.js`: launch, Home fitting above the bottom bar at three phone sizes, Home keeping its size on return, bottom-bar navigation, the reader (opening with its bar, closing back to where it was opened, never hiding the bar on its own scrolls), the Greek reading view showing in-context English, the Hebrew word sheet (Isaiah 53:5), All Tools.
- `lessons.test.js`: the Classes page, all 80 lessons paging through, correct-answer highlighting after shuffling, finishing a lesson in each class.
- `practice.test.js`: practice locked until a lesson is finished, a full round with scoring and saved progress.

The browser tests serve the repo locally, block the service worker, and replace `firebase-lb.js` with `firebase-stub.js` (a fake signed-in user; nothing touches the real backend). They need Playwright with Chromium; set `CHROMIUM_PATH` to use a specific Chromium binary. GitHub Actions runs them on every pull request (`.github/workflows/tests.yml`).

`tools/style-snapshot.js` is not part of `npm test`. It records the computed style of every element across six looks and seven screens, so a CSS move can be checked to change nothing. `css/README.md` shows how to use it. `tools/globals-snapshot.js` does the same for code moved out of `app.js` (see `js/README.md`).
