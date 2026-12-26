# KAN-280: Admin edits Save my date themes on the feed

Epic KAN-242 (customizable feed). Owner decisions 2026-12-01 are marked **(decided)**.

## Goal

A platform admin opens a Save my date theme on a sample feed, edits it with the same edit mode hosts use
(block looks, text colours, block backgrounds, feed background colour, add / hide / reorder / delete Save my
date blocks, photos), and saves it as the theme's **feed version**. Hosts who pick the theme afterwards get those looks.

## What exists today

- A theme has `design` (palette, fonts, pictures, frames, transitions) and `document` (an invitation built for
  the paused Save my date page).
- A feed on a theme reads the theme's **design live** (`EventFeedLayoutService` returns `theme.getDesign()`).
- When a host picks a theme, `planFeedThemeSwitch` **copies looks once** from the theme's `document`: each feed
  block borrows the style of a matching invitation section (Cover ← top, Details ← date/countdown,
  Description ← invitation, RSVP ← rsvp), the host's Save my date blocks take their counterpart's look, blocks the
  theme has no kind for are hidden, every block is put on the page background.
- A block a host adds later gets its sample look from the theme's `document` (`useThemeSampleSections`).
- The admin theme editor (`/admin/save-my-date/themes/{id}/editor`, KAN-68/72) edits `design` and `document`.

## Decisions

1. **Reach: new picks only (decided).** Design changes keep reaching every feed live. The feed version is used
   when a host next picks the theme. Feeds already on the theme keep their sections (KAN-72 rule).
2. **Old editor: kept for design only (decided).** It still edits fonts, colours, pictures and frames. A new
   entry opens the feed editor for sections and their looks.
3. **Storage: a separate feed version (decided).** guestwall-be stores `feed_document` on the theme next to
   `document`. Nullable: a theme without one behaves exactly as today.
4. **Build now (decided).** KAN-279's text tools (in progress) reach the admin page when they merge, since the
   page reuses the hosts' editor.
5. **Sample feed: existing sample texts (decided).** No new sample wording. See "Sample event".
6. **Blocks: invitation blocks only (decided).** Cover, Details, Description, RSVP and the Save my date blocks.
   No feed sections (schedule, pinned, prompt, Boy or Girl) and no module blocks: they take no theme.
7. **On pick: looks only (decided).** Nothing new appears on the host's feed; the admin's extra blocks give the
   look a block gets when the host adds it later.
8. **Background colour carried (decided).** The admin's feed background colour (`overrides.backgroundColor`)
   comes with the pick; the host can change or reset it.

## Backend (guestwall-be)

- Migration `V2xx__invitation_theme_feed_document.sql` (next free number at merge): `ALTER TABLE invitation_themes
  ADD COLUMN feed_document jsonb NULL`.
- `InvitationTheme.feedDocument` (`Map<String,Object>`, nullable).
- `PUT /api/admin/invitation-themes/{id}/feed-document`, body `{ document, revision }`, admin only. Checks the
  revision (stale → existing `REVISION_STALE` 5201), validates the document as a feed layout
  (`InvitationFormatValidator.validateDraftDocument` with the theme's assets as the allowed images, plus
  `FeedLayoutRules` frame checks against the theme's design; feed-mode sections and module blocks refused),
  stores it, bumps `revision`, returns `InvitationThemeAdminDto`. Sharing the theme's revision makes the old
  editor and the feed editor conflict properly with each other.
- `InvitationThemeAdminDto` and `InvitationThemePublicDto` gain `feedDocument` (null when unset). The theme's
  `assetUrls` already cover every theme asset, so images uploaded on the feed resolve.
- `PUT /{id}` (old editor, drawer) keeps `feed_document` unchanged; `duplicate` copies it.
- Photos uploaded on the admin feed go through the existing `POST /{id}/assets`.

## Frontend (storywall)

### Admin page

- Route `/admin/save-my-date/themes/{themeId}/feed` (`routes.saveMyDateAdmin.themeFeed`), behind the same
  layout checks as the old editor; server prefetch of the admin theme (same key as the old editor).
- Full screen like the old editor. It renders the feed's top (cover, details, the invitation blocks, RSVP) in
  edit mode with the theme's design as the page; no posts, stories, tab bar or Theme pill.
- It opens on the theme's `feedDocument`; without one, on what a host would get by picking the theme today
  (`planFeedThemeSwitch` from the default feed layout), so the first save starts from today's look.
- Save stores the feed version; Cancel / leave dialog / conflict dialog / save error reuse the hosts' edit mode.
  Leaving goes back to the themes list.

### Reusing the hosts' edit mode

- `useFeedEditSession` and `FeedEditTop` take an optional **edit source**: how the layout is loaded, saved and how
  photos are uploaded. The default is today's event source (no behaviour change for hosts). The admin source
  loads/saves the theme's feed version and uploads to theme assets.
- A new edit scope `theme`: invitation blocks only (no feed-mode add items, no module tiles), no Theme pill, no
  wall-theme save.
- Event-bound hooks that fetch event data (module block parts, text lock, settings preview) get a sample event
  with `save_my_date` on and no other modules, and are disabled where they would call event endpoints.

### Sample event

Built in `lib/` from existing data only, no new wording:
- event type: the theme's;
- title: the theme document's own cover title text when it has one, else the existing samples
  (`coupleNames` "Μαρία" + "Γιάννης" for weddings, `baby` "Μαρία" for the other types);
- date: the existing sample date (2026-07-12 18:00);
- place: the existing sample ceremony place and address.

### Host theme pick

- `fetchInvitationTheme` / the public theme type carry `feedDocument`.
- `planFeedThemeSwitch`: when the target has a feed version, it is the template: feed blocks and Save my date
  blocks take the look of their counterpart in it, the admin's block backgrounds stay (they were set on the feed),
  the frame template comes from it, and its `overrides.backgroundColor` is carried. Without one, today's path.
- New blocks a host adds take their sample look from the feed version first (`useThemeSampleSections`).

### Entry points (new wording, needs approval)

- Themes list row: a second icon beside "Edit design" (paintbrush) that opens the feed editor.
- Theme drawer: a button beside "Edit design".

## Out of scope

- Pushing changes to feeds already on a theme.
- Wall themes.
- Removing the old editor.

## Testing

- Backend: service + controller tests for the new endpoint (admin only, stale revision, validation, duplicate copies,
  PUT keeps it), migration on the Testcontainers DB.
- Frontend: unit tests for `planFeedThemeSwitch` with a feed version, the sample event, the admin edit source;
  hook tests for the session with a source; page tests; Storybook stories for the admin page (visual check).
- Local signed-in check as admin at 1280 (desktop-first admin) and 375: open, edit, save, reload; then a host picks
  the theme and gets the looks and background colour.

## Overlap

KAN-279 (text editing and recolouring) changes the feed editor's text tools. This work only adds the edit source,
the `theme` scope and the admin page; it should not touch text tool files. The PR says so.
