# Modules that bring other modules

Date: 2026-12-29. Repos: guestwall-be (the rule), storywall (the admin lock).
Ships after the December release.

Part 1 of 2. Part 2 is
[2026-12-29-no-broken-plan-on-sale-design.md](2026-12-29-no-broken-plan-on-sale-design.md), which builds on this one.

## Problem

An event's invitation shows its Schedule and RSVP sections only when the event also has the `schedule` and `rsvp`
modules. An admin picks those per plan, so a plan with the invitation (`save_my_date`) but without them gives an
invitation with sections missing. The host can't add them either: the section, the + button and the setup guide all ask
for the module.

The same happens with Posts. A plan with Posts and no Gallery collects photos in posts that the host can never download
together, and one without Schedule shows a Schedule step the host can never finish.

Whoever creates a plan has to know all this and tick every box by hand. The system should do it.

## Decisions (owner, 2026-12-29)

1. Every invitation has the Schedule and RSVP, whatever else its plan has. RSVP no longer sets the bigger plans apart
   from the small ones.
2. One backend rule decides it, for plans, add-ons and admin grants alike.
3. In a plan with guests, guests also get the Schedule page. This replaces the KAN-328 rule that guests need the
   Schedule module for it. No public plan changes: each one with guests and the invitation already has `schedule`.
4. It ships after the December release.
5. Posts brings Gallery and Schedule in the same way.
6. One new line of admin text (see Admin).

## The rule

| Module | Brings |
|---|---|
| `save_my_date` | `schedule`, `rsvp` |
| `posts` | `gallery`, `schedule` |

It lives in one class in guestwall-be:

```java
/** The modules another module brings with it. */
IncludedModules.with(Set<String> moduleKeys) // the same keys, plus what they bring
```

It is applied where modules are **stored on a plan** and where an event's **unlocks are read**, so everything that reads
a plan's modules (gates, plan cards, upgrade checks, usage reports) sees the full set without knowing the rule.

### Plans

- `PlanTierService.setModules` and `duplicate` store `IncludedModules.with(keys)`, minus modules the event type doesn't
  support. A request that leaves out `rsvp` while keeping `save_my_date` is accepted, and `rsvp` stays on the plan.
- The admin audit entry lists what really changed, including the modules the rule added.
- Taking `save_my_date` or `posts` off a plan leaves what it brought. The admin can then switch it off.
- One exception: when a save leaves a plan with neither Posts nor the invitation, Schedule and RSVP leave with the last
  of the two, as nothing could open them. Gallery stays, because it works alone.

### Add-ons and grants

- `ModuleUnlocks.keysFor` returns `IncludedModules.with(keys)`. `syncToPlan` and every gate already read it.
- `syncPlanModules`, when a plan loses a module, leaves it on for events that still hold it through such an unlock.
  Today's query only looks for an unlock of that exact module.
- The admin's event page shows a module brought by an add-on or a grant with that source, not as "none".
- An event can't be sold what its invitation already brings:
  - `unlockRefusal` already refuses it once the invitation is held.
  - A checkout with both the invitation and an RSVP add-on is refused as two add-ons for the same module are today
    (`CHECKOUT_QUOTE_INVALID`). The invitation is only sold to an event with Posts, which already has the Schedule, so
    a Schedule add-on never gets that far.
  - A draft that holds both isn't charged for the second one, as for a module its plan already includes.
- An event that bought an RSVP add-on before the invitation keeps it. Nothing is refunded.

### What doesn't change

- The platform switch still wins: a module switched off for everyone is off here too.
- A draft, deleted or suspended event behaves as today.
- Wishbook, wishlist, Boy or Girl, and Quiz & Polls stay separate modules. Without the wishlist, weddings,
  baptisms, baby showers and gender reveals still have the typed gift section.
- The KAN-328 checks (`schedule` or `save_my_date`) stay. They become redundant, but they keep the app right if the
  frontend is live before the backend.

## Existing plans and events

One Flyway migration (the next free number when it is built):

1. Every event plan with `save_my_date` or `posts` gets what that module brings, where its event type supports it.
2. Every event on those plans, or holding either module through an add-on or a grant, gets those module rows switched
   on. A missing row is created with the plan's configuration for that module.

Running it again changes nothing.

Saved invitations keep their sections. Schedule is in the + button. RSVP is one of the feed's own blocks, so most saved
layouts already hold it, shown, and only the missing module hid it. On an event that is already live it therefore starts
hidden (owner, 2026-12-30): the host sees it in the editor and shows it. This covers the saved layout, an invitation
published on its own page with its draft, and an event with nothing saved (`configuration.startsHidden` on its `rsvp`
module, read until the first save). New events and drafts start with it shown.

## What follows in the app without a change

All of it reads the event's modules: the Schedule and RSVP sections for hosts, members and signed-out visitors, the +
button, the setup guide, the ready sections of a new event, the session questions inside RSVP, guests' replies, the
host's RSVP page and its reports. Plan cards and comparisons read the plan's modules, so they will list Schedule and
RSVP.

## Related bug on the signed-out page

`ShownEventFields` sends the sessions only for the program, places and details sections. A page that shows the Schedule
section but none of those gets no sessions, so the schedule is missing for signed-out visitors. A shown `feedModule`
section with module `schedule` will count too. A hidden one still won't. This section can't be members-only.

## Admin

- **Modules grid:** the "Included in plan" switch of a module that another one on the plan brings is on and locked. Their other settings (such as Schedule sections) stay editable. Under the switch, one new line:
  - English: `Comes with {module}.`
  - Greek: `Περιλαμβάνεται με την ενότητα {module}.`
  - `{module}` is the grid's name for the module that brings it. If two do (Schedule), Posts is named.
- **Confirmation in the grid:** it lists every module that joins or leaves the plan with the one that was clicked, in the
  words it already uses.
- **New plan form:** ticking Save my date or Posts ticks what it brings and locks it. Unticking it unlocks them and puts
  back what was ticked before. No text is added here.
- The rule for the lock lives in one small `lib/` helper, next to the plan grid's code.

No other text changes.

## Tests

Backend:
- `IncludedModules`: what `save_my_date` and `posts` each bring, both together, and nothing for any other module.
- Plans: saving and duplicating add the modules; removing the last of Posts and the invitation takes Schedule and RSVP; leaving out `rsvp` keeps it; an unsupported module isn't added.
- Unlocks: an add-on and a grant each open both modules; removing them closes both; a plan losing `rsvp` leaves it on
  for an event with an invitation grant.
- Sales: the refusals and the uncharged draft add-on.
- Replies: a signed-out guest replies, with session answers, on an event whose plan was saved with only `save_my_date`.
- Public page: a Schedule section alone brings the sessions; a hidden one doesn't.
- Migration: plans, events, grants, a missing row, and a second run.

Frontend:
- The lock helper, the grid cell and the new plan form.
- For each event type with an invitation, an event with `save_my_date`, `schedule` and `rsvp` offers both in the setup
  guide, the + button and the ready sections.
- A story for the locked switch.

By hand, on a local copy with both repos: save a plan with only Save my date, create an event on it, add both sections,
open the invitation signed out, reply, and see the reply as the host. On phone and computer widths.

## Release

Together with part 2: the frontend first, then the backend, both on the same day. This part alone is safe in either order.

Before release, tell the owner which plan cards will change on production.
