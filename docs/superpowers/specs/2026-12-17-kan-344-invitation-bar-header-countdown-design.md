# KAN-344: bar in the Invitation view, switch in the header, countdown under the cover, photo prompt edited in place

Date: 2026-12-17. Owner request, decided in popups the same day (with two phone screenshots from staging.storywall.gr
showing the target header and Invitation top row).

Jira: [KAN-344](https://storywall.atlassian.net/browse/KAN-344). One ticket; one guestwall-be PR (deployed first) and
one storywall PR, both into `staging`.

## Goal

Make the Invitation view usable from the phone bar, give both views one clear place for the Invitation | Social Feed
switch, and take edit mode out of Social Feed: the only thing a host changes there is the photo prompt, in place.

## 1. Phone bar (`components/feed/phase/FeedPhaseBar.tsx`, `barStyles.ts`)

Applies everywhere the event bar shows (feed, host pages). The centred big button also applies to the lite plan bar
(its QR button) and the business page bar (its Home button), which share `BAR_RAISED`.

- **Order:** Home · next step · middle · ☰ · account. The next-step slot (Share, RSVP, Save date, Add photo, Add wish)
  and ☰ swap places, for every viewer and every phase.
- **Middle button:** keeps its 56 px size and white ring; the bar keeps its slim height. The button is centred on the
  bar's horizontal middle line, so it sticks out by the same amount above and below the bar (replaces B1's
  bottom-aligned look).
- **No holes, centre held:** with a middle button, it stays exactly at the bar's horizontal centre: a missing next
  step keeps an empty, hidden spot of a side button's width, so both sides hold two (owner, 2026-12-18). With no
  middle button, a slot with nothing in it is left out and the remaining buttons spread evenly (`justify-between`
  over the drawn items only), e.g. Home · ☰ · account.

## 2. Invitation view

### Phones: the bar comes back

Today `useHideMobileTabBar(invitation, 'feed-invitation')` and `useHideComposerFab('feed-invitation', …)` keep the
bottom empty, and `useFeedPhaseParts` turns the bar off outside `feed`/`single`. After:

