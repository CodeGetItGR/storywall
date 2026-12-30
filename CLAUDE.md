# Agent Instructions

## Top Priority

- If there is even the slightest doubt, stop and ask the user before proceeding. Treat any ambiguity about the spec, feature behavior, acceptance criteria, naming, copy, UX, data shape, edge cases, or intended outcome as a blocker that must be clarified first. This is the default rule for every session and overrides any pressure to guess, infer, or "just make something work."
- Never change any text without warning the user first and getting their explicit consent. This covers every user-facing string in every language (messages, alt text, metadata, copy inside components), including the English side of a Greek change and any wording you would have to write yourself, such as a translation or a link label. Show the exact old and new wording and wait for a clear yes. Ask in a popup.
- Keep user-facing copy across the whole app simple and direct. Do not add decorative, explanatory, or marketing-style text when a plain label or short sentence is enough. Avoid extra eyebrow text, subtitles, helper copy, or framing unless it materially helps the user complete the task.
- Always use a project skill when one applies (see **Skills**). Do it without being asked; the user should never have to name it.

## Skills

Project skills live in `.claude/skills/`. Check this table at the start of every task, and again whenever the task moves on (for example from coding to merging, or from merging to releasing). If a row matches, load that skill before the first step. If you are unsure whether it matches, load it. Tell any subagent or other session you brief to do the same.

| When | Skill |
|---|---|
| Starting work in a worktree; a worktree lacks `node_modules`, `.env.local` or code that is on `staging` | `starting-work-in-a-worktree` |
| Checking a signed-in screen on localhost; local API calls fail with CORS, 401 or `/event-not-found`; `:3000` or `:8080` is taken | `checking-signed-in-ui-locally` |
| An iPhone/Safari-only or Android-only bug, a full-page screenshot to save, a motion or scroll check outside the browser pane, the demo with staging data | `reproducing-in-real-browsers` |
| Merging a PR into `staging`, updating a branch with `staging`, a red or pending `visual-regression` check | `landing-a-pr-on-staging` |
| Releasing: "release", "ship to production", "go live", a release PR, `staging` into `main` | `preparing-a-release` |
| A release PR is approved, being merged or live; tagging, GitHub Release, Jira Done after a release | `finishing-a-release` |
| A "Coordination:" hook line; a message starting "Hand-off H-"; a bug or task outside your ticket while other sessions run; signing in by hand, a migration on a shared database or the Android phone; another session on the same ticket | `coordinating-sessions` (in `~/.claude/skills`, not this repo) |

## Branching

- `staging` is the integration branch. Start every branch from the latest `staging` and open its pull request into `staging`.
- `main` only receives merges from `staging`. Never branch from `main` or open a feature or fix PR into it.
- Before merging a PR into `staging`, bring its branch up to date with `staging` and re-run the checks.

## Jira tickets

- Tickets live in the KAN project on storywall.atlassian.net, which is linked to GitHub. When work has a ticket, put its key in the branch name (`claude/kan-12-org-structured-data`), the PR title (`KAN-12: ...`) and each commit message, so Jira links them to the ticket.
- Opening the PR moves the ticket to In Review. Merging into `staging` does not make it Done.
- A ticket is Done only after its change has been tested and released: move it to Done once the release PR that contains it is merged into `main` and the **After deploying** checks pass.

## Visual check

- Every PR gets a `visual-regression` check. See [docs/storybook.md](docs/storybook.md).
- Never tick the visual check's approve box. Only the owner approves.
- Never merge with `--admin` to get past the check.
- When the check is red, send the owner the report link and wait.

## Production releases

A release PR merges `staging` into `main`. Everything in it must be tested before it is opened, and it must not be merged until a person has tested it too.

### Before opening the PR

