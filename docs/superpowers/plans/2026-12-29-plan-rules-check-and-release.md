# Plan rules: check by hand and release

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans, inline in one session. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prove both parts on a real copy of the app, then bring them to staging and production in the right order.

**Architecture:** Nothing is built here. G1 runs both repos on a throwaway database. G2 to G4 are the way to production.

**Tech Stack:** the project's `checking-signed-in-ui-locally`, `landing-a-pr-on-staging`, `preparing-a-release` and `finishing-a-release` skills.

**Specs:** [part 1](../specs/2026-12-29-invitation-brings-its-modules-design.md),
[part 2](../specs/2026-12-29-no-broken-plan-on-sale-design.md)

**Built first:** [modules that bring modules](2026-12-29-modules-bring-modules.md) (A, D),
[backend](2026-12-29-no-broken-plan-backend.md) (B, C), [host screens](2026-12-29-no-broken-plan-host.md) (F), [admin](2026-12-29-no-broken-plan-admin.md) (E)

## Rules for every task

- **Not before the December release is live** (storywall#495 and guestwall-be#199). Nothing here may reach `staging` while those two are open.
- **Frontend first, then backend, the same day**, on staging and on production. The new wizard sends a date only when the plan says
  it needs one, and the old backend never says so. The other way round, the old wizard sends no date and the new backend
  refuses the event. The release skills say backend first: this release is the exception.
- Push, open, merge and release only when the owner says so, each time.
- Never tick the visual check's box or the **How to test** boxes.
- No new words. A text that looks wrong is a question for the owner, in a popup with the old and new wording.
- The host's date step (F6 and F7) reaches staging in one pull request.

---

### Task G1: The whole flow by hand

Needs every task of the four other plans.

**Files:** none. A fault found here is fixed with a failing test first, in the task's own files.

- [ ] **Step 1: Start both repos on a throwaway database**

Load the skill `checking-signed-in-ui-locally`. The branch has a migration, so never use the shared `storywall-db`.

```bash
node .claude/skills/checking-signed-in-ui-locally/scripts/isolated-stack.mjs up --backend C:/Users/User/IdeaProjects/esm-plan-rules
```

Run the two commands it prints, in the background, with `BILLING_PROVIDER=MANUAL` added to the backend's: orders are then settled
in the admin and no card is needed. Expected: `http://localhost:8095/api/config` answers 200 and `http://localhost:3105` opens.

The accounts are the seeded ones: `admin@test.local` for the admin, `alice@test.local` for the host. The skill says where their password is.

- [ ] **Step 2: Part 1, the plan and its invitation** (admin at 1280×800, the rest at 390×844 and again at 1280×800)

| # | Do | Must see |
|---|---|---|
| 1 | Admin → Plans → Wedding → new plan, tick only Online invitation (`save_my_date`) | Schedule and RSVP are ticked and locked |
| 2 | Untick it, then tick it again | Both go back to what they were, then lock again |
| 3 | Give it a price for 12 months, Members nothing, Storage "Up to 5 GB", Live, Create | The plan is Live in the list |
| 4 | Open the grid's Schedule cell of that plan | "Included in plan" is on and locked, with "Comes with Online invitation." under it; its sections can be edited |
| 5 | The host creates an event on it, adds the Schedule and RSVP sections with the + button, saves | Both are offered and stay after a reload |
| 6 | Pay (step 3, row 5 says how), then open the invitation signed out, in a private window | The schedule with its sessions, and the reply form |
| 7 | Reply as a guest | The reply is taken |
| 8 | The host opens RSVP | The reply is there |

- [ ] **Step 3: Part 2, a plan with things left out** (same widths)

| # | Do | Must see |
|---|---|---|
| 1 | New wedding plan: tick Online invitation, Gallery, Gift account and Stories; leave Storage unpicked; Create | Create waits for the Storage choice; no Members field, because Posts isn't ticked |
| 2 | Pick "Unlimited", give no length, Live, Create | The plan is saved as hidden, text 7, with the reasons: Stories needs Posts, and there is no length |
| 3 | Untick Stories, add 12 months at 0.10 €, Create again | Refused for the price only; one plan in the list, not two |
| 4 | Set the price to 49 €, Create again | Live |
| 5 | The host creates an event on it | The wizard asks for the title and the date, not the place |
| 6 | Pay. The order stays open: copy its id from the backend log line `Manual checkout opened for order …`, then Admin → Billing ops → "Settle an order" | The event is live |
| 7 | The host fills in the gift account and shows its section, then opens the invitation signed out | The account is in place, with no button to another page |
| 8 | Settings of that event | Date and place are offered |
| 9 | Admin → the event's page → Gallery | Guest upload is on and locked; its QR code takes a photo signed out |
| 10 | The host creates a second event on the plan and doesn't pay. The admin hides the plan | The second event's Overview still shows the plan, its price and Pay |
| 11 | Pay for the second event and settle it | It goes live. Its Overview and QR codes page show the plan's name, not its code |
| 12 | The host starts a third event | The hidden plan isn't offered |
| 13 | Admin → the grid → Posts on that plan | It asks for Members in the same popover; the confirmation lists Schedule, Gallery or RSVP only if they change |
| 14 | Admin → a plan with events on it → take Posts off | Refused with text 6 and the right number |
| 15 | Copy a Live plan with a promo price | The copy is hidden and has no promo price |
| 16 | Admin → create an event for a host on the plan of row 4 | Only the date is required |

- [ ] **Step 4: Greek**

Rows 4 of step 2 and 2, 6, 7 and 14 of step 3 again in Greek. Expected: the words of the spec's table, nothing cut off at 390 px.

- [ ] **Step 5: Stop everything**

End your own dev server and backend, then:

```bash
node .claude/skills/checking-signed-in-ui-locally/scripts/isolated-stack.mjs down --db-port 5544
git checkout -- AGENTS.md
```

- [ ] **Step 6: Report**

Tell the owner which rows passed at which width, and any that didn't.

---

### Task G2: What will change for people

**Files:**
- Create: `scripts/plans-on-sale.mjs` in the scratchpad, not in the repository

- [ ] **Step 1: The December release is live**

`gh pr view 495 --json state` and `gh pr view 199 -R CodeGetItGR/guestwall-be --json state` both answer `MERGED`. If not, stop here.

- [ ] **Step 2: Check every plan on sale**

Save this as `plans-on-sale.mjs`. It only reads public answers.

```js
// Every plan on sale against the refusals of the spec, and what its card gains.
// Usage: node plans-on-sale.mjs https://api.storywall.gr   (or a saved answer: node plans-on-sale.mjs config.json)
import { readFileSync } from 'node:fs';

const BRINGS = { posts: ['gallery', 'schedule'], save_my_date: ['schedule', 'rsvp'] };
const NEED_POSTS = ['stories', 'playlist', 'quiz_polls', 'he_or_she', 'member_roles', 'vendors'];
const NEED_POSTS_OR_INVITATION = ['rsvp', 'schedule', 'wishlist'];
const MINIMUM = {
    EUR: 50, USD: 50, GBP: 30, CHF: 50, AUD: 50, CAD: 50, NZD: 50,
    SEK: 300, NOK: 300, DKK: 250, PLN: 200, CZK: 1500, RON: 200, BGN: 100,
};

const from = process.argv[2];
const answer = from.startsWith('http')
    ? await (await fetch(`${from}/api/config`)).json()
    : JSON.parse(readFileSync(from, 'utf8'));
const config = answer.data ?? answer;
const plans = config.planTiers.filter((plan) => plan.scope === 'EVENT' && plan.isPublic && plan.isAssignable);

/** The least a host would be asked: an ended promotion doesn't count, one that hasn't started does. */
const lowest = (plan, option) => {
    const ended = plan.discountEndsAt && new Date(plan.discountEndsAt) <= new Date();
    if (option.kind !== 'INITIAL' || ended) return option.priceAmountMinor;
    if (option.promoPriceAmountMinor != null) return option.promoPriceAmountMinor;
    return Math.round((option.priceAmountMinor * (100 - (plan.discountPercent ?? 0))) / 100);
};

let wrong = 0;
for (const plan of plans) {
    const keys = new Set(plan.moduleKeys);
    for (const key of plan.moduleKeys) BRINGS[key]?.forEach((brought) => keys.add(brought));
    const has = (key) => keys.has(key);
    const problems = [];
    if (!has('posts')) problems.push(...NEED_POSTS.filter(has).map((key) => `${key} needs posts`));
    if (!has('posts') && !has('save_my_date')) {
        problems.push(...NEED_POSTS_OR_INVITATION.filter(has).map((key) => `${key} needs posts or save_my_date`));
        if (!has('gallery') && !has('wishbook')) problems.push('nothing to open');
    }
    const minimum = MINIMUM[plan.priceCurrency];
    if (!minimum) problems.push(`currency ${plan.priceCurrency}`);
    for (const option of [...plan.initialOptions, ...plan.extensionOptions]) {
        if (lowest(plan, option) < minimum) problems.push(`${option.kind} ${option.months} months: price too low`);
    }
    if (plan.initialOptions.length === 0) problems.push('no length on sale');

    const gains = [...keys].filter((key) => !plan.moduleKeys.includes(key));
    if (has('gallery') && !has('posts') && plan.moduleConfigs?.gallery?.qrUploadEnabled === false) gains.push('QR upload');
    wrong += problems.length;
    console.log(
        `${problems.length ? 'WRONG' : 'ok   '} ${plan.eventTypeKey} ${plan.code} (${plan.name})`,
        problems.join('; '),
        gains.length ? `| card gains: ${gains.join(', ')}` : '',
    );
}
console.log(`${plans.length} plans on sale, ${wrong} problems.`);
```

```bash
node plans-on-sale.mjs https://api.staging.storywall.gr
node plans-on-sale.mjs https://api.storywall.gr
```

Expected: `0 problems` on both. On 2026-12-29 it was so: 14 plans on staging, 16 on production. A plan marked `WRONG` stays on sale
after the release and hosts see no difference, but its editor will list the problem: tell the owner which and why.

- [ ] **Step 3: List what the migration adds to plans that aren't on sale**

The script sees only plans on sale. For the others, the owner runs the "Query for the release" at the end of task A9 on production, or
gives a clear yes to run it. It only reads.

- [ ] **Step 4: Tell the owner**

In plain words: which plan cards gain Schedule, RSVP, Gallery or QR upload, and on which site. On 2026-12-29 no card changed on
production. On staging, START for weddings and baptisms gained RSVP, and Wishbook gained Schedule and RSVP. The invitation joins the
production plans on the December release day, so run it again after that.

---

### Task G3: Staging

- [ ] **Step 1: Bring both branches up to date**

Load `landing-a-pr-on-staging`. Merge `origin/staging` into both branches and run every check again: `tsc --noEmit`, `eslint .`,
`vitest run` and `next build` here, the whole Gradle suite with Docker there.

- Number clashes to look for after the merge: the migration `V244`, the error codes 5231 and 5232, the legal version's date.
- `git grep -n "EventUsage.memberLimit(" -- src/main` in the backend names only `GuestLimits` (task C7).

- [ ] **Step 2: Ask to push and open the pull requests**

On the owner's yes: one into `staging` in each repo. Each names the other, and says: frontend first, backend the same hour. The storywall one
lists any rule of `docs/seo-guidelines.md` it breaks as a **BLOCKER** (none expected: no route is added).

- [ ] **Step 3: Merge, on the owner's word**

storywall first, once its visual check allows it. When staging serves it, guestwall-be. If `LEGAL_POLICIES_VERSION` is set on Railway for
staging, the owner sets it to the new legal version (task C9) in the same deploy. Expected: the migration `V244` runs once and
`https://api.staging.storywall.gr/api/config` answers 200.

- [ ] **Step 4: Check on staging**

The owner signs in as admin in the browser pane. Run rows 1 to 8 of G1's step 2, and rows 1 to 5, 7, 8 and 10 to 15 of its step 3, with test payments.
Then open an older event of each kind and look for a change that shouldn't be there: a full plan, a photo QR, a wishbook.
Hide the plans and delete the events made for this.

- [ ] **Step 5: The legal pages**

`https://staging.storywall.gr/legal/privacy` and `/legal/terms` show the new sentences in both languages, and a signed-in account isn't asked to
accept anything again.

---

### Task G4: Production

- [ ] **Step 1: Prepare**

Load `preparing-a-release`. In both pull requests' **Deploy** section write: storywall first, then guestwall-be, the same day, and why;
and `LEGAL_POLICIES_VERSION`, if production sets it, moves to the new legal version (task C9).
**What's new** says in plain words what a host sees: Schedule and RSVP with every invitation, the date asked before payment, the gift
account shown on the invitation, paying for an event whose plan is no longer sold. The owner approves those words.

- [ ] **Step 2: Right before the merge**

Run G2's step 2 against production once more. Expected: `0 problems`.

- [ ] **Step 3: Release, on the owner's word**

Load `finishing-a-release`. Merge storywall, wait until www.storywall.gr serves it, then merge guestwall-be and wait until
`https://api.storywall.gr/api/config` answers from the new version: a plan with the invitation and no Posts says
`requirements.needsSchedule: true`.

- [ ] **Step 4: After deploying**

- [ ] The pricing page shows the same plans and prices as before, plus only the modules G2 announced.
- [ ] `node plans-on-sale.mjs https://api.storywall.gr` answers `0 problems` and no `card gains`.
- [ ] A new wedding event on a plan with the invitation, up to the payment page and no further: the date is asked, the price is right.
- [ ] An older invitation opens signed out as before.
- [ ] The admin's plan editor opens on three plans, with no problem listed.
- [ ] The privacy policy and the terms show the new sentences in both languages.
- [ ] Sentry shows no new error in either project for an hour.

If the backend has to go back, revert its code in a normal release but keep the file `V244`: it has run, and its rows are plain plan modules.
The frontend can stay, because it works with the old backend.
