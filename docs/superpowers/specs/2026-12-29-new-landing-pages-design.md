# New landing pages: home, invitation, Social Feed, QR

The designer's new site ("StoryWall — Νέο site") replaces every landing page we have. This design covers the first three pages, in Greek and English, on phone and computer. They launch together.

- Design followed: version `1798569287-0eab`, exported 2026-12-29.
- Wording changes to approve: [2026-12-29-new-landing-pages-wording.md](2026-12-29-new-landing-pages-wording.md).
- Code read: storywall `staging` 792ef27b, guestwall-be `staging` a1d763ac.
- **No code until the owner approves this document.**

## 1. Decisions from the check against the code

All answered by the owner on 2026-12-29. Only the wording file is still to approve.

| # | Question | What I found | Decision |
|---|---|---|---|
| 1 | Can a host design the invitation before paying? | **No, not today.** The app sends an unpaid host back to the manage page (`DraftEventRouteGuard`). Before paying they can only pick a theme and preview it with their title. The home and invitation pages promise "Free until you publish" throughout, and so does the invitation's Google description. The server already accepts an unpaid event's design. | Build it (piece 8). The pages wait for it. |
| 2 | Which events is the invitation for? | The server allows weddings, baptisms, birthdays, baby showers, gender reveals and graduations. Private parties, social events and reunions are off, but that is a switch in admin (the plans grid, per event type), not code. The app also leaves those three out of its list of events with designs (`HOST_THEME_EVENT_TYPES`). | Every event type except corporate. This replaces the decision of 2026-12-22 (weddings and baptisms). The pages keep the designer's event lists and only drop corporate. |
| 3 | Which price is struck through on "all four"? | The design adds up four prices (272€). A Social Feed plan already includes QR and wishbook, so nobody would pay that. | Strike invitation + Social Feed. With the example prices: 75 + 89 = 164€, now 139€, saving 25€. |
| 4 | "Only you see the QR photos" | True on screen, unless a plan has the setting that opens the album to guests after the event. The server itself also answers any member who asks it directly. | Keep the setting off in the new plans, and make the server refuse guests (piece 6). |
| 5 | Designs in the showcase | 21 are drawn. Staging has 9 themes and production has none. Only Γάμος 001, Κύκνος, Safari and Πριγκίπισσα match a drawn name (the last is misspelled «Πριγίπισσα» on staging). | Show only designs a host can really pick. The rest appear on their own as they are added in admin. Before launch, production needs at least one active design for every event the pages name, because the FAQ says "ready-made designs for every occasion". A design belongs to one event type; only weddings and baptisms see each other's. |
| 6 | Where does "See a live example" go? | The demo can't show a designed invitation. Its data doesn't include one, and production's demo wedding has the invitation switched off. | Add a designed invitation to the demo wedding (piece 9). |
| 7 | English prices | The design writes €69. The app writes 69€ in both languages. | €69 in English everywhere on the public site, so a visitor never sees both. |
| 8 | Footer | The design leaves out the newsletter, the social links and five legal links we show today: withdrawal, contact, community guidelines, report content, cookie settings. | Keep all three. The newsletter form goes in the first column, under the contact line, with the social links below it. The legal links go in the bottom line. The owner sees a picture of it before it merges. |
| 9 | Decorative pictures | 482 of 539 pictures in the designs have no description. The repo's rule is that every picture has one. Describing every petal and heart makes a screen reader unusable. | Every picture that shows something gets a real description. Pure decoration (hearts, petals, sparkles) is drawn as a background, which has none. The owner approved this exception. Piece 1 adds it to the Images rule in `CLAUDE.md`. |

## 2. Decisions already made

| Topic | Decision (owner, 2026-12-29) |
|---|---|
| Products | Separate plans: QR, wishbook, QR + wishbook, Social Feed, invitation, all four |
| Social Feed plans | Include everything but the invitation. They differ only in number of guests |
| Prices | Set in admin, per event type. The pages show what is there |
| Guest size | Picked in the create flow. Pages say "from" |
| Adding Social Feed to an invitation | The host pays the difference to "all four", and the card shows that difference |
| Length | 12 months for every new plan |
| "Who opened it" | A count of opens, not names |
| Not at launch | Invitation PDF (KAN-374), corporate events (KAN-375), two-language invitation (KAN-376) |
| Hidden at launch | `/for-business` and `/invitations` stay hidden. The new pages don't link to them |
| Footer | Company details come from the server's settings. No phone on public pages |
| App screens | Include the feed's new top bar |
| Unfinished parts | Numbers band hidden until there are real figures. Reviews show only with 3 or more approved in that language |

