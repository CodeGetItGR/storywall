# One price table per event type

Date: 2026-12-30. Status: **approved by the owner on 2026-12-30** (section 11). Still to approve: the messages marked in section 10.

**Goal.** The admin types prices. The system makes the plans, picks what each one gives, sets 12 months and names them. No price means not on sale.

It builds on the plan rules (branches `claude/plan-rules` and `claude/invitation-sections-any-plan`) and does not repeat them. "On sale" below means public and assignable, as in those rules.

**Products:** `INVITATION`, `FEED`, `QR`, `WISHBOOK`, `QR_WISHBOOK`, `ALL`, the same six as `lib/site/products.ts`. Only `FEED` and `ALL` have sizes, and they share them.

## 1. Where product and size live
**Recommended: two new columns on `plan_tiers`.**

| Column | Meaning |
|---|---|
| `product` | One of the six. Empty = made by hand. Set once, never changed. |
| `replaced_at` | When a price table took this hand-made plan off sale. Used only to go back. |

- The size is the plan's existing `max_members`. It needs no new column.
- A database rule allows one plan on sale per event type, product and size. The service checks it too.
- Working the product out from the modules is not enough: it cannot tell a system plan from a hand-made one. A separate table would hold the same facts twice.
- **Existing plans** stay as they are, with `product` empty. The app keeps working out their product with `planProduct`.
- **Hand-made plans** are still possible, for special cases. Once a type has a table, a hand-made plan of that type cannot go on sale, only be given by an admin.
- **Migration number:** three unmerged branches claim V244 (`claude/plan-rules`, `claude/kan-365-invitation-designs`, `claude/new-landing-server`). No branch claims V245 or later. Those three will need 244, 245 and 246, so this one takes **V247**. Check again on the day.
### Readers checked
Table plans are ordinary rows, so most readers need no change. Server paths are under `service/` in guestwall-be, lines from `claude/plan-rules`.

**These change:**

| Reader | Where | Change |
|---|---|---|
| Plan edit, delete, modules, duplicate; lengths | `platform/PlanTierService.java` :147, :225, :270, :644, :712; `PlanCoverageOptionService.java` | refuse for table plans |
| Upgrade list and check | `platform/PlanTierService.java` :449, :479, :503 | section 6 |
| Names on orders and payment page | `billing/breakdown/PriceBreakdownService.java` :236, `CheckoutText.java`, `CheckoutService.java` :939 | section 7 |
| Next plan for storage, guests, co-hosts | `lib/planTiers.ts` :108, `hooks/usePublishQueueController.ts` :149, `useMembersPage.ts` :69, `useInvitationsQrScreen.ts` :38, `useRightContextPanel.ts` :91 | section 6 |
| Create screen, prices on pages | `lib/createEventPlanChoice.ts` :19, `lib/planTiers.ts` :152–165, `lib/site/prices.ts` :43 | read `product` first |

**These keep working:**
- Checkout and difference: `billing/CheckoutService.java` :246, :265, :498, :812. Stripe `plan_code`: `StripePaymentProvider.java` :239, written and never read back.
- Refunds: `billing/BillingService.java` :351, :543, :1073–1161; `withdrawal/WithdrawalService.java` :788–844.
- Billing page, admin orders, paid alert: `EventBillingQueryService.java` :85; `AdminOrderService.java` :86; `push/OrderPaidAlerts.java` :47.
- Codes and partners: `discount/DiscountCodeRestrictionResolver.java` :47; `DiscountRedemptionService.java` :70, :223; `collaboration/CollaboratorAdminService.java` :184–303; `CollaborationPreviewService.java` :103, :188.
- Add-ons: `model/platform/PaidService.java` :156; `EventAddonService.java` :202. Campaigns: `campaign/DiscountCampaignService.java` :288; `CampaignPriceGuard.java` :41. Gifts: `event/GiftHandoverService.java` :403.
- Events: `event/EventService.java` :370–448; `AdminEventService.java` :107–410; `AdminEventProvisioningService.java` :93; `EventModuleSyncService.java` :52, :86.
- Limits: `platform/UsageService.java` :115, :160; `QuotaGuard.java` :149, :198. Statistics: `PlatformMetricsService.java` :69, :157; `MetricsDigestJob.java` :57 (new codes show as new lines).
- Startup: `config/PlanCatalogBootstrap.java` re-creates deleted default plans, so old plans are archived, never deleted.
- App: `lib/landingCategories.ts` :43 (`sharedGroupKey` stays empty), `hooks/useVendorSeats.ts` :27, `hooks/useBillingUpgradeRows.ts`, `lib/ownPlan.ts`.

