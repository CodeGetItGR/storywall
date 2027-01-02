# Try a design without an account

Approved by the owner on 2026-12-31, wording included. The lawyer still has to check the policy texts before the release goes live.

**Goal:** a visitor taps "Try it free" on an invitation design and the current editor opens, with no account and no payment. They create an account and pay only when they press Publish.

**Owner's decisions, 2026-12-30:** it opens the new editor, never the old one. The first screen is the setup guide the editor has today. The starting price is shown first, and the plan is chosen at Publish. It ships in the December release; only the gallery pages wait for the next one. The server keeps the visitor's work ("Write the plan", after that recommendation).

This adds to [design before paying](2026-12-29-design-before-paying-design.md), which covers people who already have an account. Read at storywall `d023d74b` and guestwall-be `8559bbf2`, then checked by three reviewers against the code. "Trial" below means the visitor's temporary invitation on our server.

## 1. The path

1. **The button.** The design showing in the showcase, on the home and invitation pages, has one, with the starting price beside it.
2. **The guide.** Names, date and place, photo, text, extras, with the invitation behind them.
3. **The editor.** Today's editor. Everything saves by itself. In place of Save and Cancel there is the saved state and Publish.
4. **Publish.** Today's create wizard opens over the page: plan and duration, any missing detail, account, review and pay.
5. **Live.** After payment the invitation is live as they made it.

Nothing is stored when someone only taps the button. The trial is created at the first thing they save or the first photo they pick. It is created once: later saves and photos wait for that one request.

## 2. The trial on the server

**Two new tables**, `invitation_trials` and `invitation_trial_images`. The old editor's `invitation_drafts` stays as it is: it means "this event's standalone invitation" and skips the feed's rules. The key, claim, revision check and image handling are copied from it.

- **Content:** the design, title, dates, places, reception, reply deadline, cover, the gift account, and whether the guide was closed or finished. It is one encrypted column, so names, places and the IBAN are not readable in the database or its backups.
- **Key:** a random key kept in the visitor's browser, never in the page address. The server stores only its hash. After sign-in only the account opens the trial.
- **Rules:** the design, title, places, dates, reception and deadline are checked by the event's own rules, in shared code, so Publish does not refuse what the editor accepted.
- **A design hidden by an admin later:** a trial, and the event made from it, keep it. It cannot be newly picked. Today the server refuses every save that names a hidden design, so this rule changes for events too.
- **Off switch:** one setting stops new trials and uploads without a deploy. Existing trials still open, save and publish.
- **After Pay:** the row stays 30 days with only the owner and the event's id, so an old tab or a repeated request finds the event.

| Call | Who |
|---|---|
| `POST /api/invitation-trials` | anyone (owned at once when signed in) |
| `GET`, `PUT`, `DELETE /api/invitation-trials/{id}` | key holder or owner |
| `POST /api/invitation-trials/{id}/images` | key holder or owner |
| `POST /api/invitation-trials/{id}/claim` | signed in, with the key |
| `GET /api/invitation-trials` | the signed-in owner's own |

### Limits

| What | Limit | Why |
|---|---|---|
| **Photos in one invitation** | **15, plus the cover** | same as an unpaid event |
| Files stored for one invitation | 30, cover included. At 5 MB each that is 150 MB at the very most | the 15 photos and cover, plus ones they just replaced, so undo works. When full, the oldest replaced file goes, if unused for an hour |
| One photo | JPG, PNG or WebP, 5 MB after the browser shrinks it | today's rule for invitation photos |
| New trials | 20 an hour per address | today's rule for the old editor |
| Photo uploads | 60 an hour and 200 a day, per address or account | a full design needs about 16, and phone networks share addresses |
| Uploads at the same time | 6 for all trials together | visitors must never slow down guests at a live event |
| Storage for **all visitors' invitations added together** | 20 GB | not per invitation: a safety stop for the whole site, in case someone starts thousands of them. Past it uploads pause and texts still save. We get an error at 80% |
| Trials on one account | 2 | owner, 2026-12-31. Unpaid events keep their own limit. Counts only when starting a new one: signing in at Publish is never refused for it |

