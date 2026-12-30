# Design the invitation before paying

Piece 8 of the [new landing pages](2026-12-29-new-landing-pages-design.md) (decision 1). Design only: nothing is built, and no wording here is approved yet.

**Goal:** a host who has not paid can open, design and fully preview the invitation. Guests cannot see it until it is paid. The landing pages promise "Free until you publish", so they wait for this.

"Draft" below means an event that is created but not paid. Server proof is from guestwall-be `origin/staging` at `a1d763ac`.

## 1. Today

- The wizard's last step creates the draft and goes straight to payment. There is no other way out of it.
- `DraftEventRouteGuard` sends a draft's host back to the manage page from everything except manage, add-ons and checkout.
- Opening the route is not enough. `useFeedEditMode` allows editing only on a published event, and the server reports every module of a draft as unavailable.
- The server already saves a draft's design (section 7).

## 2. Two approaches

**A. Open the real invitation page to the draft's host (recommended).**
The host uses the same editor, setup guide and preview as after payment. The design is saved on the event, so payment publishes exactly what they made.

- For: one editor, nothing to copy, and most of the server work exists.
- Against: the app's "is this module on" check is used in about 100 files, so the change must stay inside the invitation screens.

**B. A separate "try it" editor outside the event, copied in at payment.**

- For: the rules for unpaid events stay as they are.
- Against: two editors to keep alike, and a copy step that can fail right after someone pays. It would also build on the standalone editor, which was dropped from further work on 2026-12-16.

**Recommendation: A.** The rest of this document describes it.

## 3. Which screens open

This applies to a draft whose plan, or chosen add-on, has the invitation. Any other draft works as today.

| Open to the draft's host | Closed until paid |
|---|---|
| The invitation: view, edit, setup guide, themes, preview as a guest | Social Feed: posts, stories, composer |
| Location pages | Gallery, wishbook, playlist, quiz |
| Schedule | Guest list and answers |
| Gift account | Members, co-hosts, vendors |
| Manage, add-ons, checkout (as today) | Invitations and QR, share, announcements |

- The page opens in the Invitation view, with no Invitation / Feed switch.
- A closed address sends the host to manage, as today.
- The preview draws the RSVP form and other guest parts, but nothing in it can be sent.
- Photos: the host uploads their own. The "pick from the gallery" list is empty, because a gallery needs a published event.

**How:** one helper answers "can the host set this up", from a new server field (gap 1). Only the invitation screens use it. `isAvailable` keeps its meaning everywhere else, because guest checks rely on it.

## 4. The host's path

1. **Wizard, last step.** Two ways out: pay now (as today), or design first. Design first needs no consent boxes, because nothing is bought yet. It still needs a signed-in account with a verified email. It is not offered when the event is a gift for someone else.
2. **Landing.** Design first opens the invitation with the setup guide, on the theme picked in the wizard.
3. **Coming back.** The event opens on the invitation, and manage has a link to it.
4. **Paying.** A small bar on the invitation says the event is not published and has the button. While the host edits, the edit bar takes its place.
5. **The button opens the pay panel already on manage.** Price, duration, discount code and consent boxes stay in that one place.
6. **After payment** the host returns to the invitation, now published. Checkout already supports this with `returnTo`. Closing the payment page also returns there, with the design intact.

The existing `EventLifecycleBanner` would show on the invitation too. The new bar replaces it there, so the same fact is not shown twice.

## 5. What guests see before payment

There is normally no link to share: QR and invite links are made only when the event is published, and the share screens stay closed.

| Someone opens | They see |
|---|---|
| A QR or invite link that points at a draft | The existing "This event is not available" page, with no title, photo or date |
| The host's own page address, copied from the browser | The existing "event not found" page: the server refuses, and the app treats that as missing |
| The link preview in a chat app | The generic Storywall preview |

The exact screen for the second row was read from the code only, not tried. It must be tried before release.

## 6. Limits and old drafts