## 3. Pages, addresses and the launch switch

| Page | Greek | English | Today |
|---|---|---|---|
| Home | `/el` | `/` | Old landing page, same address |
| Invitation | `/el/ilektroniko-prosklitirio` | `/digital-invitations` | New |
| Social Feed | `/el/social-feed` | `/social-feed` | New |
| QR photos, every event | `/el/qr-photo-upload` | `/qr-photo-sharing` | New. The wedding QR page keeps its own address |

One switch, `NEW_LANDING_LAUNCHED` in `lib/newLandingRelease.ts`, built like `lib/forBusinessRelease.ts`. While it is off, production keeps the old home page with its old title, and the three new addresses return 404 and stay out of the sitemap. Staging always shows the new pages. Turning it on changes all four pages and the home title at the same moment, so the home page and the invitation page never compete for the same search.

**Merge order:** these pages are part of the December release, which waits for them (owner, 2026-12-29). They merge into `staging` as they are ready. The release commit then moves, so its checks, test cases and notes are redone for them.

New addresses go into `i18n/publicLocale.ts` (`publicPageLocale`, `publicTwinPath`), `app/sitemap.ts` and the language alternates in `lib/seo.ts`, as the wedding QR page does.

## 4. How the pages are built

Each route is a server page: it reads `/api/config`, seeds the cache and renders everything that Google must read (texts, prices, full FAQ answers) in the HTML. If the server doesn't answer, the page still renders, without prices, and the browser asks again.

```
app/(landing)/…/page.tsx        thin: metadata, config, page component
components/site/shared/         header, footer, buttons, phone frame, FAQ, plans, showcase, motion
components/site/home/           one file per section
components/site/invitation/
components/site/socialFeed/
components/site/qr/
lib/site/                       products, prices, links, screens
messages: SiteShared, SiteHome, SiteInvitation, SiteSocialFeed, SiteQr
```

- **One page for phone and computer.** The phone boards are the desktop files with the small-screen rules forced on, plus a few phone-only tweaks. Those tweaks move into the same small-screen rules. The main break is at 900px, with smaller ones at 1080, 600, 560 and 380.
- **Styling** is Tailwind only. The new pages never load `landing.css`, which stays for the pages not redesigned yet.
- **Font:** Source Sans 3 (400, 600, 700) with Greek, loaded through `next/font` on these pages only.
- **Reused as is:** the page shell with click tracking, cookie consent, create pop-up, reviews rule, FAQ structured data, price helpers.
- **Not reused:** the old header and footer. The new ones copy the design. The old ones stay for the old pages.
- **Old home components** are deleted in a follow-up once the new pages are live, except those the occasion, partner and QR pages still use.

### Movement

The three pages have 368 animations between them. They are written as data (`lib/site/motion/<page>.ts`) and played by three small framer-motion components: appear, float and loop.

- Only `transform` and `opacity` move, written as whole `transform` values so the graphics card does the work.
- Anything off screen is paused.
- With "reduce motion" on, everything shows its finished state. The old page's pause button stays available.
- Counters and the rotating word put one final value in the HTML, not a row of digits.

### Pictures

The three pages use 208 pictures (some shared), 7.8 MB in total. They are converted to WebP, each at the size it is shown. The main hero picture loads at once and the rest load as the visitor scrolls. Targets on a phone: main picture within 2.5 s, response within 200 ms, layout shift under 0.1.

## 5. Products and prices

`lib/site/products.ts` works out the product from what a plan contains, so nothing new is needed in admin:

| Contains | Product |
|---|---|
| Posts and invitation | All four |
| Posts | Social Feed |
| Invitation | Invitation |
| Gallery and wishbook | QR + wishbook |
| Gallery | QR |
| Wishbook | Wishbook |

- **"From" price:** the cheapest option on sale for that product, over all event types. A running sale is included. "From" is dropped when there is only one price.
- **Comparisons use one event type:** the one with the cheapest "all four" plan. Its invitation and Social Feed prices make the struck price, the saving and the "add Social Feed" difference, so the sums always add up.
- **Adding QR or wishbook to an invitation** shows the price of that add-on, not of the separate plan.
- **Event names** are the designer's fixed texts without corporate. The launch check (section 14) makes sure each named event has an invitation plan and a design.
- **No plan on sale:** that product's card is left out. No card ever shows a made-up price.
- **"Choose" buttons** open the create pop-up with a new `product` value (piece 7).

## 6. Sections

The order, layout and texts are the designer's. Only what differs from the design is listed.

### Home