### How long it is kept

- **No account:** 7 days after the last change.
- **On an account, Pay not pressed:** 30 days after the last change.
- **Pay pressed:** it is now an unpaid event and follows today's rules for those, which are not deleted by themselves.
- A nightly job deletes the files first, then the row. If a file cannot be deleted, the row stays for the next night.
- An upload that ends after its trial was published or deleted, or that cannot be recorded, deletes its own file.
- Both ways an account is removed delete its trials and their files. The account's data export includes them.

## 3. The editor and guide for a visitor

One editor, not a copy. The admin theme editor already runs it on a made-up event with its own way of saving. The visitor gets the same: a stand-in event built from the trial, and one "writer" that sends every save to the trial instead of `/api/events`. Without a writer, every host screen runs today's code.

| | Host | Admin theme editor | Visitor |
|---|---|---|---|
| Names, date, place, cover | yes | no | yes |
| Invitation designs, of the same event type | yes | no | yes |
| Social Feed themes, add-ons, Social Feed sections | yes | no | no |
| Tools the invitation can use | the plan's | the theme's | everything on sale with an invitation for that event type |
| Saves by itself | no | no | yes |
| 15-photo limit | unpaid events | no | yes |
| Links to other event pages | yes | no | no |
| Saved text styles | yes | yes | no (they need an account) |

**The guide has the extras an invitation can have**, with no separate wizard. The questions about the host's role and the partner are left out, because they need an account. Quiz & Polls is left out too: it comes only with Social Feed. A host whose plan has Social Feed still gets that tick, as today.

| Extra | Event types | In the guide | Comes with |
|---|---|---|---|
| Gift | weddings, baptisms, birthdays, baby showers, gender reveals (graduations have none, for any host) | tick and form, as today | every invitation |
| Boy or Girl? | gender reveals | tick | every invitation (new, see below) |

**Priced extras** (owner, 2026-12-31). There is one invitation plan, and everything above is in it. Three extras cost more, and are offered as sections with a price tag:

| Extra | Price tag | What a tap does |
|---|---|---|
| QR photos | the "Invitation + QR" price less the invitation's | picks it |
| Guest book | the "Invitation + guest book" price less the invitation's | adds its section |
| Social Feed | the all-four price less the invitation's | picks it. It brings everything, so the other two then read "Included" |

- They come after the free sections, under "Premium · Extra options", in the guide's last step and in the editor's "Add section" sheet.
- An extra with no price in the price table isn't offered. Where two extras together have no price of their own, the second one's tag is what it really adds.
- A paid host is offered a tool's add-on instead of a bigger plan where the add-on costs no more, and the full package where that costs less than one extra. An event on a plan made by hand keeps the add-ons it was always offered. Nobody pays more than the full package: when what is picked costs more apart, they get the full package.
- **Everyone sees them:** people trying a design, people creating an event the ordinary way (at the plan step), and hosts who already paid. For a host a tap opens today's upgrade payment for the difference. Only the event's first host can pay, so only they see them, and not on an unpaid event, whose plan can't change.
- Premium sections or tools added later go in the same list (`PRICED_EXTRAS` in `lib/invitationExtras.ts`).
- Behind it each mix is still a plan of its own in the price table, so storage, extensions and refunds work as they do today.

**Boy or Girl? on an invitation without Social Feed** (owner, 2026-12-31). Today only members of the event can vote, and an event without Social Feed has no guest members. So these guests vote the way they already answer the RSVP there: from the invitation's link, with their name and no account.
- One tap on Boy or Girl, then the name. The counts show after voting, as today. The browser remembers the vote, and voting again from it changes it.
- The host sees names and votes on today's page, and sets the closing time there. Extra questions stay with Social Feed.
- The same protection as the RSVP: a limit per address and a trap for bots. As with the RSVP, nobody checks that the name is real.
- Events with Social Feed keep today's voting, for members only.