## 2. What each product gives
One rule in code names the products of every module. A test fails if a new module has no line, so nobody can forget it.

| Module | Invitation | QR | Guest book | QR + guest book | Social Feed | All four |
|---|---|---|---|---|---|---|
| Invitation (`save_my_date`) | yes | | | | | yes |
| Schedule, RSVP | yes | | | | yes | yes |
| Gift account (`wishlist`) | yes | | | | yes | yes |
| Gallery | | yes | | yes | yes | yes |
| Guest book (`wishbook`) | | | yes | yes | yes | yes |
| Print cards (`qr_cards`) | yes | yes | yes | yes | yes | yes |
| Posts, stories, playlist, theme, roles, quiz, he-or-she, vendors, co-hosts | | | | | yes | yes |

The system then removes what the event type does not support, and what is switched off for the whole platform. If a product loses its main module, that type has no row for it.

| Event type | Left out, from the defaults in `EventTypeModuleDefaults.java` | Products it can sell |
|---|---|---|
| Wedding, baptism | he-or-she; theme for weddings | all six |
| Baby shower, birthday | he-or-she, quiz; theme for birthdays | all six |
| Gender reveal | quiz | all six |
| Graduation | gift account, theme, he-or-she, quiz | all six |
| Private party | invitation, theme, he-or-she, quiz | no invitation, no all four |
| Social event, reunion | invitation, guest book, gift account, theme, he-or-she, quiz | QR and Social Feed only |

The launch plan switches the invitation on for the last two rows, and the guest book for social events and reunions. Their missing products then appear in the table, without prices. The admin can change this list in production, so read the live one before launch.
### When a new module arrives
**Rule: the plan changes in place, and every event on it gets the module, paid or not.** This is the owner's decision of 2026-12-23 and today's behaviour (`EventModuleSyncService.syncPlanModules`). There are no versions of a plan.
- The check runs at startup, after an event type's modules change, and on every save.
- A new module needs its line in the product rule before it can ship, so nobody has to remember the plans.
- Switching a module off for the whole platform doesn't touch the plans.

### Module settings
Settings come from the event type, not from the plan. Every product and size of a type gets the same value.
- `schedule.maxSections` and `co_hosts.maxCoHosts`: today they differ per plan (2–10 and 1–5 on production). **No limit** in table plans, so sizes differ only in guests and storage and an upgrade never lowers them.
- Vendor limits: the event type's value.
- Settings the type already owns, such as the guests' album after the event, keep working as today.

## 3. The table
| The admin types | For |
|---|---|
| Price | each product, and each size of Social Feed and all four |
| Storage | each single product, and each size |
| Guests | each size |
| Price for 12 more months | each product and size |

- **Fixed by the system:** 12 months, EUR, modules, settings, names, codes, order, and the platform's refund percentages.
- **Sizes:** one to four. The admin adds or removes them.
- **No promo price.** Discount campaigns already do this for every plan.
- **Extension price:** what 12 more months cost. The new invitation page says a host can extend, and production sells no extension today. Without this price the plan still goes on sale, with a notice.

**Changing a price** changes the plan in place:
- An open checkout keeps its price until it expires (24 hours by default), as today.
- An unpaid event sees the new price.
- Old hand-made plans keep their last price. A host on one pays today's price of the new plan minus that.