**Photos.** Today one free account can hold about 2.5 GB of invitation photos (5 drafts × 100 photos × 5 MB), and none of it counts toward storage. Proposed:

- 30 invitation photos per draft. The normal 100 applies after payment.
- At most 10 unpaid events per account in 30 days, deleted ones included, because their files are still stored. The limit of 5 open at once stays. The existing message says "delete one to start another", which would be wrong here, so this limit needs its own (wording 9).
- Together these bring the most one account can store down to about 1.5 GB.
- The upload rate limit stays as it is (60 an hour per user).

**Old drafts.** Today they stay forever. Proposed:

- A draft with no change for 90 days is deleted. "Change" includes a design save, not only the event's own details.
- One email 14 days before. Any change resets the 90 days.
- Its files go 30 days later, through the existing purge.
- Never deleted this way: a draft with an open payment, a draft with any past order, a demo event, or a suspended event.
- Drafts that exist on release day start their 90 days that day.

**Price.** The host pays the price on the day they publish, not the day they started.

## 7. Server

Already works on a draft:

| What | Proof |
|---|---|
| Save the design | `EventFeedLayoutService.save`: `requireAvailableForSetup(SAVE_MY_DATE)` |
| Invitation photos | `EventFeedLayoutImageService.upload`: checks only that the caller is a host |
| Cover photo | `MediaService.requireUploadable`: covers skip the published check |
| Schedule | `EventSessionService.requireSessionsEditable`: setup check |
| Gift account | `EventGiftAccountService`: `requireConfigurable(WISHLIST)` |
| Guests kept out of links | `QrLinkService:104`: only `ACTIVE` events resolve |
| Strangers kept out of the event | `EventService.findById`: a draft requires a host |
| Links made only on publishing | `QrLinkDefaultsListener.onEventActivated` |

Gaps:

| # | Gap | Proof | Fix |
|---|---|---|---|
| 1 | The app cannot tell what a draft may set up | `EventService:238-239` sends only `isAvailable` (false on a draft) and `isIncluded` (ignores a module switched off for everyone) | New field `isAvailableForSetup`, from the method that exists at `ModuleAvailabilityService:193` |
| 2 | The setup guide asks for the host's role, and the server refuses it | `MemberRoleService:117-118`: needs a published event | Allow a host's own role on a draft |
| 3 | The photo limit is the same for unpaid events | `EventFeedLayoutImageService:39`: 100 | 30 on a draft |
| 4 | Deleting and recreating drafts gets around the limit of 5 | `EventService:93, 345`; the count skips deleted events | A second limit: 10 in 30 days, deleted ones included |
| 5 | Photos can be added to a deleted event | `EventFeedLayoutImageService:53` uses `requireHost`, which lets a deleted event's host through | Refuse when deleted |
| 6 | Nothing removes old drafts or warns about them | `EventService:342` "never cleaned up"; `MediaPurgeService.purgeExpiredEvents` handles only deleted events | A daily job that marks old drafts deleted, plus the email |
| 7 | A draft is stuck if its plan leaves the menu | `CheckoutService:268` `requirePurchasable`; the host cannot change a draft's plan | Let an existing draft pay for a plan that was taken off the menu, if it still has a price. **Owner decides** |
| 8 | A draft whose date has passed cannot be paid | `CheckoutService:265` `requireSettledSchedule` | None. The app already asks for a new date |

Order: server first, then the app. Without the new field, the app must behave as today.

## 8. Tests

Written before the code.

**Server**

- A draft's host can save the design, photos, cover, schedule, gift account and own role.
- The new field is true on a draft for an included module, and false for one that is not included or is switched off. `isAvailable` stays false.
- A stranger and a signed-out visitor are refused the draft's event, design, photos and public pages.
- Posting, RSVP, invites, co-hosts and guest uploads are still refused on a draft.
- The 31st photo is refused on a draft and accepted after payment.
- The 11th unpaid event in 30 days is refused, deleted ones included. The limit of 5 open at once is unchanged.
- The cleanup skips open payments, past orders, published, demo and suspended events, and a draft changed or paid between the read and the delete.
- One warning email per quiet period, and a change resets it.
- Paying leaves the design unchanged.