**Details**
- **Pages:** `/try?design=<slug>`, then `/try/<id>` once something is saved. The address changes in place, with the same screen still open, so no step or typed text is lost and phone Back goes one step back.
- **Reload:** during the guide it starts again with what was saved. After the guide the editor opens.
- **Same design again:** the unfinished invitation opens. Signed out, the browser remembers which design each key belongs to; signed in, the account's trials are checked first. Another design starts its own.
- **Two tabs:** the older one is told there are newer changes, with today's message.
- **First photo:** before the photo picker opens, a visitor without an account ticks the sign-up checkbox (Terms, Community Guidelines, Privacy Policy, 18 or over). The one used for QR photos says 16, which does not match our policies, so it is not used here. The server requires it and records the versions.
- **The editor's tour** starts after the guide. Its "Save your changes" step is replaced by the existing "Publish your invitation" step.
- **Publish** stays visible on phone and computer, also in the preview. It waits for photos still uploading and for the last save. If that fails, the visitor stays in the editor with the error.
- **Language:** the button carries the landing page's language and `/try` opens in it, as shared links do. Otherwise a Greek page on an English browser would write English headings into the invitation.
- **Admins** can try a design but get no Publish, because the wizard already sends them to the console. The editor and the guide's last screen say so (section 13).

## 4. Publish, account, pay

`/try` opens today's create wizard with the trial. The first step has a close button that returns to the editor.

| Step | When it shows |
|---|---|
| Event type, theme, gift, "design first" | never, and any old answers to them are ignored |
| Plan and duration | always. Only plans of that event type that include the invitation, schedule and RSVP, and have room for the reception. See "Extras and the plan" |
| Details | only when the title, date or place is missing or not allowed |
| Account and email code | only when needed, as today |
| Review and pay | always, as today |

**Details typed here** are saved to the trial first, and Pay takes title, dates, places and deadline only from the trial. If the date changes, the reception moves with it, and a reply deadline that is no longer before the event is cleared. Example names are only drawn, never stored, so they can never be published.

**Extras and the plan**
- There are no plans to compare. The step shows the invitation, its price and how long it stays online, then the priced extras to tick or untick, then the total. The extras picked in the guide and the editor are already ticked.
- Social Feed keeps its question about the number of guests.
- Where a mix costs less than its parts, the total shows what they save.
- The ordinary create wizard works the same way: its "Invitation" choice has the extras, and the mixes are no longer choices of their own. Social Feed, QR photos and the guest book are still sold alone there.
- A guest book section that isn't paid for is left out of the invitation at Pay.

**Combinations are options, not rules.** Which ones to sell, and at what price, is for the owner and the designer to decide, also after this is built. The price table gets three more rows for each event type, next to "QR + guest book", which already works this way: Invitation + QR, Invitation + guest book, Invitation + QR + guest book.

| To sell it like this | In the price table |
|---|---|
| Social Feed as the only extra | leave the three rows without a price |
| QR photos and the guest book too, prices added up | press "Add up the prices", which fills a row from the single products |
| A price of its own for an extra | type any price: the tag is the difference from the invitation |
| Different choices for each event type | each type has its own table |

- A row without a price is not offered anywhere: wizard, landing page, or upgrade.
- Today's price table rules cover them: a combination must cost more than each thing in it and less than all four, and have at least as much storage.
- **Adding later** uses today's upgrade, which charges the difference.
- **Why not add-ons:** today's add-ons bring no storage, so QR photos would have to fit in the invitation's 5 GB, and an admin would set them up again after every new price table.

**The wizard's answers** are kept separately for each trial. Today all runs share one place, so a half-filled "Create event", even a gift, would leak into this one. Logging out clears them all.

**Signing in**
- The page keeps the work and the key in memory. After sign-in it moves the trial to the account first, and only then may it reload for the account's language.
- Review and Pay wait for that move. If it fails, "Try again" shows.