**Clearing a price** takes that plan off sale. Paid events keep it, and unpaid events can still pay on it. Typing the price again brings the same plan back. Changing a size's guests works the same way: the old size goes off sale and a new one is made.

## 4. Saving
Three server calls: `GET /api/admin/price-tables/{eventType}`, `POST …/review` and `PUT …`. Review and save run the same code. Review writes nothing and returns the changes, refusals and notices.
- The save is one transaction. If anything is refused, nothing changes. All refusals come back together.
- The save carries the version the admin was looking at. If someone changed the table since, it is refused.
- Saving puts the table on sale. There are no drafts.

| Refused | Only a notice |
|---|---|
| No price at all | All four costs the same as or more than the invitation plus Social Feed |
| A price without storage, or a size without guests | Social Feed has a price but all four of that size does not, or the reverse |
| The same guests twice, or 0 | No extension price |
| A price too low to charge, also under a running campaign | Paid events on old plans that will have no upgrade |
| A bigger size that is not dearer, or has less storage | Codes or add-ons limited to old plans |
| All four not dearer than Social Feed of the same size, or than any single product | |
| All four with less storage than Social Feed of the same size, or than any single product | |
| QR + guest book not dearer than QR or the guest book, or with less storage | |

"Not dearer" is a refusal because an upgrade must cost more than zero. Without it a host could not move up.

**Copy to other event types.** The admin picks a table and the types to fill. Each gets the same guests, storage and prices, minus the products it cannot sell. The same review shows every type, and what gets overwritten. All are saved or none.

## 5. Switching a type over
The first save of a type does this in the same transaction:
1. **Old plans** on sale are archived and stamped with `replaced_at`. They are archived, not hidden, because a campaign also checks hidden plans and a cheap old one could block it. Paid events keep their plan. Unpaid events can still pay (plan rules).
2. **Default plan.** It moves to the smallest Social Feed, or the first plan if there is none. No code picks an event's plan by it; it is an admin label.
3. **Codes and add-ons.** No limit means every plan, so nothing to do. For the limited ones, the review lists each with its old plans. After the save the list stays above the table, with a button that opens that code. The admin picks the new plans; the system does not guess.
4. **Gifts.** The gift check also needs co-hosts, so only Social Feed and all four can be gifts.
5. **Links.** An old link with a plan code opens the create screen on the link's product, or the default. Someone with an old page open gets today's message for a plan that is no longer sold.
6. **Stripe.** Nothing to change.

**Going back.** «Επαναφορά παλιών πλάνων» archives the table's plans and restores the stamped ones, in one transaction and after the same sale checks. Events bought meanwhile keep their new plan. The typed prices are kept.

## 6. Upgrades, for every plan
**An upgrade may never lower the guests or the storage.** It is checked in the list (`findUpgradeCandidates`) and again at payment (`requireUpgradeTarget`).
- An empty limit means unlimited. An unlimited plan can only move to an unlimited one.
- **Guests are compared only when the event has Posts.** Without Posts there is no guest limit, so an invitation would count as unlimited and could never move to all four.
- Bought storage packs are separate and stay with the event.

**Adding Social Feed to an invitation** is an upgrade to all four, for the difference.

**When no upgrade fits**, today's screens already cover it and need no new text:
- Billing: the upgrade section does not appear (`BillingUpgradeSection.tsx`).
- Members: the "full" notice without a plan name.
- Storage: the "full" message without a plan name.

**App fixes.** The storage message takes the next plan by order, so it could name a smaller plan of another product. The members and QR screens take the first upgrade, which could be all four with the same guests. All must take the first of the server's upgrades that has more of what is full.

**Effect on old hosts.** Weddings today sell 500 and 1,500 guests. If the largest new size is 200, those hosts will have no upgrade, not even to add the invitation. The review counts them.

## 7. Names, descriptions and codes
Today plan names are not translated. `name` and `description` are single texts, shown the same in Greek and English, also on the payment page.
- **App:** builds the name from the messages, using product and guests.
- **Server:** has the same names in its two message files, for the payment page, emails and receipts.
- **Database `name`:** the Greek name, for an older app and for lists that read it directly.
- **Description:** empty. The payment page already lists what the plan includes.
- **Hand-made plans** keep their typed name everywhere.

