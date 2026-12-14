# Validation — InstaQuiet 0.3.1

Validated on 2026-12-14.

- Build: `npm run build` — passed.
- Core behavior: `npm test` — 8 passed, 0 failed.
- Chrome, mobile viewport 390 × 844: `node tests/browser.mjs` — 14 scenarios passed, 0 failed.
- Playwright WebKit 27.2, mobile viewport 390 × 844: `INSTAQUIET_ENGINE=webkit PLAYWRIGHT_BROWSERS_PATH=/private/tmp/instaquiet-browsers node tests/browser.mjs` — 14 scenarios passed, 0 failed.
- Compatibility regression: `node tests/compatibility.mjs` — Chrome and WebKit each passed 9 legacy-version/startup-order cases, including delayed settings load and repeated injection of the current script. Checks assert one notice centered in the blurred post, a working reveal button, and switching between cover and blur without extra notices. Requires this repository's Git history.
- Both browser runs asserted no page JavaScript errors and no requests outside the local fixture server.

## Behaviors exercised

1. The entire matched post and its image disappear; an ordinary neighboring post containing a matching word only in a comment remains visible.
2. A temporary reveal restores the whole post; replacement content in the same DOM node is filtered again.
3. Newly added posts, late-arriving captions and recycled cards are rescanned.
4. Updating filters restores previous matches, filters Hebrew text and persists across reloads.
5. Disabling restores content; remove mode has no placeholders; blur applies to the full post.
6. The supplied Mutable configuration format imports correctly and trailing spaces are removed.
7. Export produces a downloadable, valid JSON settings file.
8. A matched card containing a video hides the video as well as the caption.
9. Single-post `h1` captions work; comment text, image alt text and account names alone do not match.
10. A permalink-based mobile fallback hides one card without hiding the feed or its safe neighbor.
11. Navigation to `/direct/` disables scanning and restores the page; returning to the main feed resumes it.
12. An asynchronous GM.getValue / GM.setValue test adapter persists preferences; diagnostics identify the Userscripts adapter.
13. Missing captions are allowed after a grace period; malformed imports leave existing preferences intact; the mobile interface does not overflow horizontally.
14. An unstructured mobile header containing Sponsored text is distinguished from the actual post caption below the media.

## Evidence

Screenshots are generated in `test-results/settings-chromium.png`, `test-results/feed-chromium.png`, `test-results/settings-webkit.png`, and `test-results/feed-webkit.png`.

## Limits of these checks

The fixtures use representative semantic and mobile Instagram-like DOM structures and synthetic descriptions. They do not contain copied private feed data or real spoiler content. This is not a test against a signed-in Instagram account, the native iPhone Safari app, or the actual Userscripts app. The storage adapter test checks the documented API shape with a test implementation. A video element is verified to be hidden; the tests do not assert playback of a real encoded video file.

The user reported successful use of the installed app on their iPhone Safari feed. The fixture suite itself remains separate from that manual report. Read the in-product diagnostic counts for posts detected, descriptions read and posts filtered if a layout is not recognized. No claim of universal or zero-flash spoiler protection is made.
