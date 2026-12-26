# Setup wizard for baptisms and other events

Piece F of [the shared design](2026-12-22-ready-invitation-design.md). It extends the wedding wizard (piece B, `docs/superpowers/specs/2026-12-22-invitation-setup-wizard-design.md` on `claude/invitation-setup-wizard-9daf22`). The bar, the screen, saving, Back, Skip and Close, the reception question and the opening rules are that spec's and are not repeated here.

The owner approved the pictures, all the wording below and this spec on 2026-12-22. **No code until the wedding wizard is on `staging`.**

## Which events get it

| Event type | Wizard | Themes on staging |
|---|---|---|
| Baptism | yes | Safari, Swan (Κύκνος), Princess (Πριγίπισσα, without artwork of its own) |
| Birthday | yes | none |
| Baby shower | yes | none |
| Gender reveal | yes | none |
| Graduation | yes | none |
| Private party, social event, reunion | no | none |

The last three can't have Save my date today (the backend's `SAVE_MY_DATE_EVENT_TYPES`), so there is no invitation to set up. Opening it to them is a separate decision.

Where there is no theme, the invitation uses the designed default look of KAN-346. The approved picture for these types shows the steps on plain colours; its colours are not a design to copy.

## Steps

| | Baptism | Birthday, baby shower, gender reveal | Graduation |
|---|---|---|---|
| 1 | The baby's name | The event's name | The event's name |
| 2 | Date, time, church; optional reception | Date, time, one place | Date, time, one place |
| 3 | The baby's photo | A photo | The graduates |
| 4 | Invitation text | Invitation text | Invitation text |
| 5 | Extras | Extras | Extras |

### 1. Name

One field, holding the event's own title. It opens filled in (owner: the event's name already is the baby's name) and saves to `title`. There is no second copy: the invitation's top and the `baby` section already follow the title.

- The title is shown and saved whole. It is never split at "&": "Άννα & Μαρία" can be twins.
- An emptied field changes nothing. The event keeps its name.
- A family that keeps the name secret names the event something else. There is no separate switch.

### 2. When and where

As for weddings, prefilled from the event. The place is the main session.

- **Baptism:** the reception checkbox works as for weddings. A newly ticked reception starts at 14:00, or at 21:00 when the baptism itself is at 14:00 or later (owner, 2026-12-24).
- **All others:** no reception checkbox. A graduation's dinner is also a secondary session, so the wizard must neither show nor delete it. It stays in the schedule.

### 3. Photo or graduates

- **Photo:** the event's cover, as for weddings.
- **Graduates:** they already take the banner's place on a graduation (KAN-306), so a photo here would never be seen. The step edits `feedCover.data.graduates`: name, degree and photo for each, up to 10. One is open at a time and the others are rows with a pencil, as in the FAQ form. The bin appears when there is more than one. Rows with nothing in them are dropped. A graduate's facts and university are kept but not shown; they are edited in the editor.
- With 10 graduates "Add graduate" goes away.

### 4. Text

As for weddings, from the ready-text library for the event's type and language. The library is empty on staging for all these types, so the approved texts below must be entered there. Until then the step shows only "Write your own".

### 5. Extras, in this order

| Baptism | Birthday, graduation | Baby shower, gender reveal |
|---|---|---|
| RSVP | RSVP | RSVP |
| Schedule | Schedule | Schedule |
| Contact | Contact | Contact |
| Parents | Accommodation | Accommodation |
| Godparents | Gallery | Gift |
| Accommodation | FAQ | Gallery |
| Gift | | FAQ |
| Gallery | | |
| FAQ | | |

These match what each type can add in the feed (`lib/feedAddList.ts`), which is why birthdays and graduations have no gift.

- **Contact** is one person: phone, Instagram, email, in the `contact` section.
- **Parents** is `parentsPhoto`: dad's name and mom's name. The labels already in the section stay.
- **Godparents** is `godparents`: one "Full name" field a person, with "Add godparent" and a bin, as the sponsors have.
- Older kinds that hold parents and godparents together (`parentsSimple`, `parents`) count as Parents, and are only shown or hidden.
- **RSVP, Schedule, Accommodation, Gift, Gallery, FAQ** are the wedding forms, unchanged.

## The picture scrolls

Owner: "In the preview of each section, if you have to scroll, allow scrolling. Don't lock it, or else it feels broken."

When a section is taller than its space, the picture half scrolls by itself, on phone and desktop. Text fades out under the progress line, and scrolling stops at the picture's edge instead of moving the sheet. Its buttons and fields still do nothing. A grid of many graduates scrolls too, so its photos keep a readable size. This applies to weddings as well; that session has been told.

## What changes in the wedding wizard's code

One entry per type in `lib/invitationSetup/config.ts`. On that branch as of today, these parts are wedding-only and need to follow the type:

