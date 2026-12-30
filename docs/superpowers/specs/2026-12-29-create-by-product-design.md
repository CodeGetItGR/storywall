# Create screen by product

Piece 7 of [the new landing pages](2026-12-29-new-landing-pages-design.md) (section 11). The plan step first settles **what** the host buys, then **what size**.

- Code read: storywall `58af9e22`, guestwall-be `origin/staging`. Plans read from the public config of production and staging on 2026-12-29.
- **Approved by the owner on 2026-12-30: approach A, with no new heading.** Where this section and the rest disagree, this section wins:
  - The step keeps a heading the app already has: «Το πλάνο σας» / "Your plan". Wording 1 is dropped.
  - The step shows only what can be bought. The line for a missing product (wording 8, section 6) is dropped. The product asked for is still remembered.
  - Plans are made by the system from a price table (its own design), so a plan's product and size come from the server. `planProduct` stays as the fallback for plans made by hand.
  - Wording 6 («QR + ευχολόγιο» / "QR + guest book") is approved. The plan card's invitation line says «Ηλεκτρονικό προσκλητήριο» / "Digital invitation"; the rest of the app keeps its name.
  - **Every product asks for the date and place,** also QR, guest book and the invitation (section 5 says title only). Reason: [refunds when an event was used](2026-12-30-event-held-by-use-design.md).

## 1. The problem

The plan step asks "How many guests?" with one button per plan that takes guests (`guestChips`). It works only while those plans form one line: 150, 300, more. With Social Feed and "all four" each sold in 100, 200 and 300 guests, it shows every size twice and never says which is which. QR, wishbook and invitation plans don't appear there at all, only inside "Compare all plans".

Three smaller faults come from the same assumption:

