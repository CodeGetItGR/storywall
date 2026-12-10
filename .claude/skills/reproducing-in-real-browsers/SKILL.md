---
name: reproducing-in-real-browsers
description: Use when a storywall bug happens only on iPhone/Safari or only on Android; when a full-page screenshot must be saved to a file; when checking motion, scroll or animation outside the browser pane (a hidden pane runs no animation frames); or when checking the demo with staging's data.
---

# Reproducing in real browsers

The browser pane has limits:
- it is Chromium;
- it saves only viewport screenshots;
- it can't run the demo's mock worker;
- it runs no `requestAnimationFrame` while hidden.

The scripts in `.claude/skills/reproducing-in-real-browsers/scripts/` use the repo's `playwright-core` and the browsers already installed, so nothing gets downloaded. The commands below are written for the Bash tool (Git Bash). In PowerShell, set variables with `$env:NAME = '...'` first.

## Pick the tool

| Need | Tool |
|---|---|
| A full-page PNG to keep or send | `node <scripts>/fullpage-shot.mjs <url> --width 390 --scale 2 --out <file>`, then again with `--width 1280`. It keeps the viewport 900px high and captures past it, because a page-tall viewport stretches every `100svh` hero. The scratchpad gets cleared, so save the file where the user asked. |
| Safari's engine | `node <scripts>/engine-check.mjs <url>`. That's WebKit with an iPhone 13 profile. Add `--eval "<js>"` to read values, `--out <file>` for a screenshot (`--full` for the whole page). |
| A signed-in page in WebKit or Chrome | Add `--login alice@test.local` (localhost only). It signs in with the seed password read from the backend's `DevDataSeeder.java` and never prints it. It needs a running local backend: see `checking-signed-in-ui-locally`. |
| Motion or scroll-linked animation | `engine-check.mjs <url> --engine chrome --sample "<selector>" --steps 12 --step 100` prints the element's transform, opacity and top at each scroll step. It finds inner scrollers too. Add `--video <dir>` for a `.webm` to watch or send. |
| Real gestures (pinch, fling, collapsing toolbar) | The user's Android phone, below |

WebKit is Safari's engine, not iOS:
- **It catches** CSS, layout and JS engine differences, e.g. `svh`, `pointer: coarse`, date parsing and `:has`.
- **It misses** pinch zoom, the collapsing toolbar, momentum scrolling and the keyboard.
  - For those, use the Android phone for the gesture code paths shared with Chrome.
  - The final word is the user's own iPhone on staging.
- Always say which engine you used. "WebKit on Windows" is not "tested on iPhone".
- If `%LOCALAPPDATA%\ms-playwright\webkit-<rev>` doesn't match the `webkit` revision in `node_modules/playwright-core/browsers.json`, ask before running `npx playwright-core install webkit`, because that's a download.

## A local page

- Run the dev server from your worktree, in the background: `npx next dev --webpack -p 3101`. Check the port with `port-owner.mjs` first, and wait until `curl http://localhost:3101/` answers. Signed-in pages need `checking-signed-in-ui-locally`.
- The first visit compiles, and its screenshot may show "Compiling…". Run it again on the warm server, or raise `--wait`.
- After switching file versions, check that the served CSS has your new rule before trusting a run. The dev server has served a stale `globals.css` before.
- A 401 from the session check on a signed-out page is normal.
- The demo is no stand-in for app-shell bugs such as body height or pinch zoom. Its `DemoShell` sets its own `h-dvh`, and the real app depends on the body height.

## The demo with staging's data

1. **Shim:** staging's API answers 403 to localhost origins.
   `node .claude/skills/checking-signed-in-ui-locally/scripts/cors-shim.mjs --listen 8091 --target https://api.staging.storywall.gr --origin https://staging.storywall.gr --allow http://localhost:3101`
2. **Dev server:** without the image hosts, pages answer 500 on `next/image`.
   `NEXT_PUBLIC_API_BASE_URL=http://localhost:8091 MEDIA_IMAGE_HOSTS=r2.cloudflarestorage.com,storywall.gr npx next dev --webpack -p 3101`
3. **Open it:**
   `node <scripts>/engine-check.mjs http://localhost:3101/demo/wedding/feed --engine chrome --wait-sw --wait 15000 --out <file>`
   - Only WEDDING has a staging snapshot; the other types return 404 (checked 2026-12-01).
   - `[demo] Blocked GET …` lines are endpoints the demo doesn't mock.

## Android phone (recipe from 2026-11-07, not yet run with this skill)

1. **Connect:** adb is at `%LOCALAPPDATA%\Android\Sdk\platform-tools`. Run `adb devices`; if no phone shows, ask the user to plug it in and allow USB debugging. Claim the phone first with `coord claim device android-phone --why "..."` (see `coordinating-sessions`), and release it after step 6.
2. **Ports:** `adb reverse tcp:3101 tcp:3101`. Do the same for the port in your `NEXT_PUBLIC_API_BASE_URL`: 8091 for the shim, the isolated stack's API port, or 8080.
3. **DevTools:**
   - Chrome's socket is `chrome_devtools_remote_<pid>`, not the plain one. Find it with `adb shell cat /proc/net/unix | grep devtools_remote`.
   - Forward it with `adb forward tcp:9335 localabstract:chrome_devtools_remote_<pid>`. `fullpage-shot.mjs` uses 9333.
   - Connect with playwright-core's `chromium.connectOverCDP('http://localhost:9335')`.
4. **Gestures:** use CDP `Input.synthesizePinchGesture` and `Input.synthesizeScrollGesture`. Chrome keeps the zoom across reloads, so reset it to 1x first.
5. **Screenshots:** capture only the tab, with CDP `Page.captureScreenshot`. **Never `adb screencap`:** it once captured the user's notification shade with personal messages.
6. **Afterwards:** `adb reverse --remove-all` and `adb forward --remove-all`.

## Clean up

- Stop the dev server and shim, then run `port-owner.mjs 3101 8091`: stopping the task can leave Next running. Check that the parent command line is in your worktree, then end both processes.
- `git checkout -- AGENTS.md`.

## Common mistakes

| Mistake | Instead |
|---|---|
| Setting the viewport to the page height for a full shot | `fullpage-shot.mjs` |
| Reporting a WebKit run as "works on iPhone" | Say "WebKit"; the iPhone check is the user's |
| Judging animation in the browser pane | `engine-check.mjs --sample` |
| `adb screencap` | Capture the tab over CDP |
| Downloading a browser without asking | Use the installed one; ask if the revision differs |
| Leaving Next on :3101 after stopping the task | `port-owner.mjs`, then end your own processes |
