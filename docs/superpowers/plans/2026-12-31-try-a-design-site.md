# Try a design without an account: site implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a visitor without an account opens a design in today's editor, and creates an account and pays only when they press Publish.

**Architecture:** the editor and the setup guide stay the same screens. They get a stand-in event built from the visitor's trial, and one optional `EventWriter` that sends every save to the trial. Without a writer every host and admin screen runs today's code. Publish opens today's create wizard with the trial, and `POST /api/events` moves the trial onto the event in one step.

**Tech stack:** Next.js 16 App Router, TanStack Query, zustand, next-intl, Tailwind 4, vitest, Storybook.

**Spec (approved 2026-12-31):** `docs/superpowers/specs/2026-12-31-try-a-design-without-account-design.md`. **Server contracts:** `C:/Users/User/IdeaProjects/esm-try-design/docs/superpowers/plans/2026-12-31-try-a-design-server.md`, and once it exists `docs/fe-guides/invitation-trials.md` in the same folder, which wins where they differ.

## Rules for every task

- Test first: write the test, see it fail for the right reason, write the least code, see it pass.
- **Texts:** only the words in the spec's section 7, exactly, in `messages/el.json` and `messages/en.json`. Change no existing text. A text that is missing there: stop and report it.
- The repo's `CLAUDE.md` holds: thin pages, logic in hooks, small components, a short JSX comment above each section, real alt text, `cn()` for class lists, Tailwind or framer-motion only (nothing in `landing.css`), `visual-*` story tags on each story itself, `docs/seo-guidelines.md`.
- Never log or track a key, id, slug, name or typed text.
- Run only the tests you touch, `npx vitest run <files> --maxWorkers=2`, then `npx tsc --noEmit` and `npx eslint <files>` before each commit. Discard changes to `lib/__snapshots__/themeFeedBaseline.test.ts.snap` and `AGENTS.md`.
- Commit each task locally, files staged by name. Never push.

---

### Task F: The shared base

**Files:**
- Create: `lib/invitationTrial/types.ts`, `api.ts`, `keys.ts`, `details.ts`, `standInEvent.ts` and their tests; `lib/tryDesignRelease.ts`
- Modify: `lib/api/endpoints.ts`, `lib/api/errors.ts`, the API error messages, `lib/api/types.ts`, `lib/routes.ts`, `proxy.ts`, `app/robots.ts`, `messages/*.json`, `i18n/publicMessages.ts` if the messages need it

```ts
// lib/invitationTrial/types.ts — the server's answers, field by field
export type TrialReception = { title: string | null; startAt: string | null; locationName: string | null; locationAddress: string | null; mapsUrl: string | null };
export type TrialDetails = {
    title: string | null; description: string | null; startAt: string | null; endAt: string | null; timezone: string | null;
    locationName: string | null; locationAddress: string | null; mapsUrl: string | null; rsvpDeadline: string | null;
    coverImageId: string | null; reception: TrialReception | null; giftAccount: EventGiftAccountRequestDto | null;
    setupMark: SetupMarker | null;
};
export type InvitationTrialDto = {
    id: string; token: string | null; eventId: string | null; eventType: EventTypeConvention; revision: number; expiresAt: string;
    owned: boolean; uploadsAccepted: boolean; themeSlug: string; document: unknown; design: unknown; pageTone: unknown; slotTones: unknown;
    imageUrls: Record<string, string>; details: TrialDetails; coverUrl: string | null;
};
export type InvitationTrialSummaryDto = {
    id: string; title: string | null; themeSlug: string; themeName: string; eventType: EventTypeConvention;
    startAt: string | null; updatedAt: string; expiresAt: string;
};
```

Type `document`, `design`, `pageTone` and `slotTones` as `FeedLayoutDto` types the same fields.

