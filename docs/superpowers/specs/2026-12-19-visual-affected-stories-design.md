# Visual check: capture only affected stories (KAN-168) and store each shot once (KAN-238)

Date: 2026-12-19. Tickets: KAN-168, KAN-238 (epic KAN-151).

## Goal

A PR captures only the stories its change can reach, decided from what each capture actually depends on, never from a git diff. Until that has proved itself, it runs in shadow mode: everything is still captured, and the check lists any capture that changed outside the predicted set. Each staging capture is stored once, keyed by the same footprint, so a PR's base is never missing.

## The footprint of a capture

A capture is one story at one language and width. Its footprint is everything that can change its pixels:

1. **Code**: the compiled hash of every module the story's file reaches, plus every module the preview reaches. A Vite plugin (`scripts/visual/footprintPlugin.ts`, on only when `VISUAL_FOOTPRINT=1`) writes `visual-footprint.json` into the build: per module, the hash of its compiled code and the modules it imports (static and dynamic). Hashes come from each module's own compiled code, so moving modules between chunks changes nothing.
2. **Copy**: the message catalog keys the capture read, with their values. The preview and `.storybook/copy.ts` hand out the catalogs through a recording proxy (on only during a capture), so the capture records `el.PostCard.moreOptions`, or `el.PostCard.*` when code lists a whole namespace. Their import edges to `messages/*.json` are left out of the code part. Any other import of a catalog (a story or a hook importing it directly) counts as code, so every value counts.
3. **CSS**: every rule in the built stylesheets whose selectors all name a class, and one of whose classes is on the captured page. The capture records the class names in its final DOM. Rules are kept in stylesheet order.
4. **Files**: the content of every file the page fetched from the build that isn't a hashed `/assets/` file (public images, `mockServiceWorker.js`, story assets). Hashed assets are already covered by the code and CSS parts. Other hosts (Google Fonts) count by URL.

### Runs everything

Anything the footprint can't account for marks every capture as affected, with the reason in the report:

- the capture code or settings (the base cache key's hash of `capture.ts`, `stories.ts`, `config.ts` and the Playwright version);
- the preview's own code (its module closure, without the catalogs);
- Storybook's runtime files (`sb-preview`, `sb-addons`, `sb-common-assets`, `vite-inject-mocker-entry.js`, `iframe.html` with asset hashes removed);
- any CSS rule not tied to a class: element selectors, `:root` variables, `@font-face`, `@keyframes`, `@property`, layer order;
- a base build without `visual-footprint.json`, or base captures without a trace (anything from before this change).

A capture with no base trace (new story, failed base capture, renamed file) is affected.

### Predicting before capturing

The head's DOM isn't known before the head is captured. The prediction uses the base capture's trace with both builds: a capture is unaffected when its footprint from the base build and the base trace equals its footprint from the head build and the base trace. If the code, copy, CSS and files a capture depended on are all the same, it renders the same DOM again, so the base trace still holds. Shadow mode checks this too: it counts predicted-unaffected captures whose head trace differs from their base trace.

## Shadow mode

- Every share still captures everything. Each share also computes the prediction for its captures (it already has both builds and the base records) and writes it into its share report.
- The joined report says how many captures the prediction would have taken, why everything ran when it did, and every **miss**: a capture that came out changed, new or removed but was predicted unaffected.
- **The count**: the publish job keeps `affected-only.json` in the reports repo. A run with a miss resets it to zero. Otherwise its PR joins the set since the last miss. The count is the number of PRs in that set. The PR comment and the report page show it, out of 10.
- The switch to capturing only affected stories is a later PR, after 10 PRs in a row with no miss, with the owner's yes. After the switch, each staging capture is compared with the PR's approved shots (KAN-168's last point; built with the switch).

## Storing each shot once (KAN-238)

- **Key**: the capture's footprint (with its trace) plus the capture settings key. **Image**: the PNG, stored under the hash of its pixels, once.
- **Writer**: only the `staging` push job (`visual-baseline.yml`). After capturing, it uploads images the store doesn't have yet, then a small per-commit manifest: capture id → footprint key, pixel hash, trace.
- **Readers**: PR jobs read only. A base is built from the base commit's manifest. A capture that manifest lacks is looked up by its predicted footprint in the nearest earlier manifest, and only what's still missing is captured.
- **Where**: needs the owner's choice (below). The Actions cache can't do this: it evicts by age and size, and entries can't be appended to.

| Store | Cost | Reads from PR jobs | Notes |
|---|---|---|---|
| **Cloudflare R2 bucket, public read** (recommended) | Free up to 10 GB stored, no egress fees | Plain HTTPS GETs, no secret | Write key only in the staging job's secrets. Images are already public in the reports. |
| GitHub Actions artifacts | Free for a public repo | API with the job's `actions: read` token | 90-day limit, so old images need re-uploading; many small zips per base. |
| A branch in the reports repo | Free | Git fetch | Grows forever; repos over ~1 GB get slow. |

## Out of scope

- The switch itself (needs 10 clean PRs and the owner's yes).
- Fewer shots per story (not chosen).
