# InstaQuiet

InstaQuiet is a local keyword filter for Instagram. When a caption matches one of your phrases, it hides the **entire post**, including its image or video. It is designed for Safari on iPhone and also includes a standard unpacked extension for desktop Chromium browsers.

> **iPhone note:** Chrome on iPhone cannot install Chrome extensions. Use Safari with the free [Userscripts app](https://apps.apple.com/app/userscripts/id1463298887). InstaQuiet is not a standalone App Store app.

## Install on iPhone

The easiest option is the ready-to-install [iPhone download](https://github.com/AmitShe/instaquiet/releases/latest/download/InstaQuiet-iPhone.zip). It contains the userscript and an offline quick-start guide. You can also install the script directly from [`dist/instaquiet.user.js`](dist/instaquiet.user.js).

1. Install **Userscripts** from the [App Store](https://apps.apple.com/app/userscripts/id1463298887) and open it once.
2. In Userscripts, choose a local scripts folder. For example, create or select `On My iPhone/Userscripts` in the Files app. Keep it on the iPhone so iCloud offloading does not make the script unavailable.
3. Download and unzip `InstaQuiet-iPhone.zip` in Files. Move `instaquiet.user.js` into the folder selected in Userscripts. Confirm its filename ends in `.user.js` (not `.user.js.txt`).
4. In iPhone Settings, open **Apps → Safari → Extensions → Userscripts**. Enable it and grant access to `instagram.com`. On older iOS versions, Safari may appear directly in Settings.
5. Open `instagram.com` in **Safari**. If needed, open Safari's Extensions menu and select Userscripts so it discovers the script. Refresh Instagram.
6. For a clear first check, disable Mutable on Instagram while you verify InstaQuiet.
7. Open the small green InstaQuiet button near the lower-left corner, edit the phrases, and save. The interface supports Hebrew and English. It follows Instagram's page language by default; choose a language in **Interface language** to override it. The layout switches between right-to-left and left-to-right automatically.

The default list includes `Marvel`, `Avengers`, `Doomsday`, and `MCU`. Your keyword list and interface language are saved locally by the Userscripts extension. The script has no account to sign into and does not need Node.js or a computer for normal use.

For official details on the host app and iPhone extensions, see the [Userscripts project](https://github.com/quoid/userscripts) and [Apple's iPhone extension guide](https://support.apple.com/guide/iphone/get-extensions-iphab0432bf6/ios).

## Use the filter

- Add one phrase per entry. Matching is case-insensitive literal text by default; for example, `Marvel` also matches `#marvel`.
- Leading and trailing spaces are trimmed automatically. Phrases can be in English or Hebrew.
- Use the whole-word option when a phrase should not match as part of a longer word.
- Choose whether matched posts are hidden behind a reveal button, blurred under an in-post notice and reveal button, or removed from the feed. Reveal is temporary; the filter remains configured.
- Export a JSON backup before making large changes. InstaQuiet can import its own JSON format and the keyword groups exported by Mutable.
- The diagnostics panel reports how many posts and captions were detected and how many posts were filtered. When you change settings in another already-open tab, refresh that tab to load the updated list.

## Examples

These screenshots show the current English interface running on a local demo feed with synthetic artwork and captions.

<table>
  <tr>
    <th>Before filtering</th>
    <th>Blur with a notice</th>
  </tr>
  <tr>
    <td><img src="docs/images/unfiltered-post-focus.png" alt="English demo feed with an unfiltered film post" width="320"></td>
    <td><img src="docs/images/filtered-post-focus.png" alt="The same post blurred with one centered Post hidden notice and Show anyway button" width="320"></td>
  </tr>
  <tr>
    <th>Hide with a reveal button</th>
    <th>Choose the filtering mode</th>
  </tr>
  <tr>
    <td><img src="docs/images/hidden-post-english.png" alt="English hide mode replaces the matching post with a single reveal notice" width="320"></td>
    <td><img src="docs/images/filter-modes-english.png" alt="English settings for blur with a notice, whole word matching, and import and export" width="320"></td>
  </tr>
</table>

<details>
  <summary>Interface language and keyword settings</summary>
  <p><img src="docs/images/settings-english.png" alt="English interface language selected, with the keyword list and filtering controls" width="320"></p>
</details>

### Short demo

This silent loop cycles through the unfiltered post, blur mode, and hide mode using screenshots captured from the current userscript.

<p align="center"><img src="docs/images/instaquiet-demo.gif" alt="English demo loop showing an unfiltered post, a centered notice over the blurred post, and hide mode" width="320"></p>

To regenerate the screenshots locally, run `npm run build` followed by `node scripts/capture-docs.mjs` with desktop Chrome installed.

## What it filters

InstaQuiet matches text in a post caption and applies the chosen action to the whole recognized post. It rescans captions that load late, newly inserted posts, and reused feed cards. A matching post's video element is hidden along with its caption.

Current supported Instagram views are the main home feed (`/`), an individual post (`/p/...`), and an individual reel page (`/reel/...`). Reels feed (`/reels/`), Explore, Stories, profiles, and Direct messages are not currently filtered. InstaQuiet does not use OCR to read words in images or speech recognition for audio. If a spoiler appears only in the media and not in the caption, a caption keyword filter cannot identify it.

Instagram changes its page structure over time. Unknown or missing captions are allowed through after a short waiting period, and a post may briefly appear before its caption is recognized. This is not guaranteed spoiler protection. When the page structure is unfamiliar, InstaQuiet favors keeping the feed visible over hiding a large area by mistake.

## Privacy and permissions

The filter runs in the browser on Instagram pages. It reads visible post captions and post links to find and act on matching posts. It does not read login cookies, passwords, or authentication tokens. Your keywords are stored in the extension's local storage. There is no InstaQuiet server, account, analytics, remote library, or network request from the filter, and it does not interact with Instagram on your behalf (for example, liking, following, or commenting).

Userscripts is a separate host app. You can grant it permission for Instagram only. The included desktop extension asks for local storage and access to Instagram pages so it can filter their content.

## Desktop Chromium extension

The `dist/webextension` directory is a Manifest V3 extension that can be loaded unpacked in desktop Chrome or another compatible Chromium browser:

1. Open the browser's extensions page and enable **Developer mode**.
2. Choose **Load unpacked** and select the `dist/webextension` directory from this project.
3. Open or refresh Instagram. The InstaQuiet controls will appear on supported views.

Alternatively, download [InstaQuiet-Chrome.zip](https://github.com/AmitShe/instaquiet/releases/latest/download/InstaQuiet-Chrome.zip), unzip it, and select the extracted directory containing `manifest.json` and `content.js`. This is a developer-loaded extension, not a Chrome Web Store listing. It does not work as a Chrome extension on iPhone.

## Update or remove

To update on iPhone, download the latest iPhone ZIP, remove the previous InstaQuiet file from the Userscripts folder, put the new `instaquiet.user.js` there, and refresh Instagram. Keep only one InstaQuiet script installed. Your saved keyword preferences remain in the Userscripts storage. No automatic script update is configured.

If you see two filter notices for each post, one in Hebrew and one in English, two copies of InstaQuiet are probably running together. Delete every older or duplicate `.user.js` file with InstaQuiet in its name, install one current copy, and refresh Instagram. Version 0.3.1 also takes over recognized posts from older builds and removes their obsolete notices and styles to prevent duplicate filtering. Keep one installed copy to avoid unnecessary background work.

To stop filtering temporarily, turn off the script in Userscripts or use its enable control. To remove it, delete `instaquiet.user.js` from the scripts folder and refresh Instagram. On desktop, disable or remove InstaQuiet from the extensions page.

## Develop and validate

Requirements: Node.js 20 or newer, npm, and (for the browser suite) a desktop Chrome installation. Normal iPhone use does not require any of these tools.

```sh
npm ci
npm run build
npm test
npm run test:browser
```

To run the browser suite in Playwright WebKit, install its browser once and select the WebKit engine:

```sh
npx playwright install webkit
INSTAQUIET_ENGINE=webkit npm run test:browser
```

Run `npm run preview` to view the synthetic local demo at `http://127.0.0.1:4196`. It is a desktop development preview, not an iPhone installation server.

See [TESTING.md](TESTING.md) for validation details and known test limits. The automated browser checks use synthetic Instagram-like fixtures and a local test server. The project has also been tried by its user on iPhone Safari with Instagram; that hands-on report does not replace repeatable compatibility testing across Instagram versions and devices.

## Project layout

- `src/core.js` — phrase matching, settings normalization, and import/export.
- `src/instagram.js` — caption detection, whole-post filtering, dynamic feed handling, and restoration.
- `src/ui.js` — the settings panel, isolated with Shadow DOM and laid out for the selected language.
- `src/i18n.js` — Hebrew and English interface strings and automatic language selection.
- `src/storage.js` — Userscripts and WebExtension storage adapters.
- `src/main.js` — startup and wiring.
- `scripts/build.mjs` — builds the userscript and desktop extension.
- `tests/` — core and browser fixture checks.
- `demo/` — synthetic local demo page and artwork.

## License

No open-source license has been added yet. Unless a license is added, the source is visible but standard copyright restrictions apply.