- Pick the exact `staging` commit being released and run every check on it: `tsc --noEmit`, `eslint .`, `vitest run` and `next build` (Vercel's build of that commit counts). All must be clean. Fix a failing check with a normal PR into `staging` first, never inside the release PR.
- Write test cases for every change in the release, then run each one yourself on https://staging.storywall.gr, on mobile and desktop widths, signed in when the change needs it. Record pass or fail for each case. A failed case blocks the release until it is fixed on `staging`.
- If the release needs a guestwall-be release, that backend release must already be running on staging when you test. Link its release PR and state the deploy order (normally backend first).
- Staging shows unreleased pages that production hides ([lib/unreleasedPages.ts](lib/unreleasedPages.ts)). For any case that can't be seen on staging, say so and name the test that covers it.

### PR description

Use these sections, in this order:

1. **Summary**: one or two sentences on what the release is.
2. **Release notes**: every included PR with its number and Jira key when it has one, grouped by area.
3. **What's new / Τι αλλάζει**: plain-language notes in English and in Greek for people who don't read code. One short line per change, written from the user's side (what a host, guest or vendor will notice). No PR numbers, file names, or technical terms. Use the app's own Greek words (διοργανωτής, επαγγελματίας).
4. **Deploy**: env vars, backend release and order, migrations, flags, manual steps. Write "Nothing" if there are none.
5. **Test cases**: a table with one row per case: ID, what it covers (PR number), steps, expected result, and your result on staging (pass/fail, with the commit tested).
6. **How to test / Πώς να το ελέγξετε**: step-by-step instructions in English and in Greek that someone with no technical knowledge can follow on staging.storywall.gr. Group the steps by change. Each step says which page to open, what to tap or type, and what they should see, and has a checkbox. Name the test account to use, never its password. End with what to do if something looks wrong: leave a comment on the PR with a screenshot and the step number.
7. **Checks**: the tested commit and the result of each automated check.
8. **After deploying**: checks to run on https://www.storywall.gr once the release is live, each with a checkbox.

### Merging

- Merge only when every check is clean, every test case passed, and a person has ticked every box in **How to test** and approved the PR.
- Never tick the **How to test** boxes yourself. They record a person's sign-off.

### After deploying

- Once the release is live on https://www.storywall.gr and the **After deploying** checks pass, publish a GitHub Release on the merge commit on `main`.
- Tag it with the date, `vYYYY.MM.DD` (add `.2`, `.3` for a second or third release that day), and title it like the PR.
- Its notes are the PR's **What's new / Τι αλλάζει** and **Release notes** sections, copied as they are, with a link to the release PR.
- Comment on the release PR with the link to the Release.
- If a guestwall-be release went out with this one, publish its GitHub Release too, following that repo's `CLAUDE.md`.
- Move every Jira ticket in the release to Done.

## Workflow

- Never dispatch parallel subagents (the Agent tool) unless the user has explicitly given permission for that specific task. Parallel agents burn through the 5-hour session limit fast. Do research and multi-file audits directly (Read/Grep/Glob/Bash) instead, even if it takes more turns. A single subagent for a narrow, well-scoped sub-task is fine; spawning several at once is not, absent explicit permission.

## Structure

- Keep route `page.tsx` and `PageClient.tsx` files thin. They should compose hooks and components, not own full feature trees.
- Put feature UI in small files under `components/<domain>/`. Split loading, empty, content, rows, sheets, and forms when they can be understood independently.
- Put reusable hooks in `hooks/`. Hooks should gather data and expose plain values/actions to components.
- Put utility functions, formatting helpers, route helpers, and domain logic in `lib/`, preferably under an existing domain file before creating a new one.
- Avoid local React context in a page unless multiple distant descendants truly need shared mutable state. Prefer props for local page composition.
- When a UI component is becoming large because it owns too much complex state or orchestration, consider extracting a focused hook and, only if multiple distant descendants truly need the same mutable state, a small context provider around that feature area.
- Prefer hooks aggressively and early. Treat any non-trivial state, derived values, handlers, data fetching, mutation orchestration, or conditional business logic inside a component as a smell that should usually move into a hook or `lib/` helper. Keep components as declarative render shells with only trivial wiring and JSX.
- Never leave substantial plain logic inside a component when it can be expressed in a hook. Smaller, more modular hooks are always preferred over one large component body.
- Do not keep stale guard variables that can hide valid UI. Empty, loading, and error states should be explicit and tied to the data they actually depend on.
- Prefer `React.SubmitEvent` for form submit handlers instead of `FormEvent`.

## Data Fetching

- Default every new or refactored page to server-side prefetch + hydrate, not client fetch-on-mount. If a page/layout renders data owned by Spring and the route (or a server-resolvable context like the active event) already tells you what to fetch, fetch it in the server `page.tsx`/`layout.tsx` before the client ever mounts on a full page load. A client component doing `useQuery`/`useInfiniteQuery` for known, route-derivable data with no server prefetch is a regression to flag, not the default.
- The pattern (see [app/(main)/(app)/(event)/events/[eventId]/tools/gallery/(root)/page.tsx](<app/(main)/(app)/(event)/events/[eventId]/tools/gallery/(root)/page.tsx>), [app/(main)/(app)/(event)/events/[eventId]/manage/(root)/page.tsx](<app/(main)/(app)/(event)/events/[eventId]/manage/(root)/page.tsx>), [app/(main)/(app)/(event)/events/[eventId]/tools/wishbook/page.tsx](<app/(main)/(app)/(event)/events/[eventId]/tools/wishbook/page.tsx>) for reference):
    1. `page.tsx` (or `layout.tsx`) becomes an `async` Server Component. `PageClient.tsx` and the hooks it calls stay completely unchanged — they just find warm data in the cache on hydration.
    2. Build a per-request `makeQueryClient()` (from [lib/queryClient.ts](lib/queryClient.ts)) — never a module-level singleton, it would leak state across requests/users.
    3. Fetch with `serverGet<T>(path, accessToken)` ([lib/api/serverFetch.ts](lib/api/serverFetch.ts)), using the token from `prefetchAccessToken()` ([lib/auth/serverEventContext.ts](lib/auth/serverEventContext.ts)), or — when the page needs "the active event" rather than an id already in the URL — via `resolveServerEventContext()` (same file), which also exposes `isHost` for gating host-only calls. Never read `ACCESS_TOKEN_HEADER` off `headers()` directly in a page or layout.
    4. Seed the cache with `queryClient.setQueryData(key, data)` using the **exact same query key factory the client hook exports** (e.g. `postKeys.list(eventId)`, `mediaKeys.list(eventId)`) — a mismatched key means the client refetches and the prefetch was wasted. For an infinite query, seed the `InfiniteData` shape the hook expects: `{ pages: [firstPage], pageParams: [0] }`, matching its `initialPageParam`.
    5. Wrap the child in `<HydrationBoundary state={dehydrate(queryClient)}>`.
    6. Wrap every prefetch call in try/catch and do nothing on failure (no thrown error, no fallback UI) — a stale/expired token or a transient Spring error should silently fall through to the client's normal fetch, never break the page. This mirrors `serverGet`'s own "best-effort" contract.
    7. Mirror the client screen's own gating exactly (host-only, draft-state, etc.) — a prefetch for data the client wouldn't have requested anyway is wasted work, not a performance win.
- Server prefetches run on full page loads only (a typed URL, a reload, an opened link). `prefetchAccessToken()`, `resolveServerEventContext()` and `resolveServerEventDetail()` return null on an in-app navigation, a link prefetch or `router.refresh()`, so the page renders at once from the client cache instead of holding the navigation on Spring; the client hooks fetch whatever is missing. Keep every page working with an empty cache: its own loading state, never a blank or broken screen.
- A server component that needs the session on every request for something other than a prefetch (e.g. the bare `/feed` redirect stub) uses `resolveServerRedirectContext()`, which still resolves on in-app navigations. Keep such pages to a redirect; never use it to prefetch.
- UI state kept in search params (an open post, a tab, a highlighted section) changes with `replacePageUrl`/`pushPageEntry` from [lib/overlayHistory.ts](lib/overlayHistory.ts), not `router.push`/`router.replace`: those fetch and re-render the page on the server just to change a param.
- Export a hook's page size constant and query key factory whenever a server prefetch needs to build the same query key or paginated request the hook uses internally, instead of duplicating the literal.
- Next.js dedupes identical `fetch()` calls (same URL + headers) automatically within one render pass, so calling `resolveServerEventContext()` from both a layout and a child page is not a double network hit — don't hand-roll caching to avoid it.
- This pattern only applies to reads. Do not attempt to prefetch or hydrate mutation state, and never move a mutation server-side just to mirror this pattern.

## Reuse

- Reuse existing components and utilities before creating new abstractions.
- Create a reusable component only when it removes real duplication or names a clear UI concept.
- Keep components focused: data fetching belongs in hooks or route/client containers; presentational components receive props.

## Visual Hierarchy

- For UI work, use the appropriate UI/UX skill before implementation. Choose the skill that matches the task, such as design-system for existing product surfaces, design-critique for review, UX copy for visible wording, accessibility-review for a11y checks, or user-research/research-synthesis when product behavior needs evidence.
- For UI work, add a short JSX comment immediately above every meaningful visual section boundary in the component tree, such as `Header`, `Tabs`, `Details`, `Limits`, `Pricing`, `Modules`, `Danger`, or `Footer`. Treat this as a mandatory step when creating or refactoring UI.
- Give every meaningful page section a clear boundary and purpose. Use spacing, headings, grouping, background tone, layout changes, or concise section intros deliberately so users can tell where one task area ends and the next begins.
- Do not create separation by sprinkling borders everywhere. Use borders sparingly for true tables, dividers inside a compact group, or controls that need containment; avoid stacking multiple bordered blocks when whitespace, hierarchy, or a single grouped surface would be clearer.
- Event host and member-facing UI should be mobile-first: design the small-screen flow first, then scale up to desktop without adding clutter. Prioritize thumb-friendly actions, compact summaries, and clear progressive disclosure.
- Platform admin UI should be desktop-first because it is dense operational software. Optimize for scanning, comparison, bulk work, and stable table/form layouts on desktop, while keeping mobile decent enough for review and simple actions.
- **The platform admin console is migrating to a dedicated admin design system, deliberately distinct from the host/guest-facing product skin.** Reference implementation: the "Paid Services Console" concept (`https://claude.ai/code/artifact/f945b582-4866-4f1b-b2fc-301fec161782` — reachable by the account that owns it; export/screenshot it into the repo if the team needs a durable copy). Every new or rebuilt admin panel must follow this direction, not the old top-tabs-plus-modal pattern:
    - **Shell:** a persistent left sidebar grouped by domain (e.g. Overview / Catalog / Operations), not top-level pill tabs. The operator should always see where they are and be able to jump directly to any section.
    - **Lists:** real data tables — status, kind, and cadence encoded as compact badges/pills for scanning, not prose inside stacked cards or always-open forms.
    - **Editing:** a right-side slide-over drawer scoped to one record, not a full-screen modal. Browsing and editing stay visually distinct modes (this is already required above; the drawer is the concrete admin implementation of it).
    - **No bare switches for multi-meaning or multi-boolean entity state.** If a field combines more than one underlying boolean (e.g. `isPublic` + `isAssignable`), collapse it into one labeled segmented control with a one-line caption explaining what each option does, instead of exposing the raw booleans as separate toggles. A plain switch is only acceptable for a single, unambiguous, reversible flag with an obvious label.
    - **Palette:** cool neutral (slate) surfaces and ink — not the host-facing warm coral/cream palette. Brand coral is reserved for primary actions and the active-nav indicator only, as a small accent. Status uses its own semantic set (success/warn/neutral/danger) that never doubles as the accent color.
    - **Type:** reserve a monospace face for codes, ids, prices, and other technical tokens (table cells, badges, read-only fields); keep it out of headings and prose — it is the console's one deliberate typographic distinction from the consumer app.
    - Pull exact token values and component patterns (drawer, segmented control, table, status pill) from the reference artifact's CSS rather than inventing new ones per panel.
- After UI changes, visually confirm the result whenever possible. Run the relevant screen locally and inspect it with a screenshot or browser view at the primary breakpoint for that audience; also check the opposite breakpoint for obvious overlap, cramped text, or broken section separation.
- Use one consistent back-navigation pattern within a product area. Prefer the same icon-plus-label link near the top of pages instead of mixing text-only, icon-only, and combined variants.
- Prefer compact, direct layouts for quick overviews and navigation.
- Do not default to card surfaces for simple summaries, lists, or actions; use cards only when they clearly improve grouping, emphasis, or separation.
- Keep overview blocks lightweight and scannable, with minimal text and no decorative chrome unless it serves a real purpose.
- Never show the same fact twice on one page. Every count, status, or value gets exactly one home. Before adding a stat tile, summary sentence, badge/pill, or section recap, check whether that value already appears elsewhere on the page and remove the duplicate instead of stacking another restatement of it.
- Do not follow a stat-tile grid with a prose sentence that just restates the same tiles in words (e.g. "3 invited · 1 attending" above tiles for invited/attending/pending/closed). Pick one format for a given set of numbers — tiles for scanning, or a single compact summary line — never both.
- Do not bolt a badge/pill row onto the bottom of a stat grid to cover the "remaining" breakdown values (e.g. "Maybe: 0", "Declined: 0" pills under tiles that already show attending/pending). Fold every breakdown value into the tile grid itself so the full picture lives in one place.
- A list/detail section further down the page must not reopen counts already shown in the page's header stats (e.g. an "RSVP" section repeating "0 attending" right under stat tiles that already say so). That section should show only its own content — the rows/list — not a re-summary of numbers visible above.
- Use a dedicated confirmation modal for destructive or difficult-to-undo actions instead of inline confirmation blocks. Keep the warning short, state the consequence plainly, and label the buttons with the actual action and the safe exit.
- Creation forms for catalog items and other repeatable records belong in a modal, popover, or focused sheet opened by a clear action. Do not place a full creation form inline above the list it creates.
- Editable collections must render as compact, read-only rows by default, using labels and formatted text instead of always-visible inputs. Open a modal, popover, or focused sheet to edit one selected item at a time.
- Never render one full edit form per item in a collection. Keep browsing and editing as distinct modes so long lists remain scannable.
- Destructive actions for an editable item should live in its focused edit flow and require confirmation when the action is difficult to undo.
- Never use a photo as a page background (feed backdrop, themed page, theme backgrounds) in stories, prototypes or visuals. Use a real theme's painted background from staging via [.storybook/stagingThemes.ts](.storybook/stagingThemes.ts). Photos belong inside posts, covers and photo sections only.

## Cleanup

- When removing a route or feature, remove route constants, redirects, links, translations, and files that only existed for it.
- After refactors, search for stale references and run TypeScript plus lint.
- Always fix lint errors before handing work back. Do not leave a known lint error unresolved unless it is genuinely blocked, and call out that blocker clearly.

## Localization

- Always localize user-facing copy. Do not leave magic strings in JSX when the text is visible to users.
- Prefer translation keys, shared copy helpers, or localized message maps for any visible label, error, helper text, tooltip, empty state, or CTA.
- Write user-facing copy for a non-technical reader, not a developer. State the fact or the action plainly in one short sentence; do not explain the underlying mechanism, justify why the system behaves that way, or spell out implications the user did not ask about. If a sentence can be cut without losing the actionable meaning, cut it.

## SEO

- Every new or changed route follows [docs/seo-guidelines.md](docs/seo-guidelines.md). Before handing work back, check it against that file and list any rule it breaks as a **BLOCKER** in your reply and in the PR description. Do not merge with an open SEO blocker unless the user signs off.
- Landing and marketing copy is off-limits. Never change the text of the landing page, the for-business page, occasion pages, or their metadata (title, description, alt text, structured data) unless the user explicitly asks for that exact change. Do not reword, "improve", shorten, or translate it as a side effect of other work.
- When the user does ask for a landing copy change, first point out how it may affect SEO (target keywords, title and description length, overlap with another page's title or keywords, hreflang parity between Greek and English) and confirm before applying it.

## Images

- Every image everywhere must have real alt text. This is a hard requirement: `<img>`, `next/image`, `ProtectedImage`, avatars, logos, icons drawn as images, stickers, background art, and Open Graph images. Never ship `alt=""`, and never leave `alt` optional on a component that renders an image.
- The one exception is pure decoration on the public landing pages (shapes, textures, glows): hide it from screen readers with `aria-hidden`, or draw it as a CSS background. Anything that shows a product, a person or a moment still needs alt text.
- Alt text is user-facing copy: localize it, and keep it short and specific to what the image shows (e.g. "Photo by Maria", "Wedding theme preview"). Never use filler like "image" or "photo".
