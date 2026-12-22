# Staging test cases (draft, staging → main, December 2026)

A full test pass of everything on `staging` that `main` doesn't have yet. It isn't a release PR yet: the point is to find what's broken while it's still cheap to fix.

**Scope** (from `release-scope.mjs`, 2026-12-11):
- **storywall:** 91 PRs, from #386 to #486, at staging commit `58c80124`.
- **guestwall-be:** 27 PRs, from be#164 to be#196, at staging commit `8a46f8d2`, with migrations V231–V240.
- **Not in scope:** #398 (KAN-252 Baptism page) and be#80 (marketing insights) are still open.

Run on https://staging.storywall.gr.

**Section A run** 2026-12-11 on staging `58c80124`+ (#486), owner's account as host of "QA throwaway full", in the browser pane. Left on that event: theme Γάμος 001, Contact (test phone) first then RSVP, a hidden Gift, Music and Gallery blocks, an invitation text "QA test text" in coral, and an FAQ row "QA question?".

**Findings outside the A cases** (phone width):
- In Social Feed edit mode the old tab bar (Αρχική, Μουσική, share, settings, menu) comes back instead of the new bar.
- The "Πρόσκληση" tile links to invite.staging.storywall.gr, which has no DNS record (does not resolve). The same invitation opens at staging.storywall.gr/save-my-date/i/<slug>.
- On that invitation page the browser blocks fetching the theme pictures from R2 (Content Security Policy connect-src). The pictures still show.
- RSVP does not show for the host in Invitation view or in the guest preview, only in edit mode. To confirm it is meant to.
- A23 reproduced: switching to Γάμος 001 again hid Contact.
- The host still sees the quick tiles (Πρόσκληση, Κοινοποίηση) under the composer in Social Feed (I6 says they go).
 **M** = phone (390px), **D** = desktop (1280px). An empty result cell means the case hasn't been run.

**Hidden on production** until a flag flips. Mark these cases **S** (staging only):
- `FEED_EDITOR_LAUNCHED` = false: saved feed layouts, edit mode, the Invitation | Social Feed switch, and the signed-out feed on the join link.
- `SAVE_MY_DATE_LAUNCHED` = false.
- The Graduation occasion page has `launched: false`. The event type itself can be created on staging.

**Still changing:** KAN-320 (the phone bar, #481/#484/#485/#486) and KAN-328 (Save my date host pages, #479). Run sections H and I last.

**Accounts** (which test account plays each role is still to be confirmed):

| Role | What it needs |
|---|---|
| Host | Live full wedding with Save my date, schedule sessions with RSVP, gallery and wishbook |
| SMD host | An event with Save my date but no wall and no Schedule module |
| Grad host | A Graduation event |
| Guest | Signed-in member of the Host's event |
| Visitor | Signed out, holding the event's join link |
| Partner | Approved partner vendor attached to the Host's event |
| Vendor | Non-partner vendor |
| Admin | The owner signs in themselves |

## A. Feed layout and edit mode (KAN-244, 245, 262, 263, 269–279, 283–287, 289, 323–327, 329, 330), all S

| ID | PR | Steps | Expected | M | D |
|---|---|---|---|---|---|
| A1 | #399, be#170 | Host opens the feed of an event with no saved layout | The default layout shows: cover, blocks, posts. No error, no blank page | pass with note: no saved layout shows "Your invitation is empty" with Start in Invitation, and the normal feed in Social Feed. No error | not run |
| A2 | #406, #431, #433 | Host on a Save my date event: look for Edit. Then a guest, and an event without Save my date | Host and co-host get the white pencil in the middle of the Invitation \| Social Feed switch (or the pencil alone, centred under the cover, when there's no switch). Guests and events without Save my date get no pencil and no empty row | pass with note: pencil in the middle of the switch on QA throwaway full. QA throwaway baptism (no Save my date, no switch) also gets the pencil, with Feed mode sections only. Owner to confirm that is intended | not run |
| A3 | #400, #422 | Edit → change something → Save. Reload | Edit row shows Themes, eye, Cancel and Save. After Save, edit mode closes and the change survives a reload | pass (Social Feed and Invitation edit rows right; Save closed edit mode; changes kept after reload) | not run |
| A4 | #400 | Edit → change something → Cancel. Also leave the page with unsaved changes | Cancel drops the changes. Leaving asks first | pass (Cancel with changes asks first, then drops them) | not run |
| A5 | #400 | Two tabs as the host: save in tab 1, then save in tab 2 | Tab 2 shows the "newer changes" dialog. Its button loads tab 1's layout | pass ("newer changes" dialog in the second tab; its button loaded the first tab's layout) | n/a |
| A6 | #422 | In edit mode, tap the eye, then tap it again | Shows the unsaved page as guests will see it, without the tools. The second tap brings the tools back. At 360px in Greek, the row fits | pass (eye hides the tools and shows the guest view; second tap brings them back) | not run |
| A7 | #417, #440, #473 | Tap "+ Add section" between blocks. Open the preview eye on a row. Add one | The list matches the event type, one section per kind. The preview pops up. The new block lands where you tapped | pass (Invitation list with preview eyes; new block lands at the tapped row. Social Feed list offers Schedule and Photo prompt) | not run |
| A8 | #440 | On Wedding, Baptism and Birthday events, open the Add section list | Date, Countdown and Places are on every type. Gift isn't on birthday-type events. Wedding lists the parents with photo | pass with finding (wedding: Date, Countdown, Places, Gift, Parents with photo present, no "without photo" variants). Finding: "Our Story - The proposal" shows in English on the Greek page. Baptism not checked: QA throwaway baptism has no Save my date | not run |
| A9 | #453 | Add a Contact, a Gift and a Places to stay section; view the page as a guest | Fields start empty with grey hints in the host's language. The guest sees no hint, no sample phone or IBAN, and no section that holds only its heading | pass (Contact, Gift: empty fields with grey hints. Guest view hides the Gift that has only its heading) | not run |
| A10 | #451 | Create a new Save my date Baptism event and open its feed in edit mode | It starts with baby, parents with photo, godparents, invitation, date, countdown, places, gift and contact, all hidden | not run (needs a new event; owner chose to skip) | not run |
| A11 | #411, #462 | Edit a text: tap it, type, use the Style menu and the droplet. Type the event title in place. Save | Text and colours save. The title updates on the event, and an empty title is never saved | partial: typing and text colour (coral) saved and kept after reload. Style menu is greyed out (no presets on staging?). Title in place not run | not run |
| A12 | #462 | Cover, Today's schedule, Photo prompt, Boy or Girl → set a text colour, then Default | The colour applies. Default resets it | **finding**: the banner settings sheet has only Cover photo and Couple names, no Text colour row | not run |
| A13 | #472, #483 | Tap an empty text block, then an empty name in the couple section on a phone | The hint stays on one line or wraps normally, never one letter per line or broken mid-word | pass (hint keeps its width while typing) | not run |
| A14 | #483 | M: type in a text block | Undo and redo float just above the docked text bar over the keyboard, and follow it as it moves | pass in the pane (undo/redo float above the docked text bar). Real keyboard not checked. Finding: on the page they sit over the bottom-left of the section rows | n/a |
| A15 | #483 | Open a section's ⌄ menu near the bottom of the screen | The Settings/Delete pill opens clear of its button, above it near the edge | pass (menu opens below the button, clear of it); near the screen edge not checked | not run |
| A16 | #430, #425 | Open any section's settings | Its own inputs, then Add photo, Members only (with its note), then styling, with the background last. Contact links have icons | pass (Contact: Add photo, Members only with its note, then colour) | not run |
| A17 | #474 | Contact section in edit mode: tap a grey icon, type a link, tap Done. Then type a bad link | Six icons, the empty ones grey. The popup docks above the keyboard on M and floats beside the icon on D. A good link saves. A bad one keeps the popup open with its error | **FAIL**: "not-an-email" in the email popup saved on Enter and the popup closed, no error. Phone saved fine; popup docks at the bottom | not run |
| A18 | #478 | In a Places to stay entry, tap its website or map button, type a link, then tap a Places map button | Each link is typed in a small popup. The Places map shows only the event note, because the event sets the place | | |
| A19 | #476 | FAQ: type a question and an answer on the page. Schedule block on an event with sessions | FAQ answers are open in edit mode and typed in place. Guests can still open and close them. Schedule rows are the event's sessions, not typed | pass (question and answer typed on the page; toolbar shows only + and delete; empty second row hidden from guests) | not run |
| A20 | #438, #460 | Gallery settings: add, reorder and remove photos (max 10). Add a photo to a person (couple or godparent). Try a 12 MB file and a .gif | Photos show at once and save. Bad files show the type or size message next to the control used | | |
| A21 | #421, #424 | Add a Quiz and a Playlist module block, then switch to a Save my date theme. Save | Both blocks save and stay shown after the theme switch | pass (Music and Gallery blocks added, theme Γάμος 001 picked, saved, both still there after reload) | not run |
| A22 | #409, #432 | Theme sheet: pick a Save my date theme, then No theme / the white circle | You can go back to the wall look. White and No theme show as picked together | pass (white circle and No theme picked together) | not run |
| A23 | #477, #482 | Pick a different Save my date theme. Look at the sections and at the page behind them | The page shows the theme's painted background and changes with the theme. Sections show colours only, with no background photo option | pass with finding: Γάμος 001 drew its painted page and the frame on the banner. Finding: the switch also hid the Contact section, which was shown before (cancelled, not saved) | not run |
| A24 | #434 | Set a dark background colour, then coral | On dark: logo, countdown and page text are light. On coral: dark. The colour isn't lightened | pass (a dark mixed colour turned the page dark with light text; cancelled) | not run |
| A25 | #423 | Pick a colour in the text toolbar, a section style and the admin QR card fields | The same circles plus "+" mixer everywhere. The browser's own colour popup never opens | | |
| A26 | #470 | Event whose date has passed: open the feed | Invitation sections stay. RSVP and finished schedules leave | not run: Test and Test 2 have no saved sections | not run |
| A27 | #471 | Open a feed that had a Description block saved | No Description block anywhere. The rest of the layout is kept | | |
| A28 | #413 | D: scroll down the feed, then tap a text in edit mode | The floating text toolbar sits just above the text | n/a | pass (toolbar bottom 377px, text top 389px) |
| A29 | #426, #427, #428, #435 | Social Feed on M and D | D: posts are separate rounded cards 16px apart, with a white curtain behind the right panel. M: posts are joined. The header shows on Social Feed only, with a thin line | not run | inconclusive: one announcement only, drawn with top corners rounded |
| A30 | #415, #461 | Overview: the "Want more customization?" banner | Shows one section with edit tools and five rows. Stacked on M, one row across on D (about 196px tall) | pass (stacked card with the five lines and the button, above the menu rows) | pass (196px tall, one row) |

## B. Invitation | Social Feed switch and the invitation (KAN-259, 288, 290–292, 296–299, 306–308), all S

| ID | PR | Steps | Expected | M | D |
|---|---|---|---|---|---|
| B1 | #410 | Open the feed of a Save my date event before its day, then on or after it. Switch modes and reload | It opens on Invitation before the day and Social Feed from the day on. Your last pick is kept on the device | pass (no saved pick: QA throwaway full, 4 days ahead, opens on Invitation; Test 2, past, opens on Social Feed; a pick of Invitation on Test 2 is kept after reload) | not run |
| B2 | #410, #425 | Host: mark a section Members only. View the page signed out (Visitor) | Visitor sees a lock in its place | not run: needs a signed-out browser, and the pane shares your sign-in | not run |
| B3 | #410 | Host: move RSVP among the blocks. Save | RSVP stays where it was moved | pass (dragged RSVP below Contact, saved, order kept after reload). Keyboard move (Space, arrows) did nothing in the pane | not run |
| B4 | #435, #422 | Invitation mode on M | No header, no tab bar, a footer at the end | pass (no header; the old tab bar is in the page but hidden from sight, touch and screen readers; footer at the end) | not run |
| B5 | #439 | Pick a theme with a photo frame; add, move and zoom a photo; switch to another framed theme, then to a theme with no frames | The photo is kept with its crop. It's hidden on a frameless theme and back on the next framed one. Guests see nothing until it has a photo | not run: needs a photo upload | not run |
| B6 | #482 | Invitation mode, theme with a frame | The frame sits on the banner, holding the cover photo, with the title under it | not run: the event has no cover photo, so the frame stays hidden outside edit mode as expected | not run |
| B7 | #442 | Invitation RSVP: tap Yes, answer the session questions, send. Then set the reply-by date in the past | The form opens in a pop-up with the session questions. After the deadline the section shows the closed line, and the feed's RSVP prompt hides | not run: needs a guest account | not run |
| B8 | #436 | Sections with empty data: Places to stay with no phone, Gift with no IBAN, Places with no name, Contact with Instagram | No empty icons or buttons. Phone and email open the dialler and mail app. Instagram shows its own mark | pass for Contact (Instagram rejects "not a link" with "Ο σύνδεσμος δεν είναι έγκυρος."; guest sees only phone and the Instagram mark). Places to stay and Gift not checked | not run |
| B9 | #441, #459 | Gallery block and Wishbook block on the feed, with photos and wishes. Use a white last photo | Real content shows. "+N" reads on the white photo. Upload photos uploads at once | not run: no photos or wishes on the test event | not run |
| B10 | #463, be#192 | Add the Vendors section (Premium row). Tap a vendor row | The list shows logos, names and types. A tap opens the vendor's card. A partner's card has phone, email and Ask about my date. An event without the Vendors module is offered the add-on instead | partial: the Vendors block adds and shows "Δεν υπάρχουν ακόμη επαγγελματίες."; hidden in the guest preview while empty. Vendor rows and the add-on offer not checked (no joined vendors) | not run |
| B11 | #437, #485 | Guest on Social Feed with 0, 1, 3 and 8 posts | The photo prompt shows as a post from the event with Add photo: after post 2 then every 5 posts, after the last post with fewer than 2, above the empty state with none. A guest who can't post sees nothing | not run: needs a guest account | not run |
| B12 | #419 | Today's schedule on the day: an RSVP button on a session, Boy or Girl on a gender reveal | "Now" marks the current session, past ones are greyed, and it hides when the last session is over. RSVP opens on that session. Boy or Girl keeps the guess | not run: needs the event day | not run |
| B13 | #429 | Schedule block with timed sessions, then with none | With sessions: the timeline with Add to calendar. With none: the host gets a card linking to the schedule editor, and guests see nothing | partial pass (with one timed session: timeline with Add to calendar). Empty case not checked | not run |
| B14 | #457 | Guest who answered RSVP opens the form from a session's RSVP button | Earlier session answers are already picked | not run: needs a guest account | not run |

## C. Signed-out guests on the join link (KAN-246), S

| ID | PR | Steps | Expected | M | D |
|---|---|---|---|---|---|
| C1 | #465, be#194 | Visitor opens the join link | The feed shows without signing in. Members-only sections are locked in place, with the photos and posts lock at the end | | |
| C2 | #465 | Visitor taps Open on a module block, and a lock | Goes through joining (/invite?next=…), then to the tool | | |
| C3 | #465 | Visitor answers RSVP | Saved without an account. The host sees it on the RSVP page | | |

## D. Graduation (KAN-300–306), S for the occasion page

| ID | PR | Steps | Expected | M | D |
|---|---|---|---|---|---|
| D1 | #443, be#183 | Create a Graduation event | Its own labels: Event name, Ceremony date, Ceremony location. The schedule shows Ceremony and Dinner and suggests Party | | |
| D2 | #444, #446 | Add the Graduates block, add 3 graduates with photos, try all 5 styles | One graduate per row. Long Greek names don't break mid-word. Nothing runs past the screen edge | | |
| D3 | #448, #456, #466 | Graduation feed in Invitation and Social Feed mode | The graduates fill the top. Swipe cards with up to 3 facts. The cap button is centred in the date row, not squeezed with a long place name, with space above it | | |
| D4 | #445, be#183 | Host picks the Laurel frame. Guest uploads with Add frame on, then off | The framed photo has the cap, title and date. Off uploads the plain photo. No frame hides the switch | | |

## E. Translating posts and comments (KAN-305)

| ID | PR | Steps | Expected | M | D |
|---|---|---|---|---|---|
| E1 | #454, be#189 | App in English: a Greek post, caption, comment and reply. Tap Translate, then Show original | The translation shows and the original comes back. No Translate on English text or for signed-out visitors | | |
| E2 | #454 | Edit a post while its translation is showing | The new text shows, and the old translation doesn't stay | | |
| E3 | #455, be#190 | If possible, a failing translation (ask the owner to break the key on staging, or skip) | "Couldn't translate. Try again." and the button stays | | |

## F. Vendors (KAN-20, KAN-307)

| ID | PR | Steps | Expected | M | D |
|---|---|---|---|---|---|
| F1 | #416, be#174 | Guest: Vendors page → partner row → Ask about my date. Fill it in; leave consent unticked, then tick it and send | Send stays off until consent is ticked. The consent line names the request. Sends with the animation | | |
| F2 | #416, #420, be#187 | Partner opens My business | The inquiry is listed. The Email link has a plain @ | | |
| F3 | #447 | Partner and Vendor open My business | Layout E: header, Your events, In each event, Your services, Contact us. Partner shows next to the type | | |
| F4 | be#177 | Open the privacy policy | Covers inquiries to partners | | |

## G. Save my date and add-ons (KAN-82, KAN-280), S

| ID | PR | Steps | Expected | M | D |
|---|---|---|---|---|---|
| G1 | #386 | Save my date editor → Publish → with a new event | Plans that sell Save my date as an add-on are listed with "+ {name} · {price}". The total includes the add-on (cancel before paying) | | |
| G2 | #386 | Publish an invitation for an event that takes no replies | The published invitation has no RSVP section | | |
| G3 | #464, be#193 | Admin → Save my date → a theme → feed editor. Change a block's look and the background colour. Save. Then the host picks that theme | The admin page shows a sample feed in edit mode, invitation blocks only. The host gets the saved looks and colour | n/a | |

## H. Save my date host pages (KAN-328), S, run last

| ID | PR | Steps | Expected | M | D |
|---|---|---|---|---|---|
| H1 | #479, be#196 | SMD host → Settings | Date and place can be edited. A wedding or baptism also has the reception venue | | |
| H2 | #479 | SMD host → Schedule page | Opens and edits. Back goes to the event's home | | |

## I. Social Feed bar (KAN-320), run last

| ID | PR | Steps | Expected | M | D |
|---|---|---|---|---|---|
| I1 | #481, #484, #486 | M: feed in Social Feed mode | Bar: Home · ☰ · big round "+" (on the bar's bottom line, poking about 8px above, with a white ring) · next step icon · avatar | | n/a |
| I2 | #484 | M: tap "+" | Post / Story / Song menu opens | | n/a |
| I3 | #481, #484 | M: next step as a guest who hasn't replied, has replied, on the day, after the day | Icon changes: RSVP, Save date, Add photo, Add wish, Share. Screen reader reads the approved label | | n/a |
| I4 | #484 | M: host pages (Overview, Settings, RSVP) and tool pages | The new bar, not the old tab bar. A ☰ section opens the feed's Invitation at that section | | n/a |
| I5 | #484 | M: a page outside an event (account, /business) | The old tab bar | | n/a |
| I6 | #484 | M: feed with the bar; Invitation view | No quick tiles under the composer (a vendor's own tools stay). Invitation view has nothing at the bottom | | n/a |
| I7 | #485 | Social Feed, M and D | No phase card. RSVP is in its own place on the one page | | |
| I8 | #481 | D: the feed | No phone bar. The desktop layout is unchanged | n/a | |

## J. Host pages, admin and other fixes

| ID | PR | Steps | Expected | M | D |
|---|---|---|---|---|---|
| J1 | #402, #414 | Overview: pick On the day, open a link, press Back. M: open a section from the menu, press Back | Back returns to the same phase and scroll | | |
| J2 | #402, #403, #404 | Admin → Paid services → Add extension: tick 2 plans by event type, enter months and price, save. Then the host's Overview After phase and Billing | Both plans get the extension. A plan already selling that length is greyed. The host sees Extend coverage on Billing and the Extend link on Overview | | |
| J3 | #396 | M, Greek: Overview → On the day | "Φωτογραφίες & Βίντεο" on one line | | n/a |
| J4 | #401 | Event given as a gift → Gift page | Drawing, three steps that track the gift, and the gift card with the live QR | | |
| J5 | #452 | New event wizard: sit on the review until the session refreshes (or sign in again), then tap Pay | Pay stays usable for a verified email | | |
| J6 | #394 | Marketing account signs in from the plain Sign in button | Opens the console (Outreach) | | |
| J7 | #395 | Greek page: create wizard → Wishbook plan preview | The wish's date is in Greek | | |
| J8 | #387 | Admin plan editor on M | The section bar sits flush under the header | | n/a |

## K. Demo

| ID | PR | Steps | Expected | M | D |
|---|---|---|---|---|---|
| K1 | #388, #389 | Demo: QR card designer, gift card print, playlist, wishbook book | Each opens with its artwork, with no "not available in the demo" | | |
| K2 | #390 | Demo: scan or open a demo QR code | The real QR choice page opens full screen. The join card shows See plans and Back to the demo | | |
| K3 | #468 | Demo: open every Manage tab and the home | No feature goes missing (no 501 in the network tab) | | |

## L. Backend only

| ID | PR | Steps | Expected |
|---|---|---|---|
| L1 | be#170–196 | `api.staging.storywall.gr` health check, and the Flyway history | V231–V240 applied, app healthy |
| L2 | be#164 | The nightly backup in R2 for the last 3 nights | An encrypted pg_dump plus the media mirror are there. One restore was tried (owner) |
| L3 | be#188 | Render a wishbook book while staging's Gotenberg is asleep | The book renders after the wake-up, with no error |

## Not covered here

- Docs and tooling PRs with no app change: #391, #397, #405, #458, #469, #480. The checks cover them.
- #467 is a Storybook prototype; nothing in the app uses it.
- #475 adds schema fields only. B6 covers the frame that uses them.