| Section | Difference |
|---|---|
| Header | No Blog. "Partners" scrolls to the partners section |
| Hero | Rotating word without corporate events. The phone's scroll stops come from the captured screen (section 7) |
| Showcase | Real designs only. A tab shows when its event type has at least one |
| QR, wishbook | "All about…" links left out until those pages exist |
| Numbers | Hidden until there are figures |
| Reviews | Real ones only, 3 or more |
| Plans | Server prices, struck price by rule 3 |
| Partners | "Become a partner" button left out while that page is hidden. The seven professions link to their seven live pages |

### Invitation

| Section | Difference |
|---|---|
| Hero | "From" before the price. Rotating word without corporate |
| Showcase | As on home. "See all designs" left out |
| Features | "Song requests" becomes "Photos": music was taken out of the invitation on 2026-12-27. "Stats" speaks of a count of opens |
| Paper invitations | Keeps the QR, loses the PDF |
| Add-ons | Social Feed shows the difference to "all four" |
| FAQ | "Two languages" question removed. Event list without corporate |
| Closing | "See the designs" scrolls to the showcase |

### Social Feed

| Section | Difference |
|---|---|
| Hero | Second button "See the designs" opens the designs section of the home page |
| Events | Corporate tab removed, four stay. A tab's link shows only when that page is live |
| Host tools | "Depends on your package" removed twice |
| FAQ | The sentence saying the guest book depends on the package is removed |

### QR photos

| Section | Difference |
|---|---|
| Hero | "or company event" dropped from the sub-headline |
| Events, card designs, the day's timeline | Corporate tile, card label and timeline tab removed |
| Comparison | "From the STORY package" becomes "In packages with a guest book" |
| Plans | Server prices, struck price by rule 3 |

"Only you see them" depends on the album change in section 8.

### Links

- A page that isn't live never gets a link. Its name stays as plain text in the footer and on cards. A button or "see more" line is left out.
- The rule reads the existing launch flags, so a link appears by itself when its page opens. Baptisms (`/el/vaptisi`) is ready but not launched, so it starts as plain text.
- On the invitation, Social Feed and QR pages, "Partners" and "Occasions" in the header open those sections of the home page.
- No `#` links remain. A test fails on any.

## 7. App screens

The phones on the pages show the real app, as pictures.

- **Stories.** The designer's file gives five feed screens. They need the feed's top bar (`FeedTopBar`), which was added after it was made. The invitation, editor, RSVP, QR, gallery, wishbook and small cards are still old pictures, in Greek even on the English pages. Each gets a story in both languages.
- **Script.** `scripts/site-screens/capture.ts` reuses the visual check's browser and settings, and saves each screen as WebP in both languages at 390px wide, 3× scale, with movement off and a fixed clock.
- **Scroll stops.** Each story marks where the hero should pause. The script saves those positions and the picture sizes in `lib/site/screens.json`, so a taller screen never needs hand-made numbers again.
- **When it runs.** A GitHub workflow runs it after merges to `staging`. If a screen came out different, it opens a small PR with the new pictures.

This differs from the designer's note, which makes the pictures while the site is being published and keeps them out of the repository. That would add a full Storybook build and a browser to every deploy, and a failed capture would block a release. The screens are about 2 MB, next to 7.8 MB of page pictures that live in the repository anyway.

The couple's cover photo is cropped too tightly in the file we have. The owner is asking the designer for the original. It doesn't block the build.

## 8. Server changes (guestwall-be)

1. **Company details.** Add a `company` block (name, support email, VAT number, ΓΕΜΗ) to `/api/config`, filled from the existing `app.legal.*` settings. An empty value is left out of the footer.
2. **Count of invitation opens.** When a guest sees the invitation, the browser sends one `POST` to a public endpoint built like `CampaignVisitController`: it always answers 204 and is rate-limited.
   - No cookies. Each visitor counts once a day, by a key whose salt is deleted every night (`CampaignVisitSalt`).
   - Hosts' own visits and previews don't count.
   - Hosts see one number on the Invitations & QR page. It needs a migration, and its label needs approval.
3. **Album.** `GET /api/events/{id}/media` answers any member today. It will refuse guests unless the event's album is open to them. Before changing it, every screen that reads the list is checked: photo picker, feed gallery block, day card, sneak peek, vendor hero photos and the feed's prefetch.

The next free migration number is checked at build time, because two unbuilt plans have already claimed some.

## 9. Search

- Titles and descriptions are in the wording file, with today's next to them.
- Each page: one main heading, its own canonical address, Greek, English and default language links, a share picture, breadcrumbs and FAQ data.
- The home page keeps its organisation, website and app data. Product data appears only with a server price. No star ratings.
- App screens have a description in the page's language.
- The checklists in `docs/seo-guidelines.md` and the designer's guide §14 are run before each PR.
- The home title drops «ηλεκτρονικό προσκλητήριο» as a leading phrase because the invitation page takes it over. A dip while Google re-reads both pages is possible.

