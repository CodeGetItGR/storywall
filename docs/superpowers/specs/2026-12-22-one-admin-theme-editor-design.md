# One admin theme editor (piece D)

Date: 2026-12-22. Part of [Invitations that look ready from the start](2026-12-22-ready-invitation-design.md). Builds on [KAN-280](2026-12-01-kan-280-admin-theme-feed-editor-design.md).

An admin creates, designs, saves and publishes a Save my date theme on one page: the real feed, with the theme's design beside it. A host who picks the theme gets what was saved.

## What works today

Tried end to end on a local stack: create a theme, upload six backgrounds and a frame, pick a title font, add three sections on the feed, save, publish, then pick it as a host. Every request succeeded and the host got the theme.

## What is missing or broken

1. Two editors. Colours, fonts and images are only in the old one-page editor; sections are only on the feed page.
2. The admin's feed page shows a plain colour where the host gets the theme's background picture. `ThemeFeedSurface` never got the picture that KAN-329 gave the host's feed. Piece E has fixed this on its branch.
3. A new theme's feed page is almost empty: the cover and RSVP.
4. Preview, in the list and the drawer, draws the one-page version, which hosts don't get.
5. Graduation can't be chosen for a new theme.
6. Hosts of birthdays, baby showers, gender reveals and graduations never see a theme, even a published one.
7. Nothing sets a theme's card image or card colour, so a theme made in the app is a blank card to hosts.
8. A frame or element can be removed in the old editor while the feed version still uses it.
9. The feed page asks the public API for a draft theme and gets a 404.
10. The cover title doesn't use the theme's title font, for admins and hosts alike. This is section drawing, so it belongs to piece A, which has been told.

## Owner's decisions (2026-12-22)

- The design panel sits at the side, always open on a computer. On a phone it opens from a button.
- The old one-page editor is removed. Its stored data stays.
- Hosts of birthdays, baby showers, gender reveals and graduations see their themes in the hosts' picker. The public invitations pages stay weddings and baptisms.
- A theme with no feed version opens with every section of its event type, with sample content.
- New words, approved:

| Where | Greek | English |
| --- | --- | --- |
| Tab | Στιλ | Style |
| Tab | Εικόνες | Images |
| Tab | Κάρτα | Card |
| Card tab | Εικόνα κάρτας | Card image |
| Card tab | Χρώμα κάρτας | Card color |
| Phone button that opens the panel | Σχέδιο | Design |

- "Επεξεργασία στη ροή" / "Edit on feed" is removed from the list and the drawer. "Επεξεργασία σχεδίου" / "Edit design" stays and opens the new editor.
- Every other label in the panel is the old editor's, word for word. Any other new text needs the owner's yes first.

## The page

`/admin/save-my-date/themes/{id}/feed` stays the address. `/editor` redirects to it.

**Feed.** As today: the hosts' tools on a sample event, on the theme's own background, now with its picture. Save, Cancel, preview, undo and redo stay where they are.

**Panel.** 340 px at the right, slate, from 1024 px up. Below that, a "Design" button opens the same panel as a sheet. The top shows the theme's name and status. Preview hides the panel.

| Tab | Holds |
| --- | --- |
| Style | Main, second and text colour, automatic contrast, background modes, font style, title and body font, photo shape, buttons |
| Images | Backgrounds 1 to 3 for computer and phone, illustrations, elements, frames, transitions, share image |
| Card | Card image, card colour |

Name, event type, status, slug and search text stay in the drawer.