- "Everything in {plan}, plus…" compares a plan with the one before it in the list, even if that is another product.
- The plan card has no tile for the invitation (`save_my_date` isn't in `CREATE_EVENT_FEATURE_KEYS`), so an invitation plan's card wouldn't mention it.
- A link's plan beats the host's own later pick after a reload, because it stays in the address.

## 2. Two approaches

**A. Product buttons at the top of the plan step (recommended).** One screen: product, size, plan card. Tapping a product changes the sizes and card below it. The number of steps stays the same.

**B. A separate product step before the plan step.** One question per screen, like the rest of the wizard. But every host gets one more step, and it must be skipped for one-product events and for "Choose" links. The step list, counter, Back, saved answers and old links all need new rules. The host also can't see how the price changes between products.

**Recommendation: A.** Less to break before the December release, and price and product are seen together. The cost is a taller screen on phones: six products make three rows of two.

## 3. The plan step

```
What would you like?
[ Digital invitation ] [ Social Feed       ]     name, and its price for this event type
[ QR Photo Upload    ] [ Digital guest book ]
[ QR + guest book    ] [ All four together  ]

How many guests are you inviting?                only when there are sizes to pick
( Up to 100 ) ( Up to 200 ) ( More than 200 )

[ plan card: name, price, what it includes, duration ]
Compare all plans
```

- **Products:** only those on sale for this event type. With one product the buttons are left out and the step looks as it does today.
- **Order:** as in the drawing, always the same.
- **Already chosen:** the link's product, else the host's saved one, else the product of the plan today's rule starts on (`defaultSelectedPlan`). "Continue" never waits for a tap.
- **Price on a button:** the cheapest duration of the product's cheapest plan for this event type. "From" only when there is more than one price.
- **Changing product** keeps the guest limit when the new product has a plan with the same one. Otherwise it picks that product's first plan.
- **Compare sheet:** plans grouped under their product's name. "Everything in…" compares only inside one product.
- **Plan card:** gets an invitation tile, shown first, with the icon we already have (`invitation.webp`).
- **Keyboard and screen readers:** the products are a radio group, like the guest buttons. The size question becomes a second heading.

## 4. Which product a plan is

One function, `planProduct` in `lib/site/products.ts`. The landing pages' shared parts (piece 1) add it, and the wizard uses the same one, so a page and the wizard can't disagree. Nothing new to fill in in admin.

| Plan contains | Product | Link value |
|---|---|---|
| Posts and invitation | All four | `ALL` |
| Posts | Social Feed | `FEED` |
| Invitation, no posts | Invitation | `INVITATION` |
| Gallery and wishbook | QR + wishbook | `QR_WISHBOOK` |
| Gallery | QR | `QR` |
| Wishbook | Wishbook | `WISHBOOK` |

A plan with none of these isn't hidden: it gets its own button with its own name. There is none on sale today.

**Watch out:** the rule reads what a plan contains, not its name. Staging's wedding plan `WISHBOOK` also contains the invitation, so it would show as "Digital invitation" at 29€. Fix it in admin before testing.

## 5. Sizes

- **One plan:** no size question, just the card. This is the normal case for invitation, QR, wishbook and QR + wishbook.
- **Several plans with rising guest limits:** today's buttons, inside the product.
- **Several plans without rising limits** (no limit, or the same one twice): buttons with the plans' own names, so no plan is out of reach.

Social Feed and "all four" ask for date and place, as today. The others ask only for a title, because the server requires a date only when a plan has posts. For the invitation, the host sets the date while designing it. Piece 8 must confirm that.

## 6. Event types without some products

The landing buttons carry a product but no event type, so the visitor picks the type first. That type may not have the product.

- The step shows the products that exist, starts on today's default and shows one line: what you chose isn't available for this event type (section 10).
- The product asked for is remembered. Going back and picking a type that has it selects it again.
- The line goes away as soon as the host taps a product.
- Changing the event type clears the plan and size, as today, but keeps the product.

## 7. Links, Back and reload

**New link:** `/events/new?step=type&product=INVITATION`, or `step=plan` when the page also knows the event type. It opens the pop-up like every create link. Upper or lower case both work. An unknown value is ignored.

| Link | Result |
|---|---|
| `product` | That product, on the type step (plan step with `type`). A saved run doesn't jump ahead to review with another plan. Title, date and other saved answers stay |
| `plan`, `option`, `step=details` (today's plan cards) | Works as today. The product comes from the plan |
| `plan` and `product` that disagree | The plan wins |
| `plan` no longer on sale | The link's product if it has one, else today's default |
| `code` | Fills the discount field, as today |
| None of these | The saved run, or today's default |

- **Back and Forward:** picking a product or size adds no history entry, like today's guest buttons. Back from details returns to the plan step with everything still picked. Back closes the compare sheet.
- **Reload:** the wizard uses `type`, `product`, `plan`, `option` and `code` once, then takes them out of the address, in the same change that already writes the step. From then on the saved answers decide. This also fixes the third fault in section 1.
- **Saved answers** gain `product`. Runs saved before this change don't have it, and it is worked out from their plan, so nobody loses a run.

## 8. Prices, sales and codes

- Button, card and pay prices all come from the same helpers (`getPlanPriceDetails`, `getOptionPriceDetails`), so a running sale counts everywhere. They refresh when a sale starts or ends (`useCampaignPriceClock`).
- The landing page's "from" is the lowest price over all event types. The wizard shows the price for the chosen type, which can be higher.
- Changing product changes the plan, so an applied code's discount is dropped and the typed code stays, as when changing plan today. The host applies it again.
- A code limited to some plans is refused by the server with today's message. Before the new plans go on sale, check that partner codes limited to old plans also list the new ones.
- No server change is needed.

## 9. Before the new plans exist

Nothing needs a switch. With the plans on sale today:

| Where | Plans | What the step shows |
|---|---|---|
| Production, every type | Full plans without the invitation | One product, so exactly today's step |
| Staging, weddings | QR, wishbook, bundle and START, STORY, SIGNATURE (with invitation) | Product buttons. The three full plans are the sizes of "all four" |
| Staging, other types | Full plans of one product each | Today's step |

- If the invitation is added to only some of a type's full plans, that type shows Social Feed and "all four" side by side. Every plan can still be bought.
- Production's START plans (weddings, baptisms) and several party and reunion plans have no wishbook, though the new pages promise it in every Social Feed. They must be taken off sale or given the wishbook when the new pages open. The launch check (section 14 of the main design) should test for this.

**Other screens that assume one line of plans**, not part of this piece:

- `findNextPlan`, used by the "storage is full" message, suggests the next plan in the list. It could name a smaller plan of another product. Fix it before the new plans go on sale.
- `EventPlanSelector` on the Save my date publish screen. That product is hidden on production.
- The plan cards on the wedding page: piece 10.

## 10. Wording to approve

Product names are the designer's, except the fourth, which has no card in the design. Nothing here is used until the owner says yes.

| # | Where | Greek | English |
|---|---|---|---|
| 1 | Heading, new | Τι θα θέλατε; | What would you like? |
| 2 | Product (designer's) | Ηλεκτρονικό προσκλητήριο | Digital invitation |
| 3 | Product (designer's) | Social Feed | Social Feed |
| 4 | Product (designer's) | QR Photo Upload | QR Photo Upload |
| 5 | Product (designer's) | Ψηφιακό ευχολόγιο | Digital guest book |
| 6 | Product, new | QR + ευχολόγιο | QR + guest book |
| 7 | Product (designer's) | Και τα 4 μαζί | All four together |
| 8 | Line when the type lacks the product, new | Αυτό που επιλέξατε δεν είναι διαθέσιμο για αυτή την εκδήλωση. | What you chose isn't available for this event type. |

Reused without change: «Πόσους καλεσμένους θα έχετε;», «Το πλάνο σας», «Έως {count}», «Πάνω από {count}», «Από {price}», «Σύγκριση όλων των πλάνων», «Όλα τα πλάνα» and their English. The heading «Μόνο φωτογραφίες ή ευχές;» / "Only photos or wishes?" leaves the compare sheet when plans are grouped by product, and stays on the landing pages.

**One mismatch to decide:** the invitation tile would use the app's existing name, «Ηλεκτρονική πρόσκληση» / "Online invitation". The button above it says «Ηλεκτρονικό προσκλητήριο» / "Digital invitation". Suggestion: the tile uses line 2. The app's name elsewhere stays.

## 11. Where the code goes

| File | Change |
|---|---|
| `lib/site/products.ts` | From piece 1, used as is |
| `lib/createEventProducts.ts` (new) | Products on sale, the chosen plan, sizes, prices |
| `lib/createEventPlanChoice.ts` | `guestChips` works inside one product. Invitation tile |
| `lib/createEventSteps.ts`, `lib/createEventWizardUrl.ts`, `lib/routes.ts` | The `product` value |
| `lib/createEventWizardDraft.ts` | Saves `product` |
| `hooks/useCreateEventFormController.ts` | Holds the product, uses link values once |
| `hooks/useCreateEventWizardPlanStep.ts`, `hooks/useCreateEventPlansSheet.ts` | Plain values for the screen |
| `components/event/create/wizard/plan/` | New `PlanProducts.tsx`. `PlanStep` and `PlansSheet` changed |

## 12. Tests

- **Products:** every row of section 4, a plan with none of the modules, one product, no product, fixed order.
- **Sizes:** Social Feed and "all four" with the same limits show each size once. One plan. No limits. Equal limits.
- **Choosing a plan:** each row of the link table, guest limit kept across products, an event type without the product, going back to one that has it.
- **Reload:** link says one plan, host picks another, reload keeps the host's pick. A run saved before this change still opens.
- **Prices:** sale on, sale ending while the step is open, one price without "from", a code's discount dropped on change.
- **Today's plans:** copies of production's plans give the same buttons, card and default as now.
- **Screens:** stories for six products, one product, one size, several sizes, missing product and the grouped sheet, in both languages and at phone and computer width.
- **By hand on staging:** each "Choose" button to the pay screen, Back, Forward, reload and Google sign-in half-way, on a real phone.

## 13. Order

1. Piece 1 merges first, for `planProduct`.
2. This piece merges before any new plan is created in admin, on staging or production.
3. The "Choose" buttons can use `product` before that: today's wizard ignores it.
