# Lite plan home: phone bar, ☰ sheet and quick actions

Date: 2026-12-16
Status: approved in popups by the owner, 2026-12-16. Jira ticket: none yet.

## Problem

A lite event (Wishbook, QR or the Bundle) gets the full event's phone bar and ☰ sheet. Their rules assume posts and an invitation, which a lite event doesn't have:

- The big round + is hidden (no posts) and the next-step button is empty (a host's step is Share invite, and there is no invitation). The bar is Home · ☰ · gap · gap · account.
- ☰ lists an **RSVP** section from the invitation frame. Tapping it opens the feed, and the lite route guard sends the host back home.
- ☰'s Event menu lists the page the host is already on (Βιβλίο Ευχών on a Wishbook plan).
- QR code, Share link, Download all and Full StoryWall exist only as tiles on the home page.
- The lite tiles have their own look and a "Quick actions" heading. The full feed's tiles have neither.

## Decisions (owner, 2026-12-16)

| Topic | Decision |
|---|---|
| Phone bar, one-page plan | account · **the page's own icon** (Wishbook or Gallery, not Home) · **QR code** (the big round button, always the centre) · **Share link** · ☰ |
| Phone bar, Bundle | account · **Gallery** · **QR code** · **Wishbook** · ☰. Share link moves into ☰ |
| ☰ slot | ☰ only when it would hold two or more rows. With one row, that row's own icon takes its place; with none, the slot stays empty |
| Bundle tabs under the banner | Hidden on phones, kept on desktop |
| Tiles on phones | Hidden, like full events. Desktop keeps them |
| ☰ contents | Actions first: Download all (once there is something), Share link (Bundle only), Full StoryWall. Then the "Event menu" group. Never the RSVP section, never the page you're on |
| "Wishbook button" | Remove the duplicate page from ☰ |
| Tile heading | Remove "Quick actions" / "Γρήγορες ενέργειες" (approved text change) |
| Desktop | Feed-style tiles. Check the right panel for the same duplicate page |

Lite events have no guests in the app, so everything here is for the host and co-hosts. If a non-host somehow lands on a lite page, the bar shows only Home, ☰ and account, and ☰ has no actions.

## Approach

Build a separate lite bar and leave the full event's bar alone. `feedNextStep` and `useEventPageBar` stay as they are.

Rejected: adding a `qr` step to `feedNextStep`. It would mix lite cases into the feed's phase rules and their tests, and the Bundle's two-page left side doesn't fit that bar's layout anyway.

## Units

### `lib/liteBar.ts`: rules, no React

`liteBarLayout({ pages, current, guestCodeActive, canDownload, canUpgrade, isHost })` returns plain data:

- `left`: `['home']` for one page, or `['gallery', 'wishbook']` for the Bundle (`current` marks the active one).
- `middle`: `'qr' | 'qrSettings' | null`. For a host, always: the guest code while it is active, the QR settings page (`/manage/qr`) while it is off.
- `right`: `'share' | null`. Share only for a one-page plan's host with an active guest code.
- `sheetActions`: ordered `('download' | 'share' | 'upgrade')[]`, where `share` appears only on the Bundle with an active guest code.

Unit tests cover the Wishbook plan, the QR plan, the Bundle on each page, an inactive guest code, no download yet, no upgrade and a non-host.

### Download handoff (page → bar)

Download all belongs to the page: the wishbook scrolls to its book, the gallery opens its archive download. The bar is drawn in the layout (`MobileTabBar`), so the page publishes its handler the way the feed publishes its bar (`usePublishFeedBar` / `useFeedBar`):

- `lib/liteDownload.ts`: a small store with publish, subscribe and snapshot, keyed by event id.
- `hooks/useLiteDownload.ts`: `usePublishLiteDownload(eventId, onDownload | undefined)` and `useLiteDownload(eventId)`.
- `useLiteHome` publishes the `onDownload` it already receives, so the two pages don't change.

### `hooks/useLitePageBar.ts`

Gathers what the rules need: `liteModulePages`, the current page from the pathname, the guest link (`useEventQrLinks` + `findGuestQrLink`), `usePlanUpgradeHref`, `useLiteDownload` and `useIsHost`. It also holds the QR sheet's open state and the share handler with its "copied" state. It reuses what `useLiteQuickActions` does now; extract the shared part into `hooks/useGuestCodeActions.ts` so tiles and bar share one copy.

It returns the layout plus the hrefs, handlers and labels, and the ☰ lists: `actions` (FeedSheetLink[]) and `tools` (the Event menu items without the page you're on; see below).

### `components/liteHome/LitePageBar.tsx`

Draws the bar using `barStyles` (`BAR_WRAPPER`, `barNavClass`, `BAR_ROUND`, `BAR_RAISED_SLOT`, `BAR_RAISED`) and the account button the same way `FeedPhaseBar` does (move the account button into a shared `BarAccountButton` if needed). It also draws:

- the left items: Home (`/icons/home.svg`), or Gallery (`/icons/camera.svg`) and Wishbook (`/icons/wishbook.svg`), with the current page marked active (`aria-current="page"` plus the active look the tab bar uses);
- the middle QR: a `QrCode` line icon in white on the logo gradient, opening `GuestCodeSheet`;
- the right Share: the `Share2` line icon, swapping to `Check` while copied;
- `GuestCodeSheet` and `FeedSectionsSheet` with `sections={[]}`.

Every label and alt text reuses an existing key: `LiteHome.actions.qr`, `LiteHome.actions.share`, `LiteHome.shareCopied`, `LiteHome.actions.download`, `LiteHome.actions.upgrade`, the module names from `useModuleCopy`, and the bar's existing Home / menu / account labels.

### `FeedSectionsSheet`

When `sections` is empty, `FeedSectionList` draws nothing and the actions list starts right under the header (no top divider). The title stays "Sections" / "Ενότητες".

### `MobileTabBar`

On an event page where `isLiveLiteEvent(activeEvent)`, draw `LitePageBar` in place of `EventPageBar`. Feed and business bars are unchanged; a lite event never reaches the feed.

### Event menu without the current page

`useMobileTabBarItems`'s `context.items` for a lite host lists module pages. `useLitePageBar` filters out the item whose href is the current page. On a one-page plan that removes Βιβλίο Ευχών (or Gallery); on the Bundle the other page stays listed, which is harmless next to the bar's own links. Also check `useRightContextPanel`'s `liteHome` actions on desktop: if they include the page you're on, filter it there the same way.

### Page header (`LiteHomeHeader`, `LiteQuickActions`, `LiteHomeTabs`)

- `LiteQuickActions` becomes `hidden md:block`, drops its `<h2>`, and draws its tiles with the feed's `QuickActionTile` spread evenly (`flex justify-evenly`) like `FeedQuickActions`. `LiteActionIcon` moves onto `WashCardIcon`, keeping its four icons and colours. The section keeps an accessible name through `aria-label` with the existing `LiteHome.actionsTitle`, so that key stays.
- `LiteHomeTabs` becomes `hidden md:block`.
- Phones: banner, then the page's own content.

## Edge cases

- **Guest code off** (`guestLink?.status !== 'ACTIVE'`): the centre QR button stays and opens the QR settings; Share hides from the bar and ☰, and its slot keeps its width so the QR stays centred.
- **Nothing to download yet**: Download is left out of ☰ (the page publishes `undefined`).
- **No upgrade href** (already on the top plan): Full StoryWall is left out.
- **Draft or deleted lite event**: `isLiveLiteEvent` is false, so the existing bars and guards apply unchanged.
- **Hidden bar** (typing, open overlay): follows `isMobileTabBarHidden` like the other bars.

## Testing

- `lib/liteBar.test.ts`: the rule matrix above.
- `LitePageBar.test.tsx`: Wishbook plan (Home, QR, Share), Bundle (Gallery active on the gallery page, Wishbook link, no Share in the bar, Share in ☰), inactive guest code, the share "copied" swap, QR opening the guest code sheet, ☰ with no RSVP and no current page.
- `MobileTabBar` test: a lite event draws `LitePageBar` and a full event still draws `EventPageBar`.
- `LiteQuickActions` test: no heading, feed tiles, hidden below `md`.
- Stories: `LitePageBar` (Wishbook, QR, Bundle on gallery, Bundle on wishbook, guest code inactive) and the updated lite home header. Stories carry their own `visual-*` tags.
- Staging check, signed in as a lite event's host, at 375 and 1280 widths: Wishbook-only event, then a Bundle.

## Out of scope

- The guest QR landing pages (`/q/...`).
- Lite upgrade and checkout flows.
- Any new copy beyond removing the tile heading.

## Revision 2026-12-16 (owner review of the visual report)

The QR button is always the centre, the account moves to the far left and ☰ to the far right, a one-page plan shows its page's icon instead of Home, ☰ only appears with two or more rows, and the QR button opens the QR settings while the guest code is off. The table and edge cases above are updated; older lines further down that still say Home or a middle gap are superseded by this.

## Revision 2026-12-16, second review (owner on staging)

- A one-page plan shows Home again in the left slot (the Bundle keeps its two page icons).
- A host who can upgrade gets the StoryWall logo in ☰'s place; it opens the plan upgrade. Download all, and Share link on the Bundle, move under the banner on phones. Guests, co-hosts and hosts who can't upgrade keep ☰.
- ☰ never lists the dashboard: the green Overview button now shows on lite events for the host, without the steps badge.
- The banner gets the feed's "Add cover photo" button while there is no cover or theme art, and a pencil once there is; both open Settings at the cover photo.

## Revision 2026-12-23 (owner)

Home takes the centre, so the bar reads like the others. This replaces every earlier slot order above.

- One-page plan: StoryWall logo · QR code · **Home** (the big round button) · Share link · account.
- Bundle: StoryWall logo · QR code · **Home** (opens the gallery) · Wishbook · account. The separate Gallery button goes.
- No logo (co-hosts, or nothing to upgrade to): ☰, or its single row, stands beside the account, as on the full event's bar. Share link or Wishbook moves to the far left.
- An empty slot keeps its width, so Home stays centred.