**App**

- The guard opens the pages in section 3 and closes each of the others. A draft without the invitation gets today's pages.
- A draft opens in the Invitation view with editing on, and with no switch, composer, share or posts.
- The preview sends nothing.
- Design first works without consent boxes. Pay now still needs them.
- The bar shows on a draft, hides while editing, and is gone after payment.
- Payment and a cancelled payment both return to the invitation.
- An older server without the new field gives today's behaviour.
- Stories for the bar and the wizard's last step.

**By hand on staging, phone and computer**

- Design first, leave, come back, pay, and compare the published page with the preview.
- Open the draft's address signed out, and from a second account.
- One event with the invitation in its plan, and one with it as an add-on.

## 9. Wording to approve

Reused as they are: «Δεν έχει δημοσιευτεί ακόμη» / "Not published yet", «Πληρωμή και δημοσίευση» / "Pay and publish", and the "event is not available" page.

| # | Where | Greek | English |
|---|---|---|---|
| 1 | Wizard, last step, second button | Σχεδιασμός πρώτα, πληρωμή μετά | Design first, pay later |
| 2 | Bar on the invitation, under "Not published yet" | Τη βλέπετε μόνο εσείς. | Only you can see it. |
| 3 | Manage page, link to the invitation | Σχεδιασμός πρόσκλησης | Design the invitation |
| 4 | Photo limit on a draft | Μέχρι τη δημοσίευση μπορείτε να προσθέσετε έως 30 φωτογραφίες. | You can add up to 30 photos until you publish. |
| 5 | Manage page, last 14 days of an old draft | Θα διαγραφεί στις {date} αν δεν γίνει κάποια αλλαγή. | It will be deleted on {date} if nothing changes. |
| 6 | Email subject | Η εκδήλωση «{title}» θα διαγραφεί στις {date} | "{title}" will be deleted on {date} |
| 7 | Email body | Δεν έχει δημοσιευτεί και δεν έχει αλλάξει εδώ και καιρό. Για να την κρατήσετε, ανοίξτε την και κάντε μια αλλαγή ή δημοσιεύστε την. | It isn't published and hasn't changed for a while. To keep it, open it and make a change, or publish it. |
| 8 | Email button | Άνοιγμα εκδήλωσης | Open event |
| 9 | Too many unpaid events in 30 days | Δημιουργήσατε πολλές εκδηλώσεις χωρίς δημοσίευση. Δοκιμάστε ξανά σε λίγες μέρες. | You created too many events without publishing. Try again in a few days. |

## 10. Decisions for the owner

**Answered on 2026-12-30:** approach A. Wording 1 to 4 and 9 approved, with 15 in place of 30 in wording 4. **15 photos** on an unpaid event, and replaced photos don't count (see below). Question 4 is settled by the plan rules, which let an unpaid event pay for its own plan after it leaves the menu; they are now in the December release. Question 2 and wording 5 to 8 come later.

**Replaced photos.** The app never deletes a replaced photo, so today every replacement uses up a place. The host sees one rule: at most 15 photos in the invitation. The server keeps up to 30 files per unpaid event, so replacing and undoing both work, and frees files the saved design hasn't used for a day when it needs room.

The questions as they were asked:

1. Approach A?
2. Delete old drafts after 90 days with one email 14 days before? Other choices: a longer time, or keep them forever.
3. 30 photos on a draft, and 10 unpaid events in 30 days?
4. Can a host still pay for a plan that has left the menu (gap 7)?
5. The wording in section 9.

The December release needs sections 3 to 5 and gaps 1 to 5. The old-draft cleanup (gap 6) can follow, since no draft reaches 90 days before then.
