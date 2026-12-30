# An event also counts as held when guests use it

Date: 2026-12-30. Status: **approved by the owner on 2026-12-30**, wording included. A lawyer should read the sentence before release.

## The problem
A refund in the first 14 days keeps the event-day share (60% of the price by default) only once the event's date has passed. The date is what the host typed. A host can type a date ten weeks away, hold the event tomorrow, and get about 94% back automatically, even with 200 guest photos. This is true on every plan today, because the "well used" signal also waits for the date (`FraudSignals`, `EVENT_HELD_HIGH_USAGE`). On QR and guest book plans it is worse: they don't ask for a date at all.

## The rules
1. **Every plan asks for the date,** QR and guest book plans too. The server refuses to publish without one, as it already does for plans with Posts.
2. **The event counts as held** when any of these is true at the moment the host withdraws:
   - its date has passed (today's rule, for the earlier of the paid date and the current one);
   - guests added **20** photos, videos or wishes within any 24 hours;
   - on a plan with neither Posts nor the invitation: guests added **5** in total, at any time.
3. When it counts as held, the event-day share is kept, exactly as when the date has passed. Nothing else in the refund changes.
4. **Who counts as a guest:** everyone but the hosts and co-hosts. Uploads through the QR without an account count. Deleted ones count too, because deleting after the event is the pattern to catch.
5. **Automatic or checked:**
   - Small plans: automatic.
   - Other plans, when only the 20-in-24-hours rule applies: held for review, up to 10 days (`hold-days`), like a moved date today. If nobody decides, the rule applies.
6. **A purchase is judged by the terms it was bought under.** An event paid before the new terms go live keeps today's rule.
7. An invitation sold alone has no guest uploads, so only the date counts.

An event that already happened when the date was honest keeps the share even if nobody used it, as today.

## Where
- Server: `RefundComputation`, `UsageFacts`, `FraudSignals`, `WithdrawalService` (the evidence rule), the preview the host sees before withdrawing, the date check at creation and checkout, and the two numbers in the settings beside `reschedule-evidence-media`.
- Terms: a new version of the withdrawal information in both languages, and the checkout text.
- App: the create screen asks for the date and place on every product. The withdrawal screen shows the reason in the words of the terms.

## Wording (approved)
**Withdrawal terms, under "Event day":**

> Η εκδήλωσή σας θεωρείται επίσης ότι ξεκίνησε, όποια ημερομηνία κι αν έχετε δηλώσει, αν οι καλεσμένοι προσθέσουν 20 φωτογραφίες, βίντεο ή ευχές μέσα σε 24 ώρες. Στα πλάνα μόνο με QR ή ευχολόγιο αρκούν 5 συνολικά.

> Your event also counts as started, whatever date you entered, if guests add 20 photos, videos or wishes within 24 hours. On plans with only the QR or the guest book, 5 in total are enough.

**Payment page, after «μόλις ξεκινήσει η εκδήλωσή σας» / "once your event has started":**

| Plans | Greek | English |
|---|---|---|
| QR, guest book, both | (ή αν οι καλεσμένοι προσθέσουν 5 φωτογραφίες, βίντεο ή ευχές) | (or if guests add 5 photos, videos or wishes) |
| Social Feed, all four | (ή αν οι καλεσμένοι προσθέσουν 20 φωτογραφίες, βίντεο ή ευχές μέσα σε 24 ώρες) | (or if guests add 20 photos, videos or wishes within 24 hours) |

## Tests
- Fake date ten weeks away: 4 guest photos give the refund, 5 keep the share on a QR plan, and wishes count on a guest book plan.
- Social Feed: 19 in 24 hours, 20 in 24 hours, and 20 spread over a week. The second is held, and decided by the rule after 10 days.
- Host and co-host uploads never count. Uploads without an account do. Deleted ones do.
- Paid under the old terms: today's result.
- Honest date passed with no use: share kept. No consent at checkout: full refund.
- Payment page text fits the provider's limit in both languages.
- Creating and paying for a QR or guest book event without a date is refused.