```ts
// lib/invitationTrial/keys.ts — localStorage 'storywall.invitationTrials', header 'X-Invitation-Draft-Token'
export type TrialKey = { token: string; themeSlug: string; expiresAt: string };
export function saveTrialKey(id: string, key: TrialKey): boolean; // false: this browser can't remember it (kept in memory)
export function trialKey(id: string): TrialKey | null;            // null once expired
export function trialForTheme(themeSlug: string): string | null;  // the unfinished one of that design
export function moveTrialExpiry(id: string, expiresAt: string): void;
export function forgetTrialKey(id: string): void;

// lib/invitationTrial/api.ts — every call sends the key when there is one
export const invitationTrials: { create, load, save, remove, claim, list, uploadImage };

// lib/invitationTrial/details.ts — pure
export function applyEventPatch(details: TrialDetails, patch: EventPatchDto): TrialDetails;
export function applyReception(details: TrialDetails, input: EventSessionRequestDto | EventSessionPatchDto | null): TrialDetails;

// lib/invitationTrial/standInEvent.ts — pure
export const TRIAL_EVENT_ID = 'invitation-trial';
export function standInEvent(input: { eventType: EventTypeConvention; details: TrialDetails; coverUrl: string | null; modules: readonly string[]; createdAt: string }): EventDetailResponseDto;
export function standInSessions(eventType: EventTypeConvention, details: TrialDetails): EventSessionResponseDto[];
/** What the visitor may use: modules of plans on sale for the type that include save_my_date, only of the list below. */
export function trialModules(plans: readonly PlanTierResponseDto[]): string[];
```