**Pay**
- It creates the event and moves the design and gift account onto it in one step on the server. Either everything moves or nothing does. Payment opens only after that succeeds.
- Photos keep their ids and files. The cover becomes the event's cover photo: same file, new id, same position and zoom.
- Pressing twice, two tabs, or a lost connection give the same event, never two. This is checked before the limit on unpaid events.
- Only the owner's own create call accepts a trial. The admin's create does not.

**No wrong charge**
- Today's wizard makes a second unpaid event when the plan changes. Here it must not, because the design has already moved. Once the event exists the plan is locked, also after a reload or in another tab. The duration can still change.
- A repeated Pay that names another plan is refused, and the wizard shows the event's real plan and price.
- Before payment opens, the site compares the event's duration, title, dates and place with the review and saves any difference, also after a reload. If that save fails, payment does not open.

**Afterwards**
- **Payment cancelled, or Back:** they return to their invitation, unpaid, with "Not published yet" and "Pay and publish" as today.
- **`/try/<id>` of a trial that became an event** takes its owner to that event's invitation, from any tab.
- **The guide** does not open again. Its mark moves to the event with the design.
- **Coming back:** signed out, the same browser works for 7 days. Signed in, Home lists each unfinished invitation on any device, with Continue and Delete. Delete asks first.

## 5. The buttons and the price

- One button for the design that is showing, under its picture. The small pictures only choose a design, as today.
- The showcase changes design by itself every 3.8 seconds. It stops as soon as someone touches it, points at it or reaches it with the keyboard, so the button always opens the design they saw.
- **Price:** the lowest 12-month price of a plan that includes the invitation, for that design's event type, with any sale taken off. "From" shows only when there is more than one price, as on the rest of the page. Unknown price: no price line.
- **At Publish** the plan step opens on that same plan at 12 months, so the visitor first sees the price from the button, unless they picked a priced extra, which is ticked there with its price. Shorter durations may cost less. After a price change the landing page can be up to 5 minutes behind; the plan step always shows the current price.
- **No button** when no plan with the invitation is on sale for that event type, or when hosts cannot pick designs for it yet (parties, social events and reunions, until their designs are ready).
- The other "Try it free" buttons on the pages keep opening the create wizard.
- On staging, the gallery and design pages' "Try it free" open this flow too. Nothing links to the old editor any more; its code goes in a later release.
- **Counting:** the button counts as a landing create click, placement `themes`. `/try` counts steps without cookies and never sends a design, id, key or text. It does not load the ad and analytics tags.
- **SEO:** `/try` is noindex, blocked in robots, not in the sitemap, and linked with nofollow. No title, description or heading changes. No blockers expected.

## 6. When visitors will see it

The new landing pages are in the December release but stay hidden on production until a small follow-up PR shows them, after the prices are saved there. The buttons live on those pages, so they appear at the same moment. Until then production shows today's home page and `/try` is not found.

Production also has no invitation designs yet. Before the pages are shown, an admin must add the designs and at least one plan with the invitation for each event type. The three combinations are optional.

## 7. Wording (approved 2026-12-31)

### New