**Kept from the old editor.** Hosts' looks use these and only the old editor could set them, so they move here with their existing labels: a section's background effect and transition (in the section's settings), the size of the main illustration and the ceremony icon, and which frame the cover shows with its effect (both in Images).

**Changes.** Each change shows on the feed at once. Uploads are stored at once, as today. Everything else waits for Save, for drafts too: the old editor's autosave goes away. One undo history covers sections, design and card. Leaving with changes asks first.

**Removing an image, frame, element or transition** also takes it out of the sections that used it, in the feed version and the stored one-page version. Its file is deleted after a save that no longer uses it.

## Saving

One request, one revision, all or nothing: `PUT /api/admin/invitation-themes/{id}` takes an optional `feedDocument`.

- Left out or null: the stored feed version is kept, so older clients and the drawer don't change. The editor leaves it out when no section changed, so a new colour on a theme with no feed version doesn't touch hosts' section looks.
- Sent: it is checked with the same rules as `PUT …/feed-document`, against the design in the same request.
- A stale revision still answers 5201, and the editor shows its existing conflict dialog.

`PUT …/feed-document` stays until the frontend that uses it is gone from production. No migration. The backend goes first, because it rejects unknown fields.

## The one-page version

It is still used. None of the nine themes on staging has a feed version, so hosts' looks come from the one-page version. It also gives the look of any section kind a feed version lacks, and the public theme pages draw it.

It stays stored and is never rewritten, except to take out something the admin removed from the theme. New themes keep getting one on creation, because the backend requires it.

## Existing themes

Nothing is migrated. An existing theme looks the same to hosts until an admin saves it.

A theme with no feed version opens on every section of its event type, each in the look a host would get today. Saving it without changes must give hosts the same result as before.

Saved design changes (colours, fonts, images) reach every event already using the theme, as today. Section looks are copied when a host picks a theme, so changes to those reach only later picks.

Proof, for all nine staging themes:

- What a host gets from the theme is the same before and after this work.
- What a host gets is the same with no feed version and with one saved unchanged.

## Sample content

Sections use the app's existing Greek samples, without photos that belong to no theme. Samples only fill the admin's page. A host's own text and photos always stay, and no sample reaches them.

## Hosts' picker

A new list in `lib/invitation/themeCatalogue.ts` names the event types whose hosts see themes: wedding, baptism, birthday, baby shower, gender reveal, graduation. The edit mode's theme cards, the manage page's Theme section and its prefetch use it. `CATALOGUE_EVENT_TYPES` stays for the public pages and for the "Invitations & QR" page, which don't change.

An event type with no published theme looks as it does today.

## Parts

| Part | Job |
| --- | --- |
| `lib/themeFeed.ts` (piece E's) | Reads a theme as a sample feed. The full section list is passed in, so E's file changes little or not at all |
| `lib/themeFeedSections.ts` (new) | Every section of an event type, with samples |
| `lib/themeEditorSave.ts` (new) | Builds the save request: design, feed version, cleaned one-page version, share and card image, card colour |
| `FeedEditSource` | Also carries the design, share image and card, so the edit session keeps them in its one store |
| `useThemeFeedEditSource` | Loads, saves everything in one request, seeds the theme before the editor mounts (fixes the 404) |
| `ThemeDesignPanel` and one file per tab (new) | The panel, reusing `useThemeStyle`, `useThemeAssets` and their existing controls |
| `InvitationThemePreviewOverlay` | Draws the feed as a guest sees it, reusing E's preview |

Removed once nothing else uses them: the `/editor` page, `ThemeEditor`, `useThemeEditor`, `useThemeAutosave`, and the words only they used. The paused standalone editor for hosts shares some controls, so each is checked first.

## Other pieces

- **E merges first.** This branch builds on E's branch, which already changes `ThemeFeedSurface` and `FeedEditTop` and draws the background picture.
- No piece owns the edit session's hooks (`useFeedEditSession`, `useFeedEditThemes`) or `themeCatalogue.ts`. The changes there are additions; hosts' editing stays as it is, and its tests must pass unchanged.
- **A** decides each section's light or dark background. This editor draws whatever A's code draws, so it needs no rule of its own. A has been asked whether the feed version's picture backgrounds will count.

## Testing

- Unit: the save request, the section list per event type, the cleaning, and the two proofs above on the nine saved staging themes.
- Component: each tab changes the feed, undo crosses tabs and sections, Save sends one request, the conflict dialog, the phone sheet.
- Backend: `feedDocument` sent, left out, invalid, stale, and using a frame the new design no longer has.
- Stories: the editor on a computer and a phone, each tab, a Graduation theme, the preview.
- By hand on a local stack: a wedding theme and a Graduation theme, made by an admin and picked by a host, compared side by side in pictures. Then an existing theme, before and after.