- `standInEvent`: status `DRAFT`, `theme: null`, no hosts, no partner prompt, `id: TRIAL_EVENT_ID` whether or not the trial exists yet, so nothing remounts when it is created. `createdAt` is never earlier than `EVERY_SECTION_SINCE`.
- `trialModules` allows only `save_my_date`, `schedule`, `rsvp`, `wishlist`, `he_or_she`, `wishbook`, `gallery`. Never `posts`, `theme`, `quiz_polls`.
- Errors 5239–5244 with the spec's texts 13, 14, 15, 17. 5239 and 5244 have none: the caller handles them.
- Routes: `routes.tryDesign(slug, locale)` and `routes.tryTrial(id)`. `/try` goes into `isOpenToVisitors` (whole segment, not `/trying`) and into the robots' private paths, never into the sitemap.
- `showsTryDesign()` equals `showsNewLanding()`. Pages, buttons and Home all read it.
- All 20 texts in both languages, under `InvitationTrial` and beside their neighbours (`SiteShared.showcase`, the price table, the products' names), each used by a later task.
- [ ] Commit: `feat: what a visitor's invitation is and how it is stored`.

### Task E1: The editor and the guide accept another way of saving

**Files:**
- Create: `lib/eventWriter.ts`, tests
- Modify: `lib/feedEditing.ts`, `lib/feedEditSource.ts`, `components/feed/edit/FeedEditTop.tsx`, `FeedEditRow.tsx`, `hooks/useFeedEditSession.ts`, `useFeedEventTextEdits.ts`, `useSettingsPartSave.ts`, `useCoverPhotoForm.ts`, the schedule and gift forms, `useFeedTop.ts`, `useFeedTextLock.ts`, `useFeedEditBlockTools.ts`, `useFeedTextPresets.ts`, `lib/feedAddList.ts`, `useInvitationSetupWizard.ts`, `useInvitationSetupSaves.ts`, `useInvitationSetupCover.ts`, `useInvitationSetupMark.ts`, `useFeedEditTour.ts`

```ts
// lib/eventWriter.ts — where the editor and the guide save an event's own fields when it isn't an event yet
export type EventWriter = {
    saveEvent: (patch: EventPatchDto) => Promise<EventDetailResponseDto>;
    createSession: (input: EventSessionRequestDto) => Promise<EventSessionResponseDto>;
    updateSession: (id: string, patch: EventSessionPatchDto) => Promise<EventSessionResponseDto>;
    deleteSession: (id: string) => Promise<void>;
    uploadCover: (file: File) => Promise<MediaResponseDto>;
    saveGiftAccount: (input: EventGiftAccountRequestDto) => Promise<EventGiftAccountResponseDto>;
    saveLayout: (request: FeedLayoutSaveRequestDto) => Promise<{ revision: number }>;
    latestLayout: () => Promise<FeedLayoutDto | null>;
    sendPhoto: (body: FormData) => Promise<StoredPhoto>;
    mark: (marker: SetupMarker) => void;
};

// lib/feedEditing.ts
export type FeedEditScope = 'all' | 'theme' | 'visitor';
export type FeedEditFeatures = {
    typesTitle: boolean; eventParts: boolean; invitationThemes: boolean; wallThemes: boolean; coverPhoto: boolean; addons: boolean;
    feedSections: boolean; rsvpPicture: boolean; adminOptions: boolean; eventLinks: boolean; textPresets: boolean; photoLimit: boolean; tour: boolean;
};
export function feedEditFeatures(scope: FeedEditScope): FeedEditFeatures;
```

| | all | theme | visitor |
|---|---|---|---|
| typesTitle, eventParts, invitationThemes, coverPhoto, photoLimit, tour | yes | no | yes |
| wallThemes, addons | yes | no | no |
| feedSections, eventLinks, textPresets | yes | as today | no |
| rsvpPicture | no | yes | yes |
| adminOptions | no | yes | no |

- `FeedEditSource` gains `event?: EventWriter` and `autosave?: { status: SaveStatus; retry: () => void }`. `SetupWizardInput` gains `writer?: EventWriter`.
- [ ] **Step 1:** Before touching `FeedEditTop`, pin what hosts and admins have: a test that renders both and lists the tools, sheets, tiles and requests of each. It must pass on today's code and stay unchanged to the end.
- [ ] **Step 2:** The table above, tested, then `themeOnly` replaced by named flags one at a time, with the test of step 1 after each.
- [ ] **Step 3:** The writer in the session, the settings forms and the guide's saves. With an autosaving source there is no Save, no Cancel and no Cancel on Back; the row shows the saved state at the left and `rowAction` at the right, also in the preview. Leaving asks only while something is unsaved or failed.
- [ ] **Step 4:** In the guide a writer means: no role step, no partner step, no Quiz & Polls tick, and the gift form for anyone. A visitor's schedule may have a start with no end.
- [ ] **Step 5:** With links off, date and place open their sheet in place.
- [ ] **Step 6:** The tour's Save step becomes the existing Publish step when the source saves by itself.
- [ ] Test: the guide and the editor with a writer make no request to `/api/events`, members, billing, gift accounts or text styles. The mock server fails on any it doesn't expect.
- [ ] Commits: one per step.

### Task E2: The `/try` pages

**Files:**
- Create: `app/(main)/try/page.tsx`, `app/(main)/try/[trialId]/page.tsx`, one `PageClient.tsx`; `hooks/useVisitorTrial.ts`, `useVisitorEditSource.ts`, `useTrialUploadConsent.ts`, `useTrialClaim.ts`; `components/feed/visitor/VisitorEditor.tsx`, `VisitorTrialGone.tsx`, `VisitorPublishButton.tsx`, `VisitorKeptNote.tsx`, `UploadConsentDialog.tsx`; stories

```ts
export type VisitorTrial = {
    state: 'loading' | 'ready' | 'gone' | 'failed';
    id: string | null;               // null until the first save or photo
    event: EventDetailResponseDto;   // the stand-in
    sessions: EventSessionResponseDto[];
    layout: FeedLayoutView;
    details: TrialDetails;
    owned: boolean;
    remembered: boolean;             // false: text 8 shows
    status: SaveStatus;
    writer: EventWriter;
    flush: () => Promise<boolean>;   // waits for uploads and the last save
    claim: () => Promise<boolean>;
    reload: () => Promise<void>;
};
```

- One working copy (`document`, `themeSlug`, `details`) and one `createDraftAutosave` engine for it. The guide, the settings sheets and the editor all change it and save through it, so a visitor can never conflict with themselves. The working copy and the key live outside the query cache: signing in clears that.
- The trial is created by the first save or photo, once: later saves and photos wait for that one request. Opening the page creates nothing.
- After it is created the address changes with `replacePageUrl` to `/try/{id}`, with the same screen still mounted.
- Same design again: signed out, `trialForTheme`; signed in, the account's list first.
- Reload: the guide opens again until the mark is `closed` or `done`, then the editor. Types without a guide open the editor.
- Before the first photo or cover picker opens, a visitor who has not accepted yet sees the sign-up checkbox (Terms, Guidelines, Privacy, 18 or over). Its answers go with the upload.
- `eventId` in the answer: go to that event's invitation. 404: `VisitorTrialGone`, texts 4 to 7. 409: today's conflict dialog. Every save moves the key's expiry.
- `/try?design=` with a missing, unknown or hidden design shows today's `themePresetNotSelectable` text and a link home.
- The page opens in the language its link carries, by the way shared links do it today.
- Server part of the pages: `NO_INDEX`, the existing editor title, 404 while `showsTryDesign()` is false, and a prefetch of public data only (theme, fonts, config, plans), with a comment on why the trial itself can't be prefetched. No ad or analytics tags on `/try`.
- Admins get no Publish.
- [ ] Tests: created once with three quick saves and a photo; the address changes without a remount; reload in the guide and after it; expired, lost and foreign ids look the same; storage blocked; undo after an autosave; the accepted box is asked once.
- [ ] Stories (`visual-*`): the guide's first step, the editor with Publish, not saved, can't be opened, the photo checkbox; phone and desktop.
- [ ] Commit: `feat: design an invitation before creating an account`.

### Task P: Publish

**Files:**
- Create: `hooks/useCreateEventTrial.ts`, `lib/createEventTrial.ts`, `providers/createEvent/CreateEventTrialContext.tsx`, tests
- Modify: `hooks/useCreateEventFormController.ts`, `lib/createEventSteps.ts`, `lib/createEventProducts.ts`, `lib/createEventWizardDraft.ts`, `hooks/useCreateEventWizardDraft.ts`, `useCreateEventRun.ts`, `useCreateEventDialogHost.ts`, the wizard's components, `providers/AuthProvider.tsx`, `hooks/useHomeContent.ts`, `components/home/HomeContent.tsx`
- Create: `components/home/UnfinishedInvitations.tsx`, `hooks/useUnfinishedInvitations.ts`

```ts
// lib/createEventTrial.ts — pure
/** Plans that include save_my_date, schedule and rsvp. */
export function trialPlans(plans: readonly PlanTierResponseDto[]): PlanTierResponseDto[];
/** The cheapest at 12 months that includes everything used; the cheapest of all when none does. */
export function trialPlan(plans: readonly PlanTierResponseDto[], used: readonly string[]): PlanTierResponseDto | undefined;
/** What the design uses and the plan lacks, for text 18. */
export function missingFromPlan(plan: PlanTierResponseDto, used: readonly string[]): string[];
/** Modules named by visible module blocks, plus the ticked extras. */
export function usedModules(document: InvitationDocument): string[];
```

- **Steps:** plan (first, with a close button back to the editor), details only when the title, date or place is missing or refused, account when needed, review. Never type, theme, gift or "design first", and answers left from an ordinary run are ignored. A type that isn't on sale shows `noInvitationPlans`, never WEDDING.
- **Answers** are kept under `storywall.createEventWizard.{trialId}`. Signing out clears them all.
- **Details** typed here are saved to the trial before moving on. A changed date moves the reception with it, and clears a reply deadline that is no longer before the event.
- **Signing in:** flush first, then claim, and only then a reload for the account's language. Review and Pay wait for the claim; if it fails, "Try again".
- **Pay:** flush; `POST /api/events` with `invitationTrial: { id, revision }` and the key header; then compare the event with the review (duration, title, dates, timezone, place) and PATCH what differs, also after a reload; then checkout with `returnTo` the event's invitation. Any failure before checkout means checkout is never called. Creation failing shows text 16.
- **The plan is locked** once the event exists, read from the event, also after a reload or in another tab. 5243 shows text 17 and the event's real plan and price. The duration can change.
- **Home:** unfinished invitations above the events and above the empty state, text 9 and 10, Continue and Delete. Delete asks first with texts 11 and 12. Hidden while `showsTryDesign()` is false and while there are none.
- [ ] Tests: every line of "No wrong charge" in the spec; checkout never called when create, PATCH or flush failed; a gift answer from an ordinary run never reaches the request; pay refused, reload, another duration, pay; each mix of extras opens on the cheapest plan that covers it, and the total shown equals the total sent; the ordinary wizard's own tests unchanged.
- [ ] Commits: `feat: publish a design made without an account`, `feat: unfinished invitations on Home`.

---

### Task L1: The buttons, their price and the combinations (branch `claude/try-design-landing`)

**Files:**
- Create: `components/site/shared/ShowcaseAction.tsx`, `lib/site/tryDesign.ts`, tests
- Modify: `ShowcaseStage.tsx`, `ShowcaseDevice.tsx`, `SiteShowcase.tsx`, `lib/site/prices.ts`, `lib/site/products.ts`, `lib/site/invitationAddons.ts`, `components/site/invitation/ExtraCard.tsx`, `InvitationExtras.tsx`, the home and invitation views, `lib/priceTableDraft.ts`, `components/admin/priceTable/*`, `lib/api/types.ts`, `components/saveMyDate/storefront/ThemeActions.tsx`, `ThemeCard.tsx`, `app/(main)/save-my-date/editor/page.tsx`

```ts
// lib/site/products.ts, lib/api/types.ts: after QR_WISHBOOK
'INVITATION_QR' | 'INVITATION_BOOK' | 'INVITATION_QR_BOOK'

// lib/site/tryDesign.ts
/** The lowest live 12-month price of a plan with save_my_date, schedule and rsvp, per event type. */
export function tryPrices(config: AppConfigResponseDto | null, locale: Locale): Partial<Record<EventTypeConvention, SitePrice>>;
/** The type has a setup guide and, when the config is known, such a plan on sale. */
export function canTryDesign(type: EventTypeConvention, config: AppConfigResponseDto | null): boolean;
```

- One button under the picture, for the design on screen, in a block of fixed height so nothing jumps: text 2 and text 1. A plain link with `rel="nofollow"`, described by the design's name and price, `landingClickAttributes({ event: 'create', placement: 'themes' })`.
- The showcase stops on pointer down, mouse enter and focus inside it. The link keeps the design that was on screen.
- "All designs" becomes the secondary button where it shows. Prices everywhere follow `sitePrice`'s rules; unknown price, no price line.
- The add-on prices on the invitation page are the combination's price minus the invitation's, for the same event type and 12 months. No combination on sale: no price on that card.
- The price table gets the three rows and, on each, text 20: storage, price and extension are the sum of the single products' rows; disabled while one of those is empty.
- On staging the gallery's and design page's buttons open `/try`, and `/save-my-date/editor?theme=` redirects there. Old drafts still open.
- [ ] Tests: the price beside the button equals the 12-month price of the plan `trialPlan` picks for no extras, per event type; each of touch, mouse and keyboard stops the showcase; no button for a party, a social event or a reunion; a table saved before this still loads and saves; plan steps, upgrades and "all four" savings with and without combinations on sale.
- [ ] Widths 360, 390, 601, 900 and 1280 in stories.
- [ ] Commits: `feat: sell the invitation together with QR photos and the guest book`, `feat: try a design from the landing pages`.

### Task L2: Boy or Girl? on an invitation without Social Feed (same branch)

**Files:**
- Create: `lib/guestVote.ts`, `hooks/useGuestVote.ts`, `components/feed/sections/GuestVoteCard.tsx`, tests, stories
- Modify: `components/feed/sections/FeedHeOrSheSection.tsx`, `hooks/useFeedBlockIsEmpty.ts`, the signed-out public feed's drawing of module blocks, `lib/invitationSetup/extraPlaces.ts` if the tick needs a place without Social Feed

- `GET` and `PUT /api/public/feed/{token}/he-or-she` with the header `X-Vote-Token`; types as in the server plan's Task B2.
- One tap on Boy or Girl, then the name in the RSVP form's own name field, then the counts. The stored key makes the next vote a change. Stored as `storywall.guestVote.{eventId}`: the key only, never the name.
- Only on an event with `he_or_she` and without `posts`. Members' card is unchanged. The host sees names and votes on today's page.
- Reuse `HeOrSheCardShell`, `HeOrSheGuessRow`, `TallyBar` and today's words. The demo answers nothing.
- [ ] Tests: vote, change, reload, closed, name missing, too many requests, an event with Social Feed keeps the old card, no counts before a vote.
- [ ] Commit: `feat: guests vote in Boy or Girl? from the invitation`.

---

# Finish

- [ ] Merge `claude/try-design-landing` into `claude/try-a-design`; both message files keep both sides.
- [ ] Compare every type and call with the server's `docs/fe-guides/invitation-trials.md`.
- [ ] Review by fresh readers: hosts and admins unchanged; paying; privacy, SEO and texts.
- [ ] `npx tsc --noEmit`, `npx eslint .`, `npx vitest run` in two shards, `next build --webpack`, all clean, with the counts written down.
- [ ] The whole path by hand on a local stack with the new server, at phone and computer width.

---

## Addition: priced extras (owner, 2026-12-31)

Spec: "Priced extras" and "Extras and the plan". The rules are in `lib/invitationExtras.ts`, the words and rows in `hooks/usePricedExtras.ts`, a paid host's offers in `hooks/usePaidEventExtras.ts`.

- [x] Rules, saved picks (`TrialDetails.extras`), words, icon
- [x] Server: `details.extras` on a trial, allowed values `qr` and `socialFeed`
- [x] Plan step: the invitation with its extras and total, for a trial and the ordinary wizard
- [x] Guide: the priced extras after the free ones, for a visitor and a paid host
- [x] "Add section": the same rows, and the visitor's words on the lock note
- [ ] Try it on this computer, then every check
