# No broken plan on sale

Date: 2026-12-29. Repos: guestwall-be (the rules), storywall (admin and host screens).
Ships after the December release.

Part 2 of 2. It builds on
[2026-12-29-invitation-brings-its-modules-design.md](2026-12-29-invitation-brings-its-modules-design.md).

## Problem

A plan is put together by hand: modules, limits, lengths, prices, visibility. Many mistakes are saved without a word and
only show once a host has paid. Examples: a plan with Stories and Quiz but no Posts, which no guest can open; an
invitation plan of 3 months sold to a couple whose wedding is in 6; a plan left on sale half made because the last
request failed.

## Decisions (owner, 2026-12-29)

1. The system fills in what has one right answer, refuses to put a broken plan on sale, and shows a notice for the rest.
2. A plan with the invitation and no Posts asks for the event's date before payment, not the place. This changes the
   2026-12-01 decision that creation asks only for the title.
3. On an event with the invitation, no Posts and the Gift account module, anyone who opens the invitation sees the gift
   account in place.
4. Settings offer the date and place on every event with the invitation. This changes the 2026-12-17 decision that took
   them out when the event also has a gallery or wishbook.
5. The ten admin texts below. The line above the limits in the plan editor loses its first sentence ("Blank means no
   limit."), and the unused hint "Blank = unlimited" goes.
6. The privacy policy and the terms say who sees the gift account (see Gifts), in a new version nobody has to accept
   again.
7. Once a plan is hidden or archived, hosts of paid events on it see its name, not its code.
8. "Your plan" has no Members bar on an event that takes no guests.

Checked on 2026-12-29: every plan on sale on production passes the refusals, and none on production or staging has a
Gallery without Posts and guest upload off, so no public plan card changes.

## Words used here

- **On sale:** a plan that is public and assignable ("Live" in the admin).
- **Event modules:** what the event really has: its plan, its add-ons and its admin grants.
- **Plan:** an event plan. Account plans don't change.

## 1. Filled in by the system

### A new plan is hidden until it's complete

The new plan form saves the plan as Hidden, then its lengths, then its modules, and switches it to the chosen visibility
last. If a step fails, the plan stays hidden and the form shows text 7 with the reason. Pressing Create again sends the
plan's fields again too, so nothing the admin changed in between is lost.

The modules are always sent, even when none is ticked. Today an empty list is skipped, and the plan keeps every module.

The storage unit starts at GB, not MB, as in the edit form.

### A copy is hidden and has no promo prices

`duplicate` creates every copy Hidden, whatever the original is, and leaves promo prices empty. Today the copy keeps them
but loses the promotion's dates, so they never end.

### No Posts, no guest limit

An event without Posts takes no guests, so its plan's Members number means nothing. One place in the backend answers "what
is this event's guest limit", from the event's modules, and gives none here. Then:

- replies to the invitation use the ceiling for unlimited plans (2,000), not twice the Members number; an event with the
  invitation keeps at least that many after an upgrade to a plan with guests (owner, 2026-12-30)
- co-hosts can join; their own limit still applies
- the admin forms hide the Members field, and plan cards and "Your plan" leave out the guests line
- adding Posts to such a plan later, in the modules grid, asks for the Members limit in the same save

### Guest upload without Posts

On an event with Gallery and no Posts, the QR code is the only way in for photos. "Guest QR upload" counts as on there,
whatever the plan or the event says, and its switch is on and locked in the admin. With Posts, nothing changes.

### Unpaid events survive their plan

An unpaid event can be paid for on its own plan after that plan is hidden or archived, as long as the plan has a currency
and the event's length is still on sale. Retiring the length stays the way to stop a wrong price.

- Checkout and its review page ask for a priced plan here, not one on sale. Creating an event and upgrading still need a
  plan on sale.
- The event's own plan is sent to its host with the event's billing details, because the public list leaves it out. The
  Overview's plan, price and Pay button use it. So does the Add-ons page of a paid event, which goes empty today.
- The event's usage answer carries the plan's name, so the Overview, the QR codes page and the side panel never show a code.

### The event's date before payment

- A plan with the invitation or Posts needs a date. Only a plan with Posts needs a place. `needsSchedule` and
  `needsVenue` already exist; every reader uses them instead of asking for Posts itself.
- At checkout the question is about the event's modules, so an event that got the invitation from an admin needs a date
  too. As an add-on, the invitation is still only sold to events with Posts, which need one anyway.
- The creation wizard shows the title and the date for these plans, with the labels it already has. A length too short for
  the date is refused there, as on a plan with Posts.
- Photo QR and wishbook plans ask for the title only, as today.
- An unpaid event that already exists without a date gets the date field in its Overview before Pay, as events with Posts
  do.
- The admin's form that creates an event for a host asks for the date and the place by the same rule.
- Buying the invitation later, on a live event, asks for nothing new. An upgrade of an event that holds it asks for the
  date if there is none.

### Date and place in Settings

`offersDateAndPlace` is true for every event with the invitation, whatever its home page. The venue follows the same rule.
The home page itself doesn't change.

### Gifts on an invitation without guests

When the event has the invitation, no Posts, and a shown Gift account section, the invitation's public answer carries the
account (name, IBAN, bank, note), and the page draws it as the host's preview does.

- It is sent only then: not with Posts, not when the section is hidden or missing, not without the module.
- It isn't added to the page's metadata or its link preview.
- The legal pages say so, in a new version. Privacy policy, after "which members can see.": "If the StoryWall does not
  include posts, anyone who opens the invitation can see them." / «Αν το StoryWall δεν περιλαμβάνει δημοσιεύσεις, τα
  βλέπει όποιος ανοίγει την πρόσκληση.» Terms, after "Members can see these details.": the same sentence / «Αν το
  StoryWall δεν περιλαμβάνει δημοσιεύσεις, είναι ορατά σε όποιον ανοίγει την πρόσκληση.»
- With Posts, visitors who haven't joined see what they see today.

## 2. Refused

One backend class works out what is wrong with a plan from its modules, prices and currency. It is asked when a plan goes
on sale and whenever a plan on sale is changed.

- Going on sale is refused while anything is wrong.
- A change to a plan already on sale is refused only if it **adds** a problem, so an older plan can be repaired step by
  step.
- Hidden and archived plans can be saved half finished.
- The answer lists every problem at once, not just the first. A currency we can't charge in, and Posts on a plan with
  events, are answered on their own first.

| Problem | Text |
|---|---|
| Stories, Playlist, Quiz & Polls, Boy or Girl?, Guest roles or Vendors without Posts | 1 |
| RSVP, Schedule or Gift account with neither Posts nor the invitation | 2 |
| None of Posts, Gallery, Wishbook and the invitation | 3 |
| A length whose price, promo price or price after the plan's discount is 0 or under the smallest amount we can charge | 4 |
| No length on sale (only when going on sale; retiring the last one of a plan on sale is already refused today) | existing: "No durations yet. Hosts can't buy this plan until you add one." |

Two refusals don't depend on the plan being on sale:

| Problem | Text |
|---|---|
| A currency we can't charge in | 5 |
| Taking Posts off a plan that has events which aren't deleted | 6 |

The currency list and smallest amounts are the ones checkout already uses.

### Limits must be chosen

Storage can no longer be left blank by accident: the new plan form and the plan editor use the "Up to / Unlimited" control
the modules grid already has, and one of the two must be picked. A number must be above 0. The same goes for Members on a
plan with Posts. This lives in the forms, because the server can't tell a forgotten blank from a chosen one.

## 3. Notices

They never block. They show in the new plan form, in the plan editor, and in the confirmation before a save.

| When | Text |
|---|---|
| Two plans on sale for the same event type and currency, where the dearer one lacks a module of the cheaper one. Shown on both plans. | 8 |
| The plan has no extension on sale | 9 |
| A save takes a module away or lowers a limit, and paid events are on the plan. Only in the confirmation. | 10 |

Text 8 compares the plans after the "brings" rule, with the same check the upgrade list uses.

## Texts

Module and plan names are the ones the admin already shows. Counts have singular forms.

| # | English | Greek |
|---|---|---|
| 1 | Guests can't use these without {posts}: {modules}. | Οι καλεσμένοι δεν μπορούν να χρησιμοποιήσουν αυτές τις ενότητες χωρίς {posts}: {modules}. |
| 2 | Guests can't use these without {posts} or {invitation}: {modules}. | Οι καλεσμένοι δεν μπορούν να χρησιμοποιήσουν αυτές τις ενότητες χωρίς {posts} ή {invitation}: {modules}. |
| 3 | Guests can't open anything on this plan. Add {posts}, {gallery}, {wishbook} or {invitation}. | Οι καλεσμένοι δεν μπορούν να ανοίξουν τίποτα σε αυτό το πλάνο. Προσθέστε {posts}, {gallery}, {wishbook} ή {invitation}. |
| 4 | The price for {duration} is too low to charge. The minimum is {amount}. | Η τιμή για {duration} είναι πολύ χαμηλή για χρέωση. Το ελάχιστο είναι {amount}. |
| 5 | We can't charge in {currency}. | Δεν γίνεται χρέωση σε {currency}. |
| 6 | {posts} can't be removed: {count} events are on this plan. | Η ενότητα {posts} δεν μπορεί να αφαιρεθεί: {count} εκδηλώσεις έχουν αυτό το πλάνο. |
| 7 | {plan} was saved as hidden. It isn't on sale. | Το {plan} αποθηκεύτηκε ως κρυφό. Δεν πωλείται. |
| 8 | No upgrade from {from} to {to}. Missing: {modules}. | Δεν γίνεται αναβάθμιση από {from} σε {to}. Λείπουν: {modules}. |
| 9 | No extension on sale. | Δεν πωλείται παράταση. |
| 10 | This also changes {count} paid events. | Αλλάζει και {count} πληρωμένες εκδηλώσεις. |

Singular forms: 6 "1 event is on this plan" / "1 εκδήλωση έχει αυτό το πλάνο"; 8 "Λείπει: {modules}"; 10 "1 paid event" /
"1 πληρωμένη εκδήλωση".

## Existing plans and events

The demo answers its own requests, so it gets the new fields too.

No migration. Limits, uploads, dates and payment are worked out when they are read, so events already sold are right at
once. A plan on sale that has a problem stays on sale; its editor shows the problem.

## Tests

Backend:
- The problem finder, one case per row, plus photo QR, wishbook, bundle and invitation-only plans, which must pass.
- Going on sale refused; a change that adds a problem refused; one that removes one of two problems allowed; a hidden plan
  saved half finished.
- Taking Posts off: refused with an event, allowed without one or with only deleted ones.
- Copies: hidden, no promo prices.
- Guest limit: Members 0 and 1 on an event without Posts, for replies and for a co-host; an event given Posts by a grant
  has its limit back.
- Upload without Posts with the setting off; with Posts it still obeys the setting.
- Paying for an unpaid event on a hidden and on an archived plan; refused when its length is retired; a new event on that
  plan still refused.
- Date: each kind of plan, an invitation given by an admin to an unpaid event, a length too short for the date.
- Gift account: sent in the one case, and not sent in each of the others.

Frontend:
- The new plan form: order of the requests, a failure at each step, a retry, nothing ticked, GB, limits not chosen.
- The Overview of an unpaid event on a hidden plan. The wizard's date step for an invitation plan. Settings for an
  invitation with a gallery.
- Stories for each notice, the refusal list, and the gift account on a signed-out invitation.

By hand, on a local copy with both repos: create an invitation-only plan and leave things out on purpose, put it on sale,
buy it signed in as a host, set the date, open the invitation signed out, reply, see the gift account. Then hide the plan
and pay for a second, unpaid event. On phone and computer widths.

## Release

Frontend first, then the backend, both on the same day. An invitation-only plan will already be on sale by then. The new
wizard asks for a date when the plan says it needs one, which the old backend never does, so it is safe to go first. The
other way round, the old wizard would send no date and the new backend would refuse the event.

The rest of the frontend must also work with the old backend: no plan in the billing details, no gift account in the
public answer, no list of problems.

## Found, not in this spec

Checked in the code on 2026-12-29 unless marked. Each needs its own decision.

- The event's invite link refuses guests after an upgrade, and stops at 50 on a plan with no guest limit. Fixed apart, on
  staging since 2026-12-29 (guestwall-be#225).
- Extra storage is sold on a plan with unlimited storage.
- Paid extras can be sold on small plans that can't open them.
- Deleting a plan opens a discount code or add-on limited to it to every plan.
- The last plan in the list is treated as the biggest: guest choices, "Everything in X", the out-of-space message.
- The wizard doesn't name the invitation, Vendors, Gift account, Guest roles or Quiz & Polls on a plan.
- "Most popular" always goes to the second plan.
- Co-host and schedule limits nobody sets are unlimited (both private party plans on production).
- A copy to another event type drops or gains modules without saying which. It is hidden now, so nobody can buy it first.
- Plan descriptions reach the payment page in one language.
- A photo plan with no date can be refunded almost in full after the party (not checked a second time).