- The bar shows in the Invitation view, including an invitation-only event (Save my date without Social Feed).
- Middle button, every case:

  | Viewer | Event | Middle |
  |---|---|---|
  | Host or co-host who can edit (`editMode.canEdit`) | any | Edit pencil (starts edit mode, like today's pencil) |
  | Anyone else signed in | has Social Feed (switch available) | Social Feed button: switches to Social Feed |
  | Anyone else signed in | invitation-only | none (left out) |

- The Social Feed button uses the switch's own icon (`Images`) and label (`FeedLayout.socialFeed`). No new text.
- Next step and ☰ work as in Social Feed (☰ scrolls to the section). A guest with no next step left gets the bar
  without it.
- The signed-out `/q` page keeps no bar (KAN-320 rule, unchanged).
- While the host edits, the bar hides, as today.

### Top row

The switch leaves the cover's bottom edge (`modeSwitch` in `FeedPageContent`, `-mt-4.5` row) and goes to a top row
above the cover:

- Left: the Edit pencil, for hosts who can edit, **on desktop only** (phones have it in the bar).
- Right: the switch (`FeedModeSwitch`) without the pencil between its halves (the `onEdit` column goes).
- No logo, no countdown.
- The row scrolls away with the page (not pinned).
- Hidden while editing, as today's switch is.

Today's standalone pencil row (`editRow`, for events without the switch) goes with edit mode in Social Feed (section 3).

## 3. Social Feed and the one page (no Save my date)

### Header (`components/feed/Header.tsx`)

- Stays pinned at the top, as today.
- Left: logo. Right: the switch (Social Feed) where the countdown was. The one page has no switch: logo only.
- Phones (under 640 px) show the switch as icons only, 40 px a half, so the full logo fits beside it; the words stay as each half's name and hover text (owner, 2026-12-18).
- The first time a browser shows the switch, a one-time tip lights it up: "Invitation and Social Feed" / «Πρόσκληση και Social Feed», "Switch between the invitation and the guests' photos and posts." / «Αλλάξτε ανάμεσα στην πρόσκληση και στις φωτογραφίες και αναρτήσεις των καλεσμένων.», with Done only (owner, 2026-12-18).

### Countdown

- Leaves the header. In Social Feed it sits centred under the date · place row (`dateRow`, `EventInfoSection`) below
  the cover; on a Graduation event under its graduates date row.
- Same `Countdown` component and behaviour (including "started" and the fireworks).
- Not in the Invitation view.
- Plain feed (one page, no Save my date): it gets the same date · place row under the cover as Social Feed (it has
  none today; its cover shows only the title and the round place buttons), with the countdown centred under it, then
  the stories.
- Desktop: same as phones.

### No edit mode

- No Edit pencil and no edit mode in Social Feed or on the one page. Hosts reach edit mode from the Invitation view
  (and `?edit=blocks` keeps opening the Invitation view in edit mode).
- On the one page (`scope === 'feedSections'`) edit mode had nothing else to edit, so it goes entirely there.

### Sections

- **Today's schedule** (`feedSchedule`) and **Pinned photos** (`feedPinned`) are no longer drawn, offered in any add
  list, or listed in ☰. Saved layouts keep them; nothing is deleted in the backend. The Schedule tool is untouched.
- **Boy or Girl** goes back to the fixed `HeOrShePromptCard`, shown whenever the event has the Boy or Girl module; the
  `feedHeOrShe` section is no longer drawn or offered.
- **Photo prompt** stays between the posts (`FeedPromptPost`), now edited in place (section 4).
- The phase card (switched off, `SHOWS_PHASE_CARD`) is left as it is.

## 4. Photo prompt, edited in place (`components/feed/prompt/FeedPromptPost.tsx`)

- Hosts and co-hosts who can edit see a pencil on the prompt post's header. Guests never do.
- The pencil turns the prompt text into a text box (max `FEED_PROMPT_MAX_LENGTH` = 80), with **Cancel**, **Save**,
  and a **Ready-made texts** row (existing `FeedLayout.readyTexts.title`) that opens the photo prompt presets
  (section 5). A pick fills the text box; Save still saves.
- **Save** writes the prompt into the saved feed layout through the same save the feed editor uses, adding a
  `feedPrompt` section when the layout has none.
- **No prompt yet / emptied:** hosts see the post with the existing approved line "What should guests photograph?" /
  «Τι να φωτογραφίσουν οι καλεσμένοι;» and the pencil, without the photo slot. Guests see nothing (as today).
- The post's photo slot works as today for everyone who can post.
- The edit logic lives in a hook (`useFeedPromptEdit`): draft text, open/close, save mutation, error.

## 5. Ready-made photo prompts

### guestwall-be (released to staging first)

- `invitation_texts` gets `kind VARCHAR(20) NOT NULL DEFAULT 'INVITATION'` with a check for
  `('INVITATION', 'PHOTO_PROMPT')`; the index covers `(kind, event_type, language, sort_order)`.
- `GET /api/invitation-texts` takes an optional `kind` (default `INVITATION`), so today's callers are unchanged.
- Admin create/update take `kind`; a `PHOTO_PROMPT` body is capped at 80 characters.
- Admin list returns `kind`.

### storywall

- `/admin/save-my-date/texts` (`InvitationTextsPanel`, `InvitationTextDrawer`): a segmented control for the kind,
  on the list (which kind is shown) and in the drawer (which kind a new text is). The 80-character cap shows in the
  drawer for photo prompts.
- The prompt editor reads `kind=PHOTO_PROMPT` for the event type and app language (`useInvitationReadyTexts` gains a
  kind). No texts → no Ready-made texts row, as KAN-341 does.

## Text

No user-facing wording changes without the owner's approval. Reused as is: Social Feed, Edit, Ready-made texts,
Cancel, Save, What should guests photograph?, Photo prompt. New strings, approved 2026-12-17 (admin only):
`AdminPage.saveMyDate.texts.kind` Type / «Είδος», `kinds.invitation` Invitation text / «Κείμενο πρόσκλησης»,
`kinds.photoPrompt` Photo prompt / «Ιδέα για φωτογραφία», and `AdminPage.saveMyDate.checks.upTo80` Enter 1 to 80
characters. / «Γράψτε 1 έως 80 χαρακτήρες.» (the drawer's error for an empty photo prompt). The 80-character cap uses
the field's limit, no hint text.

## Testing

- Unit: bar slot rules (every row of the middle-button table, gap dropping, swap), prompt edit hook (save adds a
  section, empty, cancel), feed section filtering (schedule/pinned/Boy or Girl section left out).
- Component: `FeedPhaseBar` in Invitation and Social Feed, `FeedPromptPost` host/guest/empty/editing, header with
  switch, countdown placement, admin panel kind switch.
- Stories for every new state (phone + desktop); visual check.
- Backend: migration, `kind` filter default, cap on `PHOTO_PROMPT`, admin create/update.
- Staging, signed in as host and as guest, at 375 px and desktop: both views, an invitation-only event, a one-page
  event, a Graduation event, prompt edit with and without presets.

## Owner answers to the spec review (2026-12-17)

- Plain feed: gets the date · place row, countdown under it (section 3). (An earlier answer assumed it had a
  details block; it has none.)
- The centred big button applies to all three bars (event, lite plan, business).
- Admin wording approved (see Text).
- Desktop Social Feed: same header and countdown placement as phones.
