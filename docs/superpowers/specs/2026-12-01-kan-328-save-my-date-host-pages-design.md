# KAN-328: Save my date on its own gets the host pages the invitation needs

Date: 2026-12-01. Ticket: KAN-328 (epic KAN-242). Owner approved this design on 2026-12-01.

## Problem

The invitation's event blocks (date, schedule, places, names) take their values from the event
(`lib/invitation/eventLinks.ts`). Since KAN-326 (#476) the schedule block's rows are always the event's
sessions and are never typed. Today the sessions depend on the `schedule` module:

- guestwall-be sends `sessions: null` in the event detail unless `schedule` is readable
  (`EventService` detail), gates `GET/POST/PATCH /api/event-sessions` on `schedule`
  (`EventSessionService`), and leaves `sessions` out of the published page's event data without it
  (`InvitationEventLink`).
- storywall drops the sessions from the editor's event data without `schedule`
  (`lib/invitation/eventData.ts`).

An event bought as Save my date alone is a lite event (no `posts`): it is created with a title only (no
date, time zone or place), its Settings page shows only the cover, title and description
(`capabilities.showsDetailsSettings` is false), and the lite route guard sends its host away from every
tool page, the Schedule page included. So its invitation can never show a date, a place or a schedule.

## Owner decisions (2026-12-01)

1. Settings on a Save my date event shows the date and the place too, like a full event; weddings and
   baptisms also get the reception venue part. Creation still asks only the title.
2. The host edits the schedule on the existing Schedule page (host editing only).
3. Navigation: a Schedule entry in Manage's Event group, named like the Schedule module (no new
   wording), plus the existing link from the invitation editor's schedule block.
4. Selling: every event with Save my date (plan, add-on or small plan) gets schedule editing for the
   invitation, with or without the wall. Guests still need the Schedule module for the Schedule tool.

No user-facing text is added or changed.

## Design

### guestwall-be (PR first)

- **Sessions follow "Schedule or Save my date".**
  - `EventService` detail: `sessions` is filled when `schedule` or `save_my_date` is readable.
  - `EventSessionService`: reads (`findByEventId`, `findById`) need `schedule` or `save_my_date`
    readable; writes (`create`, `patch`) need either available for setup. With neither, the same
    `MODULE_NOT_AVAILABLE` (on `schedule`) as today. The session cap stays the Schedule module's
    `maxSections` (none configured: unlimited).
  - `InvitationEventLink.eventData`: sessions when `schedule` or `save_my_date` is available.
- **Capabilities.** `showsDetailsSettings` is true when the event takes guests or paid for
  `save_my_date`. Kind, home, `takesGuests` and `showsShareLinks` don't change.
- Date and place: `PATCH /api/events/{id}` already lets a lite event set its first date (with a time
  zone) and place, and seeds the main session then (`ensureMainSession`). No change.

### storywall

- **Editor's event data** (`lib/invitation/eventData.ts`): sessions when `schedule` or `save_my_date`
  is available.
- **Settings** (`lib/settingsPreview.ts`, `hooks/useSettingsScheduleForm.ts`):
  - date and place parts follow `capabilities.showsDetailsSettings` (already does; the backend now
    turns it on);
  - the venue part shows when the event takes guests or has Save my date, has a venue convention, and
    has `schedule` or `save_my_date`;
  - the date form sends the browser's time zone with the start when the event has none yet (the
    backend needs a time zone with a start).
- **Schedule page** (`components/schedule/ScheduleScreen.tsx`):
  - a host or planner can edit when `schedule` or `save_my_date` is available;
  - a guest without the Schedule module gets today's "not available" notice and no list;
  - the back link goes to the event's home (`eventHomeHref`): Manage on an event without the wall,
    the feed otherwise.
- **Lite route guard** (`lib/eventCapabilities.ts` `isLiteEventRouteAllowed`): allows the Schedule page
  when the event has Save my date.
- **Manage nav** (`lib/manageSections.ts`, `hooks/useManageNav.ts`, `hooks/useManageSectionLabel.ts`,
  nav icon): a new page entry `schedule` in the Event group, after Settings, linking to the Schedule
  page. Shown when the event has `save_my_date` and not `schedule`, and isn't a draft or deleted. Its
  label is the Schedule module's name for the event type.
- **Unchanged:** the Tools menu's Schedule entry and the feed's schedule tile still need `schedule`; the
  wall still needs `posts`; RSVP still needs `rsvp`.

## Deploy order

guestwall-be first, then storywall. storywall against an older backend: Settings stays without date and
place (capabilities), the Schedule page and nav entry get 409 on sessions and show the error/empty state.

## Testing

- guestwall-be: `EventCapabilitiesTest` (showsDetailsSettings with `save_my_date`), a new
  `EventSessionSaveMyDateTest` (create, patch and list on a Save my date-only plan; neither module
  refused), detail `sessions` filled on a Save my date-only plan, `InvitationEventLinkTest` sessions
  with `save_my_date` and no `schedule`.
- storywall: vitest for `invitationEventDataFromDetail`, `showsVenuePart`, `isLiteEventRouteAllowed`,
  `visibleManageNav` / `useManageNav` entry, `ScheduleScreen` (host edit with Save my date only, guest
  notice), date form time zone.
- Done when, on staging: on a Save my date-only event the host adds a session and changes the place, the
  invitation's schedule and place blocks show them, and guests get no Schedule tool or wall.