## 10. Old pages that change at the same launch

- The wedding QR page names START, STORY and SIGNATURE in two places. New texts are in the wording file.
- The wedding page lists every full plan as a card. With separate Social Feed and "all four" plans in several sizes, it would show each size twice. It will group plans by product. The wedding QR page shows QR plans plus one full plan, so its cards stay as they are.

## 11. The create screen

The plan step asks "how many guests" with one button per full plan (`guestChips`), assuming a single line of plans. With Social Feed and "all four" each in several sizes, it would show the same sizes twice. **This must be fixed before the new plans go on sale**, with or without the new pages.

The step will first settle the product (already chosen when the visitor comes from a "Choose" button), then the size. It gets its own short design, because it needs new screens and wording.

## 12. Pieces

Each piece gets its own plan and PR.

| # | Piece | Needs |
|---|---|---|
| 1 | Shared parts: addresses, switch, font, header, footer, products and prices, FAQ, movement | – |
| 2 | Home | 1 |
| 3 | Invitation | 1 |
| 4 | Social Feed | 1 |
| 5 | App screens and capture workflow | – |
| 6 | Server: company details, opens, album | – |
| 7 | Create screen by product (own design) | – |
| 8 | Design the invitation before paying (own design, decision 1) | – |
| 9 | Invitation in the demo (server and app) | – |
| 10 | Old pages: plan names and plan cards | 1 |
| 11 | Private parties, social events and reunions can pick a design (app list) | – |
| 12 | General QR page (added 2026-12-29) | 1 |

Piece 1 is built first. Then 2, 3, 4 and 12 run in parallel. Pieces 5, 6 and 11 and the designs for 7 and 8 start at once.

Pieces 2, 3, 4 and 12 can be built with the designer's pictures and swap to the captured screens when piece 5 is done.

## 13. Testing

- **Against the design:** every page next to its board at 1440, 900 and 390 wide, both languages, animations stopped. Every difference is fixed or listed.
- **Visual check:** a story per section, both languages, both widths.
- **Page rules, automated:** one main heading, no `[placeholder]`, no `#` links, every link goes to a live page, every picture has a description, both languages link to each other.
- **Prices:** product rules, sale prices, one price or several, a missing product, comparisons that add up.
- **Switch:** with it off in production settings, the old home and its title are unchanged and the new addresses return 404.
- **By hand on staging:** a real iPhone and Android phone, reduced motion, slow connection, every button to its destination.

## 14. Launch

1. All the pieces are merged into `staging` and tested there.
2. The December release goes live with them, switch off. Server first.
3. In admin, the invitation is switched on for private parties, social events and reunions, and the wishbook for social events and reunions. Both start switched off, and the pages say every Social Feed plan includes the wishbook.
4. Every event the pages name has at least one active design on production. It has none today; staging has 6 for weddings and 3 for baptisms.
5. New plans are created in admin, for each event type, as **new** plans. Adding a feature to an existing plan gives it free to every event already on it.
   - 12 months. Album setting off for guests.
   - QR and wishbook add-ons for the invitation have prices.
6. A launch check script reads production's plans, add-ons and designs per event type and lists anything the pages promise that isn't there.
7. The switch is turned on in its own release. The new addresses are submitted to Google.

## 15. Claims checked

| Claim on the pages | Status |
|---|---|
| Original quality downloads for the host | True |
| Adults and children counted in RSVP, printable reports | True |
| No app, no sign-up for QR uploads | True |
| Change the design after sending, same link | True |
| Countdown, map, gift account, hotels, dress code, story, questions, contact | True |
| Repost to Facebook, Instagram, TikTok | True, through the phone's share menu |
| Extend after 12 months | True |
| Guest book "on your own web page" | True in the sense that the event's guest book page plays the voices. It is not a separate site |
| Free until you publish | **Not true today.** True once piece 8 is built |
| Only you see the QR photos | True on screen. Enforced by the server once piece 6 is built |
| Song requests in the invitation, PDF, who opened it, two languages, corporate | Not true, removed or reworded |
| "30+ more features" | **Not checked.** The owner confirms the number, or the line goes |

## 16. Keeping up with the designer

The design's version is checked before each piece starts and before each PR. When it has changed, the owner exports it again, the texts and layout are compared with the last export, and the differences are listed before anything is changed.

## 17. Not in this design

Wishbook page, blog, occasion pages, partners page, designs catalogue, invitation PDF, corporate events, two-language invitation.