1. **Names.** `readNames`, `joinNames` and `namesPatch` always split and join a pair. A single-name type reads and writes the title whole.
2. **Reception.** `receptionChange` deletes the secondary session when the values have no reception. For a type without the checkbox it must return `none`, or finishing step 2 would delete a graduation's dinner. `DEFAULT_RECEPTION_TIME` depends on the type.
3. **Contact.** `PLACES.contact` adds a `coupleContact` when there is none. These types need `contact` first, with its own form.
4. **Step 3** is a photo or the graduates, by type.
5. **Extras.** A new `godparents`, and a Parents form with one name for each parent instead of a side for each partner. `setPartnerNames` runs for weddings only.
6. **Labels** by type: the step headings and the place's name.

The Overview's "Invitation guide" button and opening by itself follow from having an entry.

## Wording

### New, approved

| Where | EL | EN |
|---|---|---|
| Baptism, step 1 | Το όνομα του μωρού | Your baby's name |
| Baptism, step 2, place | Εκκλησία | Church |
| Baptism, step 3 | Η φωτογραφία του μωρού | Your baby's photo |
| Graduation, step 3, line | Μπαίνουν στην κορυφή της πρόσκλησης. | They go at the top of the invitation. |

### Existing words

| Where | EL | EN |
|---|---|---|
| Birthday, step 1 | Όνομα γιορτής | Celebration name |
| Baby shower, gender reveal, step 1 | Τίτλος εκδήλωσης | Event title |
| Graduation, step 1 | Όνομα εκδήλωσης | Event name |
| Birthday, baby shower, gender reveal, place | Τοποθεσία | Location |
| Graduation, place | Τοποθεσία ορκωμοσίας | Ceremony location |
| Graduation, step 3 | Απόφοιτοι, Πτυχίο, Προσθήκη αποφοίτου | Graduates, Degree, Add graduate |
| Baptism, extras | Γονείς, Νονοί, Ο μπαμπάς, Η μαμά | Parents, Godparents, Dad, Mom |

Everything else, including step 3's heading and line for the types with a photo, is the wedding wizard's wording. Where that wizard replaced a word of its preview with an existing label, so does this one.

### Ready texts, approved

For the admin library, one entry per language.

| Type | EL | EN |
|---|---|---|
| Baptism | Με χαρά σας προσκαλούμε στη βάπτιση του παιδιού μας. | We are happy to invite you to our child's baptism. |
| Baptism | Βαφτίζομαι και σας θέλω όλους εκεί! | I am getting baptised and I want you all there! |
| Baptism | Η χαρά μας θα είναι ακόμη μεγαλύτερη μαζί σας. | Our joy will be even greater with you there. |
| Birthday | Σας περιμένουμε να γιορτάσουμε μαζί! | Come and celebrate with us! |
| Birthday | Μεγαλώνω έναν χρόνο και σας θέλω όλους εκεί! | I'm turning a year older and I want you all there! |
| Birthday | Τούρτα, μουσική και καλή παρέα. Λείπετε μόνο εσείς! | Cake, music and good company. All that's missing is you! |
| Baby shower | Περιμένουμε το μωρό μας και θέλουμε να το γιορτάσουμε μαζί σας. | We are expecting our baby and want to celebrate with you. |
| Baby shower | Λίγο πριν έρθει το μωρό μας, ελάτε να γιορτάσουμε μαζί! | Just before our baby arrives, come and celebrate with us! |
| Baby shower | Η οικογένειά μας μεγαλώνει και σας θέλουμε κοντά μας. | Our family is growing and we want you with us. |
| Gender reveal | Αγόρι ή κορίτσι; Ελάτε να το μάθουμε μαζί! | Boy or girl? Come and find out with us! |
| Gender reveal | Το μεγάλο μυστικό αποκαλύπτεται και σας θέλουμε εκεί! | The big secret is coming out and we want you there! |
| Gender reveal | Θα το μάθουμε όλοι την ίδια στιγμή. Μη λείψετε! | We will all find out at the same moment. Don't miss it! |
| Graduation | Με χαρά σας προσκαλούμε στην ορκωμοσία μας. | We are happy to invite you to our graduation. |
| Graduation | Τα καταφέραμε! Ελάτε να το γιορτάσουμε μαζί. | We made it! Come and celebrate with us. |
| Graduation | Μετά από χρόνια προσπάθειας, ήρθε η ώρα να γιορτάσουμε. Σας θέλουμε δίπλα μας! | After years of hard work, it is time to celebrate. We want you with us! |

## Testing

- **Unit:** each type's steps and extras; a title with "&" stays whole; an emptied name changes nothing; a graduation's secondary session survives step 2; a baptism's new reception starts at 14:00; contact adds `contact`, not `coupleContact`; graduates keep their facts and university, and empty rows are dropped.
- **Stories:** each type's step 1 and step 5, the graduates step with 1, 4 and 10 graduates, and the Parents and Godparents forms. Phone and desktop, Greek and English.
- **By hand on staging:** one event of each type, signed in, from first opening to the finished invitation. Also scroll the RSVP form inside the picture on a real iPhone and Android phone.

## Not included

Save my date for private parties, social events and reunions; themes for the types without one; a backend change; photos of parents and godparents, the baby's message, a graduate's facts and university (all in the editor).