| # | Where | Greek | English |
|---|---|---|---|
| 1 | Button on a design (same words as the page's other buttons) | Δοκίμασε δωρεάν τώρα | Try it free |
| 2 | Price beside it (same words as elsewhere on the page; with one price, only the amount) | από {price} | from {price} |
| 3 | Editor, signed out only | Κρατάμε την πρόσκληση για 7 ημέρες από την τελευταία αλλαγή. Ανοίγει μόνο από αυτόν τον browser. | We keep the invitation for 7 days after your last change. It opens only in this browser. |
| 4 | Invitation that can't be opened, title | Δεν μπορούμε να ανοίξουμε αυτή την πρόσκληση | We can't open this invitation |
| 5 | Same screen, signed out | Αν έχετε λογαριασμό, συνδεθείτε. Χωρίς λογαριασμό, οι προσκλήσεις διαγράφονται 7 ημέρες μετά την τελευταία αλλαγή. | If you have an account, sign in. Without one, invitations are deleted 7 days after the last change. |
| 6 | Same screen, signed in | Όσες δεν δημοσιεύονται διαγράφονται 30 ημέρες μετά την τελευταία αλλαγή. | Unpublished invitations are deleted 30 days after the last change. |
| 7 | Same screen, button | Ξεκινήστε από την αρχή | Start again |
| 8 | Browser that cannot remember it | Αν κλείσετε τη σελίδα, η πρόσκληση θα χαθεί. | If you close this page, your invitation will be lost. |
| 9 | Home, heading | Προσκλήσεις που δεν τελειώσατε | Unfinished invitations |
| 10 | Home, date on each | Θα διαγραφεί στις {date} αν δεν γίνει κάποια αλλαγή. | It will be deleted on {date} if nothing changes. |
| 11 | Delete, title | Διαγραφή πρόσκλησης; | Delete invitation? |
| 12 | Delete, text | Η πρόσκληση και οι φωτογραφίες της διαγράφονται. Δεν μπορεί να αναιρεθεί. | The invitation and its photos are deleted. This can't be undone. |
| 13 | Photo uploads paused, or no room for another file yet | Δεν μπορείτε να ανεβάσετε φωτογραφίες αυτή τη στιγμή. Δοκιμάστε ξανά αργότερα. | You can't upload photos right now. Try again later. |
| 14 | New trials switched off | Δεν μπορείτε να ξεκινήσετε νέα πρόσκληση αυτή τη στιγμή. Δοκιμάστε ξανά αργότερα. | You can't start a new invitation right now. Try again later. |
| 15 | Third unfinished invitation on an account | Έχετε ήδη 2 προσκλήσεις που δεν τελειώσατε. Διαγράψτε μία για να ξεκινήσετε νέα. | You already have 2 unfinished invitations. Delete one to start another. |
| 16 | Pay could not create the event | Κάτι δεν πήγε καλά και δεν χρεωθήκατε. Η πρόσκλησή σας είναι αποθηκευμένη. Δοκιμάστε ξανά. | Something went wrong and you haven't been charged. Your invitation is saved. Try again. |
| 17 | Another plan was already chosen for this invitation | Έχετε ήδη επιλέξει πλάνο για αυτή την πρόσκληση. | You already chose a plan for this invitation. |
| 19 | Names of the combinations | Προσκλητήριο + QR · Προσκλητήριο + ευχολόγιο · Προσκλητήριο + QR + ευχολόγιο | Invitation + QR · Invitation + guest book · Invitation + QR + guest book |
| 20 | Price table, button that fills a combination | Άθροιση τιμών | Add up the prices |
| 21 | Heading over the priced extras (the landing page's own words) | Premium · Επιπλέον επιλογές | Premium · Extra options |
| 22 | An extra that comes with another (the plans page's own word) | Περιλαμβάνεται | Included |
| 23 | Text taken from the date and place, for someone trying a design. Hosts keep today's words | Έρχεται από τα στοιχεία που δώσατε. [Αλλαγή] | This comes from the details you gave. [Change] |

### Reused as they are

Publish «Δημοσίευση», «Αποθήκευση…», «Αποθηκεύτηκε», «Δεν αποθηκεύτηκε», «Δοκιμάστε ξανά», «Συνέχεια», «Διαγραφή», «Ακύρωση», «Σύνδεση», the 15-photo message, the photo errors, the newer-changes message, "No plan includes the invitation yet", the sign-up checkbox, the "Publish your invitation" tour step, the names of the extras, the RSVP form's name field, today's Boy or Girl? words, all guide texts and all wizard texts.

### Policies (new dated versions, Greek and English, for the lawyer to check)

**Privacy Policy, new part after "QR Photo Upload without an account":**

> **Σχεδιασμός πρόσκλησης χωρίς λογαριασμό.** Όταν σχεδιάζεις μια πρόσκληση πριν δημιουργήσεις λογαριασμό, κρατάμε το σχέδιο, τα στοιχεία που γράφεις και τις φωτογραφίες που ανεβάζεις, ώστε να μπορείς να συνεχίσεις. Ανοίγει μόνο με το κλειδί που αποθηκεύεται στον browser σου. Όταν συνδεθείς, η πρόσκληση περνά στον λογαριασμό σου. Για να περιορίζουμε την κατάχρηση, μετράμε προσωρινά τα αιτήματα ανά διεύθυνση IP. Η μέτρηση κρατιέται μόνο στη μνήμη του διακομιστή και δεν αποθηκεύεται.

> **Designing an invitation without an account.** When you design an invitation before creating an account, we keep the design, the details you type and the photos you upload, so you can continue. It opens only with the key stored in your browser. When you sign in, the invitation moves to your account. To limit abuse, we briefly count requests per IP address. The count is kept only in the server's memory and is not stored.

**Privacy Policy, smaller additions:**

| Part | Greek | English |
|---|---|---|
| 2, who it covers | όσους σχεδιάζουν πρόσκληση χωρίς λογαριασμό | people who design an invitation without an account |
| 22, legal bases | **Σχεδιασμός πρόσκλησης χωρίς λογαριασμό** (σχέδιο, στοιχεία, φωτογραφίες): ενέργειες που ζητάς πριν από τη σύναψη σύμβασης. | **Designing an invitation without an account** (design, details, photos): steps you ask for before entering a contract. |
| 27, how long | **Προσκλήσεις που σχεδιάζεις πριν δημιουργηθεί εκδήλωση:** χωρίς λογαριασμό διαγράφονται 7 ημέρες μετά την τελευταία αλλαγή, και σε λογαριασμό 30 ημέρες μετά. | **Invitations you design before an event is created:** without an account they are deleted 7 days after the last change, and on an account 30 days after it. |

**Privacy Policy, at the end of the "RSVP" part:**

> Όταν ψηφίζεις στο «Αγόρι ή κορίτσι;» χωρίς λογαριασμό, κρατάμε το όνομα και την ψήφο σου. Τα βλέπουν οι διοργανωτές.

> When you vote in Boy or Girl? without an account, we keep your name and your vote. The hosts can see them.

**Terms of Use, part 2, after the QR Photo Upload sentence:**

> Το ίδιο ισχύει για όποιον ανεβάζει φωτογραφίες σε πρόσκληση που σχεδιάζει χωρίς λογαριασμό. Καταγράφουμε την έκδοση που αποδέχθηκε και τη δήλωσή του ότι είναι 18 ετών και άνω.

> The same applies to anyone who uploads photos to an invitation they design without an account. We record the version they accepted and their confirmation that they are 18 or over.

**Cookie Policy, what stays on the device:** the opening sentence says nothing in the list is sent to us, with two exceptions. It gains a third: «το κλειδί πρόσκλησης» / "the invitation key". New items:

> **storywall.invitationTrials:** το κλειδί για κάθε πρόσκληση που σχεδιάζεις χωρίς λογαριασμό, ώστε να μπορείς να συνεχίσεις. Αποστέλλεται σε εμάς όταν ανοίγεις ή αλλάζεις την πρόσκληση. Διαγράφεται όταν συνδεθείς και δεν χρησιμοποιείται μετά από 7 ημέρες χωρίς αλλαγή.

> **storywall.invitationTrials:** the key to each invitation you design without an account, so you can continue. It is sent to us when you open or change the invitation. Deleted when you sign in, and not used after 7 days without a change.

> **storywall.createEventWizard.(id):** οι απαντήσεις σου όταν δημοσιεύεις μια τέτοια πρόσκληση. Ισχύουν τα ίδια με το storywall.createEventWizard.

> **storywall.createEventWizard.(id):** your answers when you publish such an invitation. The same rules apply as for storywall.createEventWizard.

**Two more lines and a fourth exception, «το κλειδί ψήφου» / "the vote key"** (approved 2026-12-31). The first describes something that is live today and was missing:

> **storywall.publicRsvp.(id):** η απάντησή σου στην πρόσκληση μιας εκδήλωσης χωρίς λογαριασμό, ώστε να τη βλέπεις όταν ξανανοίγεις τον σύνδεσμο.

> **storywall.publicRsvp.(id):** your answer to an event's invitation without an account, so you see it when you open the link again.

> **storywall.guestVote.(id):** το κλειδί για την ψήφο σου στο «Αγόρι ή κορίτσι;» χωρίς λογαριασμό, ώστε να μπορείς να την αλλάξεις. Αποστέλλεται σε εμάς όταν ανοίγεις την πρόσκληση ή ψηφίζεις.

> **storywall.guestVote.(id):** the key to your vote in Boy or Girl? without an account, so you can change it. It is sent to us when you open the invitation or vote.

The existing line about backups (up to 3 months) covers trial photos too.

## 8. Build order

Each piece is tested before the next one uses it. The buttons come last, so they can be held back if anything is not ready.

| # | Piece | Where |
|---|---|---|
| 1 | Shared design checks, taken out of the event's save. Behaviour stays the same, except that a saved design hidden later can still be saved | server |
| 2 | Trials: tables, calls, photos, limits, off switch, nightly cleanup, both account removals | server |
| 3 | Pay: create the event and move the trial onto it in one step | server |
| 3a | Three combination rows in the price table, and the invitation page's "when added to your invitation" prices read from them. A card with nothing on sale shows no price | both |
| 3b | Boy or Girl? in every invitation plan, with voting from the link | both |
| 4 | Editor and guide accept another way of saving; tests first pin what hosts and admins have today | site |
| 5 | The `/try` pages: guide, editor, saving, language, two tabs, can't be opened | site |
| 6 | Publish through the wizard: per-trial answers, extras and the plan, locked plan, account, payment, return | site |
| 7 | Unfinished invitations on Home | site |
| 8 | Buttons and price on the landing pages; staging's design pages point here | site |
| 9 | Policies, then both release PRs: new commits, all checks again, new test cases, and the lines this work makes untrue (policy version, migration range, what the hidden landing pages wait for) | both |

The server goes to staging and production before the site.

## 9. Tests

Written before the code.

**Server**
- A wrong key, no key, an expired trial and another account all get "not found".
- The same documents, good and broken, get the same answer from the trial and the event.
- Moving a trial: design, photos, cover with its position and zoom, reception and deadline arrive. A failure at any point leaves no event and an unchanged trial.
- The same request twice, and twice at once, gives one event, also at the limit of unpaid events. With another plan it is refused.
- An extra unticked at Publish isn't on the event, so guests don't see its section. Ticking the guest book at Publish puts its section on the invitation at once, and unticking it takes it out.
- Each combination gives exactly its products' tools and its own storage. Without a price it is not sold. Existing price tables, plans and sold events stay as they are.
- A vote from the link: saved with its name, changed by the same browser, refused after closing, on a hidden event, or without the tool. The counts are not sent before a vote. Members' voting is unchanged.
- The gift account moves whole, with today's IBAN check.
- A design or theme picture hidden or removed since still moves.
- Every limit in section 2, and one past it. Signing in with 2 trials already on the account still works.
- Cleanup deletes files before rows, skips a trial saved a moment ago, and never deletes a photo that moved to an event. A late upload leaves no file behind.
- The admin's create refuses a trial. Creating an event without a trial behaves exactly as before.
- Names, places and IBAN are unreadable in the stored row. Logs hold no key, name or title.

**Site**
- Host and admin editing are unchanged, setting by setting.
- The guide and editor for a visitor make no request that needs an account.
- Saving the first step keeps the guide on the next one; phone Back then goes one step back.
- **Pay refused, reload, change the duration, Pay:** the new duration is charged. The plan cannot change.
- Payment never opens when the move, or the last save before it, failed.
- A gift answer from an ordinary "Create event" never reaches a trial's event.
- Signing in to an account in another language loses nothing, also in a browser that cannot remember the key.
- A Greek page on an English browser gives a Greek invitation, and the reverse.
- Each mix of ticked extras opens on the cheapest choice that covers them, and the total shown is the total charged.
- Example names never reach the wizard or the event.
- The price beside the button equals the 12-month price of the plan the wizard opens on, for each event type.
- Touch, mouse and keyboard each stop the showcase, and the link keeps the design on screen.
- `/try` is closed while the new landing pages are hidden, and never in the sitemap.

**By hand on staging, phone and computer**
- Signed out: pick a design, guide, photos, reload, Publish, email sign-up, pay. Again with Google, and already signed in.
- A wedding and a baptism, with different prices.
- Cancel the payment, come back, pay. The owner makes the test payments.
- iPhone Safari and Android Chrome: choosing photos, leaving to another app and returning.
- The host and admin editor cases already in #495, again.

## 10. Risks

- **The December release waits for this**, and both release PRs must be tested again.
- **It touches paying.** The rules under "No wrong charge" are tested first and tried by hand on staging.
- **People without an account can upload photos.** Each invitation holds 15 photos and a cover. The off switch, the 20 GB stop for all visitors together and the limit of 6 uploads at once ship with it. No automatic check looks at what a photo shows, as with QR uploads today; only the key holder can see it until it is published.
- **The cleanup runs only where the server's scheduled jobs are switched on.** This must be checked on production.
- **Clearing the browser before signing up loses the invitation.** Wording 3 says it opens only in this browser.
- **The editor is shared** with hosts and admins, so piece 4 starts with tests of today's behaviour.

## 11. Left for later

Changing plan after pressing Pay, extra Boy or Girl? questions without Social Feed, buying a tried design as a gift, a reminder email, opening a trial on another device before sign-up, the other "Try it free" buttons, and deleting the old editor.

## 12. Owner's answers, 2026-12-31

1. The full plan is the discount. Quiz & Polls comes only with Social Feed. Boy or Girl? is only for gender reveals, with the invitation or Social Feed.
2. Guests vote in Boy or Girl? with just their name.
3. 7 days without an account, 30 days with one.
4. The plan is locked after Pay; only the duration can change.
5. The limits in section 2, with 2 unfinished invitations per account.
6. The 20 short texts as written, and the policy texts on staging until the lawyer has checked them.

Still open, and not needed for building: which combinations to sell and at what price (owner and designer).

## 13. The guide's end and map links (owner, 2027-01-01)

The guide ended on a screen with only "See the invitation", so Publish was easy to miss and nothing offered an account.

- **Last screen of the guide, visitors:** Publish first, then "See the invitation", then a link to keep it on an account. Publish saves, closes the guide and opens the plan step over the editor, so closing the plans leaves the visitor there. The editor's tour waits until the plans close.
- **Save to my account:** also under the 7-day note in the editor. It saves, goes to sign in or sign up, and comes back to the same invitation, which moves to the account as in section 4. Not shown when signed in, or when the browser can't keep the invitation (leaving the page would lose it).
- **If the save fails:** Publish and the link open the editor, which says what wasn't saved and has Retry.
- **On an account:** the editor says how long it is kept there. **An admin** is told they can't publish, in place of that note and of Publish.
- **Map links, hosts and visitors:** the guide asks for a Google Maps link under the address of the ceremony, the reception and each place to stay, with the editor's existing texts. Optional. A pasted link stays when the name or the address changes. A search link we made shows as an empty field and follows the name and address.

| Where | Greek | English |
|---|---|---|
| Link, guide's end and editor | Αποθήκευση στον λογαριασμό μου | Save to my account |
| Editor, on an account | Η πρόσκληση είναι στον λογαριασμό σας. Αν δεν τη δημοσιεύσετε, διαγράφεται 30 ημέρες μετά την τελευταία αλλαγή. | The invitation is in your account. If you don't publish it, it's deleted 30 days after your last change. |
| Admins, guide's end and editor | Οι διαχειριστές δεν μπορούν να δημοσιεύσουν από εδώ. | Admins can't publish from here. |