**Codes:** `{TYPE}_{PRODUCT}`, plus guests. Examples: `WEDDING_QR`, `WEDDING_FEED_100`, `WEDDING_ALL_200`. They fit the 30-character limit; a test checks every type.

**Order:** invitation, Social Feed by size, QR, guest book, QR + guest book, all four by size. The first full plan is then the smallest Social Feed, which today's create screen picks first.

## 8. What the public config sends
One new field per plan: `product`, which can be empty. Size is the existing `maxMembers`.

| App | Server | Result |
|---|---|---|
| new | old | No `product`. The app works it out from the modules, as now. |
| old | new | The extra field is ignored. Plans are ordinary rows with a Greek name. |
| new | new | Product and size come from the server. |

## 9. The admin screen
In Plans, picking an event type shows its price table first. It is read-only. "Edit prices" opens a drawer from the right with the same rows as fields, then the review, then Save.

```
Event types    | Wedding                       [Copy to other types] [Edit prices]
 Wedding   10  | ---------------------------------------------------------------
 Baptism   10  | ! 2 discount codes work only on old plans.                [Show]
 Birthday   -  |
 ...           | Product               Guests   Storage     Price   Status  Events
Settings       | Digital invitation         -      5 GB       €..   Live         4
 Modules       | QR Photo Upload            -     15 GB       €..   Live         1
 Event types   | Digital guest book         -      5 GB         -   No price     0
               | QR + guest book            -     15 GB       €..   Live         0
               | Social Feed              100     15 GB       €..   Live         7
               |                          200     25 GB       €..   Live         2
               | All four together        100     15 GB       €..   Live         3
               |                          200     25 GB       €..   Live         0
               |
               | > Old plans (3)                               [Restore old plans]

 Drawer, step 2 "Review":
   Goes on sale     WEDDING_FEED_100, WEDDING_FEED_200, ...
   Goes off sale    BASIC (12 events), PLUS (5), PRO (2)
   Codes            MARIA10: only on BASIC, PLUS
   Notices          Digital guest book has no price.
                                                    [Cancel] [Put on sale]
```

- Prices, codes, guests and storage use the monospace face. Status is a small badge.
- Going back opens a confirmation window that names what goes off sale.
- **Today's plan editor** opens a table plan read-only: what it gives and which events use it. Its fields, module cells, lengths, Duplicate and Delete are gone there, and the server refuses them too. Hand-made and account plans keep today's editor.

## 10. Wording
**Reused as they are:** Save, Cancel, Price, Storage, Live, No price, Restore, Event types, Review, Guests (`ManagePage.rsvpGuests.title`), Social Feed, QR Photo Upload, Digital invitation, Digital guest book, "The price for {duration} is too low to charge…".

**New.** The names and buttons were approved on 2026-12-30. The confirmation, review, notice and refusal texts still need a yes.

| Where | English | Greek |
|---|---|---|
| Name, bundle | QR + guest book | QR + ευχολόγιο |
| Name, all four | All four together | Και τα 4 μαζί |
| Name with size | {product}, up to {count} guests | {product}, έως {count} καλεσμένοι |
| Button | Edit prices | Επεξεργασία τιμών |
| Button | Copy to other event types | Αντιγραφή σε άλλους τύπους |
| Button, save | Put on sale | Διάθεση προς πώληση |
| Button | Add size | Προσθήκη μεγέθους |
| Column | Product | Προϊόν |
| Column (new, to approve) | 12 more months | 12 επιπλέον μήνες |
| Section | Old plans | Παλιά πλάνα |
| Button | Restore old plans | Επαναφορά παλιών πλάνων |
| Confirmation | The new plans go off sale and the old ones return. Paid events do not change. | Τα νέα πλάνα αποσύρονται και επιστρέφουν τα παλιά. Οι πληρωμένες εκδηλώσεις δεν αλλάζουν. |
| Review | Goes on sale | Μπαίνουν σε πώληση |
| Review | Goes off sale | Βγαίνουν από πώληση |
| Notice | {count} discount codes work only on old plans. | {count} κωδικοί έκπτωσης ισχύουν μόνο σε παλιά πλάνα. |
| Notice | {count} add-ons work only on old plans. | {count} πρόσθετα ισχύουν μόνο σε παλιά πλάνα. |
| Notice | {count} paid events will have no upgrade. | {count} πληρωμένες εκδηλώσεις δεν θα έχουν αναβάθμιση. |
| Notice | {product} has no price. | Δεν υπάρχει τιμή για: {product}. |
| Notice | All four together costs no less than buying them apart. | Και τα 4 μαζί δεν κοστίζουν λιγότερο από ό,τι χωριστά. |
| Refusal | Add at least one price. | Βάλτε τουλάχιστον μία τιμή. |
| Refusal | Add storage for {plan}. | Βάλτε αποθήκευση για: {plan}. |
| Refusal | Add a different number of guests for each size. | Βάλτε διαφορετικό αριθμό καλεσμένων σε κάθε μέγεθος. |
| Refusal | {plan} must cost more than {other}. | Η τιμή για «{plan}» πρέπει να είναι μεγαλύτερη από «{other}». |
| Refusal | {plan} needs at least as much storage as {other}. | Το «{plan}» χρειάζεται τουλάχιστον όση αποθήκευση έχει το «{other}». |
| Refusal | The prices changed since you opened them. Check them again. | Οι τιμές άλλαξαν από τότε που τις ανοίξατε. Ελέγξτε τις ξανά. |
| Refusal, plan editor | This plan is set in the price table. | Αυτό το πλάνο ορίζεται στον πίνακα τιμών. |
| Refusal, plan editor | This event type sells only what is in its price table. | Αυτός ο τύπος πουλάει μόνο ό,τι έχει ο πίνακας τιμών του. |

## 11. The owner's answers, 2026-12-30
1. **New module on a sold plan:** every event gets it, as decided on 2026-12-23.
2. **Social Feed gets everything but the invitation,** vendors too. Quiz & Polls stays switched off for the platform until it is ready, and then joins by itself.
3. **Single products:** print cards in all of them, and the gift account in the invitation. The new pages promise them.
4. **Extension:** sold, 12 more months, with its own price per product and size.
5. **Gifts:** only Social Feed and all four.
6. **Schedule sections and co-hosts:** no limit.
7. **Sizes:** the admin types them. If the largest is smaller than an old plan's limit, hosts on that old plan get no upgrade. The review says how many.
8. **Event date:** every product asks for it, the small ones too. See [the refund rule](2026-12-30-event-held-by-use-design.md).

## 12. Tests, order and what is left out
**Tests, server:** every module has a product rule; every product and type gives the expected modules; every code fits 30 characters. Each refusal alone and several together; a refused or stale save changes nothing. First save, price change, cleared price and back, changed size, copy, going back. A new module reaches the plan and every event on it. Upgrades with fewer guests or less storage refused in the list and at payment; invitation to all four allowed. An unpaid event pays on an archived plan; a refund puts an archived plan back.

**Tests, app:** config with and without `product`; names in both languages; every "full" message names a plan with more room; stories for the table, drawer, review and read-only plan. Then a signed-in check on staging at both widths.

**Order**
1. The plan rules, in their own order.
2. The upgrade rule and its app fixes. They are useful alone.
3. The migration, the server calls and the `product` field.
4. The app: names, create screen by product, new pages, admin screen.
5. On production: switch on the missing modules per type, then save one type, check it, and copy to the rest.

No table may be saved on production before step 4 is live. Until then an old app would show the six products as one list.

**Left out:** promo prices, other lengths or currencies, drafts and planned dates, different features per size, giving a new module to old events in bulk, plans for companies, and the refund split for plans without a date (a separate decision).
