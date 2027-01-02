# No broken plan on sale, backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The server refuses to sell a plan that can't work, and an event without Posts gets the right limits, date question, payment and gift account by itself.

**Architecture:** `PlanProblemFinder` works out what is wrong with a plan from its modules, prices and lengths; it is asked when a plan goes on sale and at every change to one that is. `GuestLimits` answers "what is this event's guest limit" once for every reader. The rest is worked out when it is read, so there is no migration and events already sold are right at once.

**Tech Stack:** Spring Boot, JPA, JUnit, Mockito, H2, Testcontainers (guestwall-be).

**Spec:** [2026-12-29-no-broken-plan-on-sale-design.md](../specs/2026-12-29-no-broken-plan-on-sale-design.md)

**The set, in building order:** [modules that bring modules](2026-12-29-modules-bring-modules.md), this plan,
[host screens](2026-12-29-no-broken-plan-host.md) and [admin](2026-12-29-no-broken-plan-admin.md), then
[check and release](2026-12-29-plan-rules-check-and-release.md).

## Rules for every task

- Not merged before the December release is live. Push only when the owner says so.
- Test first: write it, see it fail, write the code, see it pass, commit by file name.
- Work only in the worktree named below. The main checkout is shared with other sessions.
- Never edit a migration that exists. Number clashes (migration, error code) are checked again before the merge.
- One Gradle run at a time.

---

## Part 2, backend: the plan catalog (tasks B1 to B10)

Repo: guestwall-be, worktree `C:/Users/User/IdeaProjects/esm-plan-rules`. Every command runs there.
`J` = `src/main/java/event_social_media`, `T` = `src/test/java/event_social_media`.

- Part 1 is built first: `IncludedModules` exists and `PlanTierService.setModules` stores `IncludedModules.onPlan(...)`.
- Line numbers are those of `origin/staging` a1d763ac, except where a task says otherwise. Part 1 and earlier tasks move
  some of them, so match on the quoted lines.
- Order: B1, B2, B3, B4, B5, B6, B7, B8, B9, B10. B3 only prepares tests; without it B4 and B5 turn other tests red.
  B9 needs nothing, and the checkout section of part 2 needs B9.
- No migration.
- "On sale" is one check, `PlanProblemFinder.onSale(plan)`: an EVENT plan that is public and assignable.
- All refusals here are for EVENT plans. Account plans don't change.

---

### Task B1: ChargeableAmounts

**Files:**
- Create: `J/service/billing/ChargeableAmounts.java`
- Modify: `J/service/billing/CheckoutService.java:126-148, 1896, 1913, 1919-1923`
- Test: `T/service/billing/ChargeableAmountsTest.java`

- [ ] **Step 1: Write the failing test**

```java
package event_social_media.service.billing;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class ChargeableAmountsTest {

    @Test
    void onlyTheListedTwoDecimalCurrenciesAreSupported() {
        assertThat(ChargeableAmounts.supports("EUR")).isTrue();
        assertThat(ChargeableAmounts.supports("eur")).isTrue();
        assertThat(ChargeableAmounts.supports("JPY")).isFalse();
        assertThat(ChargeableAmounts.supports("KWD")).isFalse();
        assertThat(ChargeableAmounts.supports(null)).isFalse();
    }

    /** A supported currency without a minimum would let any price through. */
    @Test
    void everySupportedCurrencyHasAMinimum() {
        for (String currency : List.of("EUR", "USD", "GBP", "CHF", "SEK", "NOK", "DKK",
                "PLN", "CZK", "RON", "BGN", "AUD", "CAD", "NZD")) {
            assertThat(ChargeableAmounts.supports(currency)).as(currency).isTrue();
            assertThat(ChargeableAmounts.minimum(currency)).as(currency).isPositive();
        }
        assertThat(ChargeableAmounts.minimum("czk")).isEqualTo(1500L);
        assertThat(ChargeableAmounts.minimum("JPY")).isNull();
        assertThat(ChargeableAmounts.minimum(null)).isNull();
    }

    @Test
    void aPositiveAmountUnderTheMinimumIsBelowIt() {
        assertThat(ChargeableAmounts.belowMinimum(49, "EUR")).isTrue();
        assertThat(ChargeableAmounts.belowMinimum(50, "EUR")).isFalse();
        assertThat(ChargeableAmounts.belowMinimum(0, "EUR")).as("free is a different question").isFalse();
        assertThat(ChargeableAmounts.belowMinimum(1, "JPY")).isFalse();
        assertThat(ChargeableAmounts.belowMinimum(1, null)).isFalse();
    }

    @Test
    void checkoutAsksTheSameQuestion() {
        assertThat(CheckoutService.belowMinimumCharge(49, "EUR")).isTrue();
        assertThat(CheckoutService.belowMinimumCharge(50, "EUR")).isFalse();
    }
}
```

- [ ] **Step 2: Run it, see it fail**

`./gradlew test --tests "event_social_media.service.billing.ChargeableAmountsTest"`
Expected: compilation fails, `cannot find symbol: variable ChargeableAmounts`.

- [ ] **Step 3: Write the code**

New file `J/service/billing/ChargeableAmounts.java` (both maps and their comments move here unchanged):

```java
package event_social_media.service.billing;

import java.util.Map;
import java.util.Set;

/** What the payment provider can charge: which currencies, and the least it collects in each. */
public final class ChargeableAmounts {

    /**
     * Currencies whose minor unit is 1/100, which is what {@code amount_minor} assumes throughout.
     * An allowlist rather than a denylist: a currency nobody thought about must fail closed, because
     * the failure mode on the other side is charging a customer the wrong amount.
     */
    private static final Set<String> TWO_DECIMAL_CURRENCIES = Set.of(
            "EUR", "USD", "GBP", "CHF", "SEK", "NOK", "DKK",
            "PLN", "CZK", "RON", "BGN", "AUD", "CAD", "NZD");

    /**
     * The smallest amount the provider will collect a charge for, in minor units. A plan discount
     * (see {@code PriceBreakdownCalculator}) is applied to an admin-chosen percentage with no floor of its own, so
     * a steep enough one can cut a checkout's payable amount below this — sold anyway, that fails at
     * the provider instead of here, either as a raw API error or a session that opens but can never
     * be completed. Rounded up from Stripe's published per-currency minimums, not read from Stripe:
     * they do change, so reconfirm before relying on the exact figures for the low-volume currencies.
     */
    private static final Map<String, Long> MINIMUM_MINOR = Map.ofEntries(
            Map.entry("EUR", 50L), Map.entry("USD", 50L), Map.entry("GBP", 30L),
            Map.entry("CHF", 50L), Map.entry("AUD", 50L), Map.entry("CAD", 50L),
            Map.entry("NZD", 50L), Map.entry("SEK", 300L), Map.entry("NOK", 300L),
            Map.entry("DKK", 250L), Map.entry("PLN", 200L), Map.entry("CZK", 1500L),
            Map.entry("RON", 200L), Map.entry("BGN", 100L));

    private ChargeableAmounts() {
    }

    public static boolean supports(String currency) {
        return currency != null && TWO_DECIMAL_CURRENCIES.contains(currency.toUpperCase());
    }

    /** The smallest amount that can be charged in {@code currency}, or null when none is known. */
    public static Long minimum(String currency) {
        return currency == null ? null : MINIMUM_MINOR.get(currency.toUpperCase());
    }

    /** Whether the provider would refuse this amount. Free is fine, and so is a currency with no known minimum. */
    public static boolean belowMinimum(long amountMinor, String currency) {
        Long minimum = minimum(currency);
        return minimum != null && amountMinor > 0 && amountMinor < minimum;
    }
}
```

`CheckoutService.java`: delete lines 126-149, from

```java
    /**
     * Currencies whose minor unit is 1/100, which is what {@code amount_minor} assumes throughout.
```

to the end of the map and the blank line after it

```java
            Map.entry("RON", 200L), Map.entry("BGN", 100L));

```

so that `public class CheckoutService {`, a blank line and `/** Which flow a refusal is logged under: ...` follow each
other. `java.util.Map` and `java.util.Set` stay imported (used at 944 and 985).

Line 1896, old:

```java
        if (!TWO_DECIMAL_CURRENCIES.contains(currency.toUpperCase())) {
```

new:

```java
        if (!ChargeableAmounts.supports(currency)) {
```

Line 1913, old:

```java
                    flow, label, amountMinor, currency, currency, MIN_CHARGEABLE_AMOUNT_MINOR.get(currency.toUpperCase()));
```

new:

```java
                    flow, label, amountMinor, currency, currency, ChargeableAmounts.minimum(currency));
```

Lines 1919-1923, old:

```java
    /** Whether the provider would refuse this amount. Free is fine, and so is a currency with no known minimum. */
    public static boolean belowMinimumCharge(long amountMinor, String currency) {
        Long minimum = currency == null ? null : MIN_CHARGEABLE_AMOUNT_MINOR.get(currency.toUpperCase());
        return minimum != null && amountMinor > 0 && amountMinor < minimum;
    }
```

new:

```java
    /** {@link ChargeableAmounts#belowMinimum}. */
    public static boolean belowMinimumCharge(long amountMinor, String currency) {
        return ChargeableAmounts.belowMinimum(amountMinor, currency);
    }
```

- [ ] **Step 4: Run it, see it pass**

`./gradlew test --tests "event_social_media.service.billing.ChargeableAmountsTest" --tests "event_social_media.service.billing.CheckoutServiceTest" --tests "event_social_media.service.campaign.*"`

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/service/billing/ChargeableAmounts.java src/main/java/event_social_media/service/billing/CheckoutService.java src/test/java/event_social_media/service/billing/ChargeableAmountsTest.java
git commit -m "Move the chargeable currencies and minimums out of checkout

The plan catalog is about to ask the same questions.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task B2: What is wrong with a plan

Needs B1.

**Files:**
- Create: `J/dto/platform/PlanProblemCode.java`, `J/dto/platform/PlanProblemDto.java`,
  `J/exception/PlanNotSellableException.java`, `J/service/platform/PlanProblemFinder.java`
- Modify: `J/exception/ErrorCode.java:2129-2130`
- Test: `T/service/platform/PlanProblemFinderTest.java`; `T/exception/ErrorCodeTest.java` stays as it is and must pass

- [ ] **Step 0: Check that 5231 and 5232 are still free**

```bash
git fetch origin
for r in $(git for-each-ref --format='%(refname)' refs/heads refs/remotes); do
  git grep -hE "\((523[1-9])\)" "$r" -- src/main/java/event_social_media/exception/ErrorCode.java
done | sort -u
```

Expected: no output. If a number is taken, use the next free ones here, in B10 and in the frontend's `lib/api/errors.ts`.

- [ ] **Step 1: Write the failing test**

```java
package event_social_media.service.platform;

import event_social_media.dto.platform.PlanProblemCode;
import event_social_media.dto.platform.PlanProblemDto;
import event_social_media.exception.ErrorCode;
import event_social_media.exception.PlanNotSellableException;
import event_social_media.model.platform.CoverageOptionKind;
import event_social_media.model.platform.PlanCoverageOption;
import event_social_media.model.platform.PlanScope;
import event_social_media.model.platform.PlanTier;
import event_social_media.repository.platform.PlanCoverageOptionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static event_social_media.model.platform.CoverageOptionKind.EXTENSION;
import static event_social_media.model.platform.CoverageOptionKind.INITIAL;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class PlanProblemFinderTest {

    private final PlanCoverageOptionRepository repository = mock(PlanCoverageOptionRepository.class);
    private final PlanProblemFinder finder = new PlanProblemFinder(repository);
    private final List<PlanCoverageOption> live = new ArrayList<>();

    @BeforeEach
    void setUp() {
        when(repository.findByPlanTier_IdInAndActiveTrue(any())).thenReturn(live);
    }

    /** An EVENT plan in EUR with exactly these modules and no length. */
    private static PlanTier planWith(String... modules) {
        PlanTier plan = new PlanTier();
        plan.setId(UUID.randomUUID());
        plan.setCode("TEST");
        plan.setScope(PlanScope.EVENT);
        plan.setIsAssignable(true);
        plan.setIsPublic(false);
        plan.setPriceCurrency("EUR");
        plan.setModuleKeys(new LinkedHashSet<>(List.of(modules)));
        return plan;
    }

    private PlanCoverageOption sell(PlanTier plan, CoverageOptionKind kind, int months, long price) {
        PlanCoverageOption option = new PlanCoverageOption();
        option.setPlanTier(plan);
        option.setKind(kind);
        option.setMonths(months);
        option.setPriceAmountMinor(price);
        live.add(option);
        return option;
    }

    /** {@link #planWith} with a 12-month length at 49 EUR. */
    private PlanTier soldPlanWith(String... modules) {
        PlanTier plan = planWith(modules);
        sell(plan, INITIAL, 12, 4900);
        return plan;
    }

    private static PlanProblemDto modules(PlanProblemCode code, String... keys) {
        return new PlanProblemDto(code, List.of(keys), null, null, null, null);
    }

    private static PlanProblemDto tooLow(CoverageOptionKind kind, int months) {
        return new PlanProblemDto(PlanProblemCode.PRICE_TOO_LOW, List.of(), kind, months, 50L, "EUR");
    }

    // ---- plans that are fine ---------------------------------------------------

    @Test
    void theSmallPlansAndAFullOneHaveNoProblem() {
        for (String[] modules : new String[][] {
                {"gallery"},
                {"wishbook"},
                {"gallery", "wishbook"},
                {"save_my_date", "schedule", "rsvp"},
                {"save_my_date", "schedule", "rsvp", "wishlist", "gallery"},
                {"posts", "gallery", "schedule", "stories", "playlist", "quiz_polls", "he_or_she", "member_roles",
                        "vendors", "rsvp", "wishlist", "wishbook", "co_hosts", "theme", "qr_cards"}}) {
            live.clear();
            assertThat(finder.find(soldPlanWith(modules))).as(String.join(", ", modules)).isEmpty();
        }
    }

    @Test
    void anAccountPlanHasNoProblems() {
        PlanTier account = planWith();
        account.setScope(PlanScope.ACCOUNT);

        assertThat(finder.find(account)).isEmpty();
        assertThat(finder.findAll(List.of(account))).isEmpty();
    }

    // ---- modules ---------------------------------------------------------------

    @Test
    void modulesOfTheFeedNeedPosts() {
        PlanTier plan = soldPlanWith("vendors", "member_roles", "he_or_she", "quiz_polls", "playlist", "stories", "gallery");

        assertThat(finder.find(plan)).containsExactly(modules(PlanProblemCode.NEEDS_POSTS,
                "stories", "playlist", "quiz_polls", "he_or_she", "member_roles", "vendors"));
    }

    @Test
    void theInvitationDoesNotOpenModulesOfTheFeed() {
        assertThat(finder.find(soldPlanWith("save_my_date", "stories")))
                .containsExactly(modules(PlanProblemCode.NEEDS_POSTS, "stories"));
    }

    @Test
    void repliesScheduleAndGiftsNeedPostsOrTheInvitation() {
        assertThat(finder.find(soldPlanWith("gallery", "wishlist", "schedule", "rsvp")))
                .containsExactly(modules(PlanProblemCode.NEEDS_POSTS_OR_INVITATION, "rsvp", "schedule", "wishlist"));
    }

    @Test
    void aPlanGuestsCannotOpenAtAll() {
        assertThat(finder.find(soldPlanWith("co_hosts", "theme", "qr_cards")))
                .containsExactly(modules(PlanProblemCode.NOTHING_TO_OPEN));
        live.clear();
        assertThat(finder.find(soldPlanWith())).containsExactly(modules(PlanProblemCode.NOTHING_TO_OPEN));
    }

    // ---- prices ----------------------------------------------------------------

    @Test
    void aPriceOfZeroOrUnderTheMinimumIsTooLow() {
        PlanTier plan = planWith("gallery");
        sell(plan, EXTENSION, 6, 0);
        sell(plan, INITIAL, 12, 50);
        sell(plan, INITIAL, 3, 49);

        assertThat(finder.find(plan)).containsExactly(tooLow(INITIAL, 3), tooLow(EXTENSION, 6));
    }

    @Test
    void aPromoPriceUnderTheMinimumIsTooLow() {
        PlanTier plan = planWith("gallery");
        sell(plan, INITIAL, 12, 4900).setPromoPriceAmountMinor(49L);

        assertThat(finder.find(plan)).containsExactly(tooLow(INITIAL, 12));
    }

    @Test
    void thePlansDiscountCountsForLengthsButNotForExtensions() {
        PlanTier plan = planWith("gallery");
        plan.setDiscountPercent(new BigDecimal("99"));
        sell(plan, INITIAL, 12, 4900);
        sell(plan, EXTENSION, 12, 4900);

        assertThat(finder.find(plan)).as("49 cents after the discount").containsExactly(tooLow(INITIAL, 12));

        plan.setDiscountPercent(new BigDecimal("100"));
        assertThat(finder.find(plan)).as("nothing left to charge").containsExactly(tooLow(INITIAL, 12));
    }

    @Test
    void aPromoPriceReplacesThePlansDiscount() {
        PlanTier plan = planWith("gallery");
        plan.setDiscountPercent(new BigDecimal("100"));
        sell(plan, INITIAL, 12, 4900).setPromoPriceAmountMinor(3900L);

        assertThat(finder.find(plan)).isEmpty();
    }

    @Test
    void aPromotionThatEndedDoesNotCountAndOneToComeDoes() {
        PlanTier plan = planWith("gallery");
        plan.setDiscountPercent(new BigDecimal("100"));
        sell(plan, INITIAL, 12, 4900);
        sell(plan, INITIAL, 6, 4900).setPromoPriceAmountMinor(49L);

        plan.setDiscountStartsAt(OffsetDateTime.now().minusDays(9));
        plan.setDiscountEndsAt(OffsetDateTime.now().minusDays(1));
        assertThat(finder.find(plan)).isEmpty();

        plan.setDiscountStartsAt(OffsetDateTime.now().plusDays(1));
        plan.setDiscountEndsAt(OffsetDateTime.now().plusDays(9));
        assertThat(finder.find(plan)).containsExactly(tooLow(INITIAL, 6), tooLow(INITIAL, 12));
    }

    /** There is no minimum to name. The currency itself is refused where it is saved. */
    @Test
    void pricesInNoCurrencyOrAnUnsupportedOneAreNotJudged() {
        PlanTier plan = planWith("gallery");
        sell(plan, INITIAL, 12, 1);

        plan.setPriceCurrency("JPY");
        assertThat(finder.find(plan)).isEmpty();
        plan.setPriceCurrency(null);
        assertThat(finder.find(plan)).isEmpty();
    }

    // ---- lengths ---------------------------------------------------------------

    @Test
    void anExtensionAloneIsNoLengthToBuy() {
        PlanTier plan = planWith("gallery");
        sell(plan, EXTENSION, 6, 2900);

        assertThat(finder.find(plan)).containsExactly(modules(PlanProblemCode.NO_DURATION));
    }

    @Test
    void manyPlansAreAnsweredTogether() {
        PlanTier broken = soldPlanWith("stories", "gallery");
        PlanTier unsold = planWith("gallery");
        PlanTier fine = soldPlanWith("gallery");

        assertThat(finder.findAll(List.of(broken, unsold, fine))).isEqualTo(Map.of(
                broken.getId(), List.of(modules(PlanProblemCode.NEEDS_POSTS, "stories")),
                unsold.getId(), List.of(modules(PlanProblemCode.NO_DURATION)),
                fine.getId(), List.of()));
    }

    // ---- the two refusals ------------------------------------------------------

    @Test
    void goingOnSaleNamesEveryProblem() {
        PlanTier plan = planWith("stories", "rsvp");
        sell(plan, EXTENSION, 6, 10);

        assertThatThrownBy(() -> finder.requireSellable(plan))
                .isInstanceOfSatisfying(PlanNotSellableException.class, refused -> {
                    assertThat(refused.getStatus()).isEqualTo(HttpStatus.CONFLICT);
                    assertThat(refused.getErrorCode()).isEqualTo(ErrorCode.PLAN_TIER_NOT_SELLABLE);
                    assertThat(refused.getDetails()).isEqualTo(Map.of("problems", List.of(
                            modules(PlanProblemCode.NEEDS_POSTS, "stories"),
                            modules(PlanProblemCode.NEEDS_POSTS_OR_INVITATION, "rsvp"),
                            modules(PlanProblemCode.NOTHING_TO_OPEN),
                            tooLow(EXTENSION, 6),
                            modules(PlanProblemCode.NO_DURATION))));
                });
        assertThatCode(() -> finder.requireSellable(soldPlanWith("gallery"))).doesNotThrowAnyException();
    }

    @Test
    void aChangeIsRefusedOnlyForAProblemItAdds() {
        PlanTier plan = soldPlanWith("gallery", "stories", "playlist");
        List<PlanProblemDto> before = finder.find(plan);

        plan.setModuleKeys(new LinkedHashSet<>(List.of("gallery", "stories")));
        assertThatCode(() -> finder.requireNoNewProblem(plan, before)).as("one of two repaired").doesNotThrowAnyException();

        plan.setModuleKeys(new LinkedHashSet<>(List.of("gallery", "stories", "vendors")));
        assertThatThrownBy(() -> finder.requireNoNewProblem(plan, before))
                .isInstanceOfSatisfying(PlanNotSellableException.class, refused -> assertThat(refused.getDetails())
                        .as("the answer lists the old problem too")
                        .isEqualTo(Map.of("problems", List.of(modules(PlanProblemCode.NEEDS_POSTS, "stories", "vendors")))));
    }

    @Test
    void lengthsAreComparedOneAtATime() {
        PlanTier plan = planWith("gallery");
        sell(plan, INITIAL, 3, 10);
        sell(plan, INITIAL, 12, 4900);
        List<PlanProblemDto> before = finder.find(plan);

        assertThatCode(() -> finder.requireNoNewProblem(plan, before)).doesNotThrowAnyException();

        sell(plan, EXTENSION, 3, 10);
        assertThatThrownBy(() -> finder.requireNoNewProblem(plan, before)).isInstanceOf(PlanNotSellableException.class);
    }

    @Test
    void losingTheLastLengthIsNeverANewProblem() {
        PlanTier plan = soldPlanWith("gallery");
        List<PlanProblemDto> before = finder.find(plan);
        live.clear();

        assertThatCode(() -> finder.requireNoNewProblem(plan, before)).doesNotThrowAnyException();
    }

    @Test
    void onSaleIsAnEventPlanThatIsPublicAndAssignable() {
        PlanTier plan = planWith("gallery");
        assertThat(PlanProblemFinder.onSale(plan)).as("hidden").isFalse();
        plan.setIsPublic(true);
        assertThat(PlanProblemFinder.onSale(plan)).isTrue();
        plan.setIsAssignable(false);
        assertThat(PlanProblemFinder.onSale(plan)).as("archived").isFalse();
        plan.setIsAssignable(true);
        plan.setScope(PlanScope.ACCOUNT);
        assertThat(PlanProblemFinder.onSale(plan)).as("an account plan").isFalse();
    }
}
```

- [ ] **Step 2: Run it, see it fail**

`./gradlew test --tests "event_social_media.service.platform.PlanProblemFinderTest"`
Expected: compilation fails, `cannot find symbol: class PlanProblemFinder`.

- [ ] **Step 3: Write the code**

`J/exception/ErrorCode.java`, old lines 2129-2130:

```java
    /** 5228 — This guest already asked this partner from this event. {@code 409}. */
    INQUIRY_ALREADY_SENT(5230),
```

new (the first javadoc named the wrong number):

```java
    /** 5230 — This guest already asked this partner from this event. {@code 409}. */
    INQUIRY_ALREADY_SENT(5230),

    /**
     * 5231 — The plan can't go on sale, or a change would add a problem to one that is. {@code 409};
     * {@code details.problems} lists everything wrong with it.
     */
    PLAN_TIER_NOT_SELLABLE(5231),

    /** 5232 — Posts can't leave a plan that has events. {@code 409}; {@code details.eventCount} says how many. */
    PLAN_TIER_POSTS_REQUIRED(5232),
```

`J/dto/platform/PlanProblemCode.java`:

```java
package event_social_media.dto.platform;

/** What can be wrong with a plan on sale. See {@link PlanProblemDto}. */
public enum PlanProblemCode {

    /** Modules guests reach only through the feed, on a plan without Posts. */
    NEEDS_POSTS,

    /** Modules shown on the feed or the invitation, on a plan with neither. */
    NEEDS_POSTS_OR_INVITATION,

    /** None of Posts, Gallery, Wishbook and the invitation. */
    NOTHING_TO_OPEN,

    /** A length that would be charged nothing, or less than the provider collects. */
    PRICE_TOO_LOW,

    /** No live INITIAL option. */
    NO_DURATION
}
```

`J/dto/platform/PlanProblemDto.java`:

```java
package event_social_media.dto.platform;

import event_social_media.model.platform.CoverageOptionKind;

import java.util.List;

/**
 * One thing wrong with a plan. The admin app words it.
 *
 * @param moduleKeys         the modules a {@code NEEDS_...} code is about; empty for the others, never null
 * @param kind               {@code PRICE_TOO_LOW} only, like the three after it: the length's kind
 * @param months             the length
 * @param minimumAmountMinor the least that can be charged
 * @param currency           the plan's currency
 */
public record PlanProblemDto(PlanProblemCode code, List<String> moduleKeys, CoverageOptionKind kind, Integer months,
                             Long minimumAmountMinor, String currency) {
}
```

`J/exception/PlanNotSellableException.java`:

```java
package event_social_media.exception;

import event_social_media.dto.platform.PlanProblemDto;
import lombok.Getter;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Map;

/** 409 {@link ErrorCode#PLAN_TIER_NOT_SELLABLE}, listing everything wrong with the plan. */
@Getter
public class PlanNotSellableException extends ApiException implements HasErrorDetails {

    private final Map<String, Object> details;

    public PlanNotSellableException(String planCode, List<PlanProblemDto> problems) {
        super("Plan " + planCode + " can't be on sale like this.", HttpStatus.CONFLICT, ErrorCode.PLAN_TIER_NOT_SELLABLE);
        this.details = Map.of("problems", problems);
    }
}
```

`J/service/platform/PlanProblemFinder.java`:

```java
package event_social_media.service.platform;

import event_social_media.dto.platform.PlanProblemCode;
import event_social_media.dto.platform.PlanProblemDto;
import event_social_media.exception.PlanNotSellableException;
import event_social_media.model.event.ModuleKey;
import event_social_media.model.platform.CoverageOptionKind;
import event_social_media.model.platform.PlanCoverageOption;
import event_social_media.model.platform.PlanScope;
import event_social_media.model.platform.PlanTier;
import event_social_media.repository.platform.PlanCoverageOptionRepository;
import event_social_media.service.billing.ChargeableAmounts;
import event_social_media.service.collaboration.CollaborationPricing;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * What is wrong with an EVENT plan, from its modules, prices and lengths. A plan goes on sale only with
 * nothing wrong. One already on sale refuses only a change that adds a problem, so an older plan can be
 * repaired step by step. Reads the repository, not the option service, which calls this.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class PlanProblemFinder {

    /** Guests reach these only through the feed. */
    private static final List<String> NEED_POSTS = Stream.of(ModuleKey.STORIES, ModuleKey.PLAYLIST,
                    ModuleKey.QUIZ_POLLS, ModuleKey.HE_OR_SHE, ModuleKey.MEMBER_ROLES, ModuleKey.VENDORS)
            .map(ModuleKey::getKey).toList();

    /** Shown on the feed and on the invitation. */
    private static final List<String> NEED_POSTS_OR_INVITATION = Stream.of(ModuleKey.RSVP, ModuleKey.SCHEDULE,
                    ModuleKey.WISHLIST)
            .map(ModuleKey::getKey).toList();

    private static final Comparator<PlanCoverageOption> INITIAL_FIRST_THEN_SHORTEST =
            Comparator.comparing(PlanCoverageOption::getKind).thenComparing(PlanCoverageOption::getMonths);

    private final PlanCoverageOptionRepository planCoverageOptionRepository;

    /** Public and assignable. Account plans are never on sale. */
    public static boolean onSale(PlanTier plan) {
        return plan.getScope() == PlanScope.EVENT
                && Boolean.TRUE.equals(plan.getIsPublic()) && Boolean.TRUE.equals(plan.getIsAssignable());
    }

    /** Every problem of an EVENT plan, on sale or not. Empty for an ACCOUNT plan. */
    public List<PlanProblemDto> find(PlanTier plan) {
        return findAll(List.of(plan)).getOrDefault(plan.getId(), List.of());
    }

    /** {@link #find} for several plans with one query, by plan id. ACCOUNT plans are left out. */
    public Map<UUID, List<PlanProblemDto>> findAll(Collection<PlanTier> plans) {
        List<PlanTier> eventPlans = plans.stream().filter(plan -> plan.getScope() == PlanScope.EVENT).toList();
        if (eventPlans.isEmpty()) {
            return Map.of();
        }
        Map<UUID, List<PlanCoverageOption>> liveByPlan = planCoverageOptionRepository
                .findByPlanTier_IdInAndActiveTrue(eventPlans.stream().map(PlanTier::getId).toList()).stream()
                .collect(Collectors.groupingBy(option -> option.getPlanTier().getId()));
        Map<UUID, List<PlanProblemDto>> found = new HashMap<>();
        for (PlanTier plan : eventPlans) {
            found.put(plan.getId(), problemsOf(plan, liveByPlan.getOrDefault(plan.getId(), List.of())));
        }
        return found;
    }

    /**
     * Call when {@code plan} is going on sale.
     *
     * @throws PlanNotSellableException when anything is wrong with it
     */
    public void requireSellable(PlanTier plan) {
        List<PlanProblemDto> problems = find(plan);
        if (!problems.isEmpty()) {
            throw refused(plan, problems);
        }
    }

    /**
     * Call after a change to a plan that was and stays on sale, in the change's transaction, so a refusal
     * rolls it back. Compared one module or one length at a time. Having no length left is not counted
     * here: retiring the last one has its own rule in {@link PlanCoverageOptionService}.
     *
     * @param before what {@link #find} answered before the change
     * @throws PlanNotSellableException when the change added a problem; it lists the older ones too
     */
    public void requireNoNewProblem(PlanTier plan, List<PlanProblemDto> before) {
        List<PlanProblemDto> after = find(plan);
        if (!oneByOne(before).containsAll(oneByOne(after))) {
            throw refused(plan, after);
        }
    }

    private static PlanNotSellableException refused(PlanTier plan, List<PlanProblemDto> problems) {
        log.warn("Plan change rejected: reason=not_sellable plan={} problems={}", plan.getCode(), problems);
        return new PlanNotSellableException(plan.getCode(), problems);
    }

    private static Set<String> oneByOne(List<PlanProblemDto> problems) {
        Set<String> single = new HashSet<>();
        for (PlanProblemDto problem : problems) {
            switch (problem.code()) {
                case NEEDS_POSTS, NEEDS_POSTS_OR_INVITATION ->
                        problem.moduleKeys().forEach(key -> single.add(problem.code() + ":" + key));
                case PRICE_TOO_LOW -> single.add(problem.code() + ":" + problem.kind() + ":" + problem.months());
                case NOTHING_TO_OPEN -> single.add(problem.code().name());
                case NO_DURATION -> { }
            }
        }
        return single;
    }

    private static List<PlanProblemDto> problemsOf(PlanTier plan, List<PlanCoverageOption> live) {
        Set<String> modules = plan.getModuleKeys();
        boolean posts = modules.contains(ModuleKey.POSTS.getKey());
        boolean invitation = modules.contains(ModuleKey.SAVE_MY_DATE.getKey());
        List<PlanProblemDto> problems = new ArrayList<>();
        if (!posts) {
            addModules(problems, PlanProblemCode.NEEDS_POSTS, NEED_POSTS, modules);
        }
        if (!posts && !invitation) {
            addModules(problems, PlanProblemCode.NEEDS_POSTS_OR_INVITATION, NEED_POSTS_OR_INVITATION, modules);
            if (!modules.contains(ModuleKey.GALLERY.getKey()) && !modules.contains(ModuleKey.WISHBOOK.getKey())) {
                problems.add(new PlanProblemDto(PlanProblemCode.NOTHING_TO_OPEN, List.of(), null, null, null, null));
            }
        }
        // In a currency with no known minimum there is nothing to compare with; saving one is refused.
        Long minimum = ChargeableAmounts.minimum(plan.getPriceCurrency());
        if (minimum != null) {
            live.stream()
                    .filter(option -> lowestPrice(plan, option) < minimum)
                    .sorted(INITIAL_FIRST_THEN_SHORTEST)
                    .forEach(option -> problems.add(new PlanProblemDto(PlanProblemCode.PRICE_TOO_LOW, List.of(),
                            option.getKind(), option.getMonths(), minimum, plan.getPriceCurrency())));
        }
        if (live.stream().noneMatch(option -> option.getKind() == CoverageOptionKind.INITIAL)) {
            problems.add(new PlanProblemDto(PlanProblemCode.NO_DURATION, List.of(), null, null, null, null));
        }
        return problems;
    }

    private static void addModules(List<PlanProblemDto> problems, PlanProblemCode code, List<String> needy,
                                   Set<String> modules) {
        List<String> found = needy.stream().filter(modules::contains).toList();
        if (!found.isEmpty()) {
            problems.add(new PlanProblemDto(code, found, null, null, null, null));
        }
    }

    /**
     * The least a host would be asked for this option: its price, or what the plan's own promotion makes of
     * it. A promotion that has ended doesn't count; one that hasn't started does, because nobody checks
     * again when it starts. Extensions are never discounted.
     */
    private static long lowestPrice(PlanTier plan, PlanCoverageOption option) {
        long price = option.getPriceAmountMinor();
        boolean ended = plan.getDiscountEndsAt() != null && !OffsetDateTime.now().isBefore(plan.getDiscountEndsAt());
        if (option.getKind() != CoverageOptionKind.INITIAL || ended) {
            return price;
        }
        if (option.getPromoPriceAmountMinor() != null) {
            return option.getPromoPriceAmountMinor();
        }
        return plan.getDiscountPercent() == null ? price
                : CollaborationPricing.applyDiscount(price, plan.getDiscountPercent());
    }
}
```

- [ ] **Step 4: Run it, see it pass**

`./gradlew test --tests "event_social_media.service.platform.PlanProblemFinderTest" --tests "event_social_media.exception.ErrorCodeTest"`

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/exception/ErrorCode.java src/main/java/event_social_media/exception/PlanNotSellableException.java src/main/java/event_social_media/dto/platform/PlanProblemCode.java src/main/java/event_social_media/dto/platform/PlanProblemDto.java src/main/java/event_social_media/service/platform/PlanProblemFinder.java src/test/java/event_social_media/service/platform/PlanProblemFinderTest.java
git commit -m "Work out what is wrong with a plan

Its modules, prices and lengths, in one class. Nothing asks it yet.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task B3: Tests stop breaking the plans on sale

Needs part 1's `IncludedModules`. Only test files change, so there is no failing step: every test is green before and
after. Without this, B4 and B5 refuse what these tests set up:

- they take Posts off a seeded plan that has events (5232). All tests share one H2 database and some commit events, so
  even a test that made none can find one there.
- they create a plan already on sale, which has no length yet (5231).

What each test checks stays the same.

**Files:**
- Modify: `T/support/TestFixtures.java:49-58, 101, 158` and the tests named below

- [ ] **Step 1: Add the helper**

`TestFixtures.java`, imports. After `import event_social_media.repository.user.UserRepository;` (line 48):

```java
import event_social_media.service.event.EventModuleSyncService;
import event_social_media.service.platform.IncludedModules;
import event_social_media.service.platform.PlanModulesAddedEvent;
import event_social_media.service.platform.PlatformConfigChangedEvent;
```

After `import lombok.RequiredArgsConstructor;` (line 51):

```java
import org.springframework.context.ApplicationEventPublisher;
```

After `import java.util.Map;` (line 57):

```java
import java.util.Set;
import java.util.TreeSet;
```

After the field `private final com.fasterxml.jackson.databind.ObjectMapper objectMapper;` (line 101):

```java
    private final EventModuleSyncService eventModuleSyncService;
    private final ApplicationEventPublisher eventPublisher;
```

After `addExtensionOption` (ends at line 158):

```java

    /**
     * Puts exactly {@code moduleKeys}, and what they bring, on a plan and its events, without the admin's
     * rules: a plan with events can't lose Posts (5232), and the seeded plans hold events other tests
     * committed. For a test about a small plan, not about editing one.
     */
    public void setPlanModules(UUID planTierId, Set<String> moduleKeys) {
        PlanTier plan = planTierRepository.findById(planTierId).orElseThrow();
        Set<String> after = IncludedModules.with(moduleKeys);
        Set<String> added = new TreeSet<>(after);
        added.removeAll(plan.getModuleKeys());
        Set<String> removed = new TreeSet<>(plan.getModuleKeys());
        removed.removeAll(after);

        plan.setModuleKeys(after);
        PlanTier saved = planTierRepository.save(plan);
        eventModuleSyncService.syncPlanModules(saved, added, removed);
        eventPublisher.publishEvent(new PlatformConfigChangedEvent());
        if (!added.isEmpty()) {
            eventPublisher.publishEvent(new PlanModulesAddedEvent(planTierId));
        }
    }
```

- [ ] **Step 2: Use it where Posts leaves a seeded plan**

One call changes, its arguments don't. Seven of the files then no longer use `planTierService`, so its import and field go.
The `planTierService.setModules(` calls that aren't here keep or add Posts, or edit a plan that has none by then, and stay.
Each block is the change to one file, as it is after part 1. By hand, or all of them from one file with
`git apply --ignore-whitespace <file>` (an empty last line belongs to its block).

```diff
--- a/src/test/java/event_social_media/controller/billing/UpgradeCheckoutControllerTest.java
+++ b/src/test/java/event_social_media/controller/billing/UpgradeCheckoutControllerTest.java
@@ -148,3 +148,3 @@ private Event datelessLite(User host) {
         Event event = fixtures.newEventHostedBy(host);
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("gallery"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery"));
         fixtures.newPaidOrder(event, event.getCoverageOption().getPriceAmountMinor());
```

```diff
--- a/src/test/java/event_social_media/controller/event/EventControllerFindByIdTest.java
+++ b/src/test/java/event_social_media/controller/event/EventControllerFindByIdTest.java
@@ -40,4 +40,2 @@
 
-import event_social_media.service.platform.PlanTierService;
-
 import static org.mockito.ArgumentMatchers.any;
@@ -82,4 +80,2 @@ class EventControllerFindByIdTest {
     private TestFixtures fixtures;
-    @Autowired
-    private PlanTierService planTierService;
 
@@ -157,3 +153,3 @@ void findById_sendsAFullEventsCapabilities() throws Exception {
     void findById_sendsALiteEventsCapabilities() throws Exception {
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("gallery", "wishbook"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery", "wishbook"));
 
```

```diff
--- a/src/test/java/event_social_media/controller/event/LiteEventCreateControllerTest.java
+++ b/src/test/java/event_social_media/controller/event/LiteEventCreateControllerTest.java
@@ -6,3 +6,2 @@
 import event_social_media.repository.platform.PlanTierRepository;
-import event_social_media.service.platform.PlanTierService;
 import event_social_media.support.TestFixtures;
@@ -35,3 +34,2 @@ class LiteEventCreateControllerTest {
     @Autowired private PlanTierRepository planTierRepository;
-    @Autowired private PlanTierService planTierService;
     @Autowired private TestFixtures fixtures;
@@ -69,3 +67,3 @@ private PlanTier weddingPlan(Set<String> modules) {
                 .orElseThrow();
-        planTierService.setModules(plan.getId(), modules);
+        fixtures.setPlanModules(plan.getId(), modules);
         return plan;
```

```diff
--- a/src/test/java/event_social_media/service/billing/EventAddonServiceTest.java
+++ b/src/test/java/event_social_media/service/billing/EventAddonServiceTest.java
@@ -291,3 +291,3 @@ private Event draftOn(String... modules) {
         Event event = fixtures.newDraftEventHostedBy(fixtures.newUser());
-        planTierService.setModules(event.getPlanTier().getId(), Set.of(modules));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of(modules));
         fixtures.seedModules(event, eventModuleRepository);
```

```diff
--- a/src/test/java/event_social_media/service/billing/LiteEventCheckoutDetailsTest.java
+++ b/src/test/java/event_social_media/service/billing/LiteEventCheckoutDetailsTest.java
@@ -92,3 +92,3 @@ void setUp() {
         lite = planTierRepository.findByScopeAndEventTypeKeyAndIsDefaultTrue(PlanScope.EVENT, "WEDDING").orElseThrow();
-        planTierService.setModules(lite.getId(), Set.of("gallery"));
+        fixtures.setPlanModules(lite.getId(), Set.of("gallery"));
         dearer = fixtures.dearerPlanThan(lite);
@@ -227,3 +227,3 @@ void anUpgradeToAnotherLitePlanNeedsNoDate() {
         Event event = liveLite();
-        planTierService.setModules(dearer.getId(), Set.of("gallery", "wishbook"));
+        fixtures.setPlanModules(dearer.getId(), Set.of("gallery", "wishbook"));
 
@@ -241,3 +241,3 @@ void detailsSentForAnotherLitePlanAreNotKept() {
         Event event = liveLite();
-        planTierService.setModules(dearer.getId(), Set.of("gallery", "wishbook"));
+        fixtures.setPlanModules(dearer.getId(), Set.of("gallery", "wishbook"));
 
```

```diff
--- a/src/test/java/event_social_media/service/event/EventCapabilitiesIntegrationTest.java
+++ b/src/test/java/event_social_media/service/event/EventCapabilitiesIntegrationTest.java
@@ -12,3 +12,2 @@
 import event_social_media.repository.event.EventRepository;
-import event_social_media.service.platform.PlanTierService;
 import event_social_media.support.TestFixtures;
@@ -40,4 +39,2 @@ class EventCapabilitiesIntegrationTest {
     @Autowired
-    private PlanTierService planTierService;
-    @Autowired
     private EventRepository eventRepository;
@@ -71,3 +68,3 @@ void aFullEventTakesGuestsAndOpensOnItsFeed() {
     void aLiveBundleEventOpensOnItsGalleryWithBothGuestActions() {
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("gallery", "wishbook"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery", "wishbook"));
 
@@ -84,3 +81,3 @@ void aLiveBundleEventOpensOnItsGalleryWithBothGuestActions() {
     void aWishbookEventOpensOnItsWishbook() {
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("wishbook"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("wishbook"));
 
@@ -94,3 +91,3 @@ void aWishbookEventOpensOnItsWishbook() {
     void aLiteDraftIsStillLiteButItsGuestCodeDoesNothingYet() {
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("gallery", "wishbook"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery", "wishbook"));
         event.setStatus(EventStatus.DRAFT);
@@ -107,3 +104,3 @@ void aLiteDraftIsStillLiteButItsGuestCodeDoesNothingYet() {
     void aDeletedLiteEventKeepsItsKindForItsHost() {
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("gallery"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery"));
         event.setDeletedAt(OffsetDateTime.now());
@@ -119,3 +116,3 @@ void aDeletedLiteEventKeepsItsKindForItsHost() {
     void aSuspendedLiteEventKeepsItsKindForItsHost() {
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("gallery"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery"));
         fixtures.suspend(event);
@@ -130,3 +127,3 @@ void aSuspendedLiteEventKeepsItsKindForItsHost() {
     void aSaveMyDateOnlyEventShowsItsDetailsAndSendsItsSessions() {
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("save_my_date"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("save_my_date"));
 
```

```diff
--- a/src/test/java/event_social_media/service/event/EventInvitationServiceTest.java
+++ b/src/test/java/event_social_media/service/event/EventInvitationServiceTest.java
@@ -17,3 +17,2 @@
 import event_social_media.service.notification.email.EmailSender;
-import event_social_media.service.platform.PlanTierService;
 import event_social_media.support.TestFixtures;
@@ -42,4 +41,2 @@ class EventInvitationServiceTest {
     @Autowired
-    private PlanTierService planTierService;
-    @Autowired
     private EventMemberRepository eventMemberRepository;
@@ -71,3 +68,3 @@ void aGuestCannotAcceptAnInvitationToAnEventWithoutTheFeed() {
         EventInvitation invitation = fixtures.newInvitation(event, null);
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("gallery", "wishbook"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery", "wishbook"));
         User guest = fixtures.newUser();
@@ -82,3 +79,3 @@ void anInvitationToAnEventWithoutTheFeedIsNotOpenForSignup() {
         EventInvitation invitation = fixtures.newInvitation(event, null);
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("gallery"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery"));
 
@@ -91,3 +88,3 @@ void aCoHostInvitationStillWorksOnAnEventWithoutTheFeed() {
         fixtures.seedModules(event, eventModuleRepository);
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("gallery", "co_hosts"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery", "co_hosts"));
         String coHostEmail = "cohost-" + UUID.randomUUID() + "@example.com";
@@ -115,3 +112,3 @@ void aCoHostInvitationOnAnEventWithoutTheFeedIsOpenForSignup() {
         eventInvitationRepository.save(invitation);
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("gallery", "co_hosts"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery", "co_hosts"));
 
```

```diff
--- a/src/test/java/event_social_media/service/event/EventMemberLiteEventTest.java
+++ b/src/test/java/event_social_media/service/event/EventMemberLiteEventTest.java
@@ -11,3 +11,2 @@
 import event_social_media.repository.event.EventMemberRepository;
-import event_social_media.service.platform.PlanTierService;
 import event_social_media.support.TestFixtures;
@@ -37,4 +36,2 @@ class EventMemberLiteEventTest {
     @Autowired
-    private PlanTierService planTierService;
-    @Autowired
     private EventMemberRepository eventMemberRepository;
@@ -66,3 +63,3 @@ private EventMemberRequestDto attendee(User user) {
     void anAccountLinkedMemberCannotBeAddedToAnEventWithoutTheFeed() {
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("gallery", "wishbook"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery", "wishbook"));
         User guest = fixtures.newUser();
@@ -78,3 +75,3 @@ void anAccountLinkedMemberCannotBeAddedToAnEventWithoutTheFeed() {
     void anAccountLessHonoreeCanStillBeAddedToAnEventWithoutTheFeed() {
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("gallery", "wishbook"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery", "wishbook"));
 
@@ -109,3 +106,3 @@ private UUID claimableMember(User guest, EventRole invitationRole) {
     void aMemberCannotBeClaimedOnAnEventWithoutTheFeed() {
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("gallery", "wishbook"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery", "wishbook"));
         User guest = fixtures.newUser();
```

```diff
--- a/src/test/java/event_social_media/service/event/EventSessionSaveMyDateTest.java
+++ b/src/test/java/event_social_media/service/event/EventSessionSaveMyDateTest.java
@@ -10,3 +10,2 @@
 import event_social_media.repository.event.EventModuleRepository;
-import event_social_media.service.platform.PlanTierService;
 import event_social_media.support.TestFixtures;
@@ -37,4 +36,2 @@ class EventSessionSaveMyDateTest {
     @Autowired
-    private PlanTierService planTierService;
-    @Autowired
     private TestFixtures fixtures;
@@ -61,3 +58,3 @@ private EventSessionRequestDto request(String title) {
     void aSaveMyDateOnlyEventsHostAddsEditsAndListsSessions() {
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("save_my_date"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("save_my_date"));
         // Without the schedule the invitation brings, so that Save my date alone is what lets the host in.
@@ -77,3 +74,3 @@ void aSaveMyDateOnlyEventsHostAddsEditsAndListsSessions() {
     void anEventWithNeitherScheduleNorSaveMyDateIsRefused() {
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("wishbook"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("wishbook"));
 
```

```diff
--- a/src/test/java/event_social_media/service/event/GuestJoinPolicyTest.java
+++ b/src/test/java/event_social_media/service/event/GuestJoinPolicyTest.java
@@ -3,3 +3,2 @@
 import event_social_media.model.event.Event;
-import event_social_media.service.platform.PlanTierService;
 import event_social_media.support.TestFixtures;
@@ -24,4 +23,2 @@ class GuestJoinPolicyTest {
     @Autowired
-    private PlanTierService planTierService;
-    @Autowired
     private TestFixtures fixtures;
@@ -42,3 +39,3 @@ void anEventWithTheFeedTakesGuests() {
     void aGalleryOnlyEventTakesNoGuests() {
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("gallery"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery"));
 
```

```diff
--- a/src/test/java/event_social_media/service/event/LiteEventScheduleTest.java
+++ b/src/test/java/event_social_media/service/event/LiteEventScheduleTest.java
@@ -259,3 +259,3 @@ private PlanTier litePlan() {
         PlanTier plan = fixtures.dearerPlanThan(weddingDefault());
-        planTierService.setModules(plan.getId(), Set.of("gallery"));
+        fixtures.setPlanModules(plan.getId(), Set.of("gallery"));
         return planTierRepository.findByCodeAndScope(plan.getCode(), PlanScope.EVENT).orElseThrow();
```

```diff
--- a/src/test/java/event_social_media/service/event/QrLinkDefaultsSweepQueryPostgresTest.java
+++ b/src/test/java/event_social_media/service/event/QrLinkDefaultsSweepQueryPostgresTest.java
@@ -61,3 +61,3 @@ private void liveEventOn(Set<String> modules) {
         planModules = Set.copyOf(planTierRepository.findById(plan.getId()).orElseThrow().getModuleKeys());
-        planTierService.setModules(plan.getId(), modules);
+        fixtures.setPlanModules(plan.getId(), modules);
     }
```

```diff
--- a/src/test/java/event_social_media/service/event/QrLinkServiceTest.java
+++ b/src/test/java/event_social_media/service/event/QrLinkServiceTest.java
@@ -1169,3 +1169,3 @@ void aLiteEventGetsOneGuestCodeAndNothingElse() {
         fixtures.seedModules(event, eventModuleRepository);
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("gallery", "wishbook"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery", "wishbook"));
 
@@ -1184,3 +1184,3 @@ void theSweepFindsALiteEventOnlyUntilItHasItsGuestCode() {
         fixtures.seedModules(event, eventModuleRepository);
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("gallery", "wishbook"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery", "wishbook"));
         assertTrue(eventsMissingDefaultLinks().contains(event.getId()));
@@ -1197,3 +1197,3 @@ void theSweepFindsAnUpgradedLiteEventUntilItHasItsJoinLink() {
         fixtures.seedModules(event, eventModuleRepository);
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("gallery", "wishbook"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery", "wishbook"));
         qrLinkService.provisionDefaultsForEvent(event.getId());
@@ -1224,3 +1224,3 @@ void theBundlesGuestCodeOffersBothActionsWithoutSignIn() {
         fixtures.seedModules(event, eventModuleRepository);
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("gallery", "wishbook"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery", "wishbook"));
         qrLinkService.provisionDefaultsForEvent(event.getId());
@@ -1238,3 +1238,3 @@ void aWishbookOnlyGuestCodeOffersOnlyWishes() {
         fixtures.seedModules(event, eventModuleRepository);
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("wishbook"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("wishbook"));
         qrLinkService.provisionDefaultsForEvent(event.getId());
@@ -1265,3 +1265,3 @@ void theGuestCodeKeepsWorkingAfterAnUpgradeToAFullPlan() {
         fixtures.seedModules(event, eventModuleRepository);
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("gallery"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery"));
         qrLinkService.provisionDefaultsForEvent(event.getId());
@@ -1284,3 +1284,3 @@ void anOldJoinCodeStopsWorkingOnceTheEventTakesNoGuests() {
         String token = defaultLink(QrTargetType.EVENT_JOIN).getToken();
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("gallery"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery"));
 
@@ -1292,3 +1292,3 @@ void requireGuestAction_refusesAnActionTheCodeDoesNotOffer() {
         fixtures.seedModules(event, eventModuleRepository);
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("gallery"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery"));
         qrLinkService.provisionDefaultsForEvent(event.getId());
@@ -1310,3 +1310,3 @@ private void invitationOnly() {
         fixtures.seedModules(event, eventModuleRepository);
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("save_my_date", "rsvp"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("save_my_date", "rsvp"));
         coverUntil(OffsetDateTime.now().plusDays(30));
@@ -1347,3 +1347,3 @@ void anInvitationOnlyLinkStopsWorkingWhenTheInvitationIsSwitchedOff() {
         String token = defaultLink(QrTargetType.EVENT_JOIN).getToken();
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("rsvp"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("rsvp"));
 
@@ -1356,3 +1356,3 @@ void aLiteEventWithTheInvitationGetsItsLinkBesideTheGuestCode() {
         fixtures.seedModules(event, eventModuleRepository);
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("wishbook"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("wishbook"));
         qrLinkService.provisionDefaultsForEvent(event.getId());
```

```diff
--- a/src/test/java/event_social_media/service/platform/ModuleWritePathEnforcementTest.java
+++ b/src/test/java/event_social_media/service/platform/ModuleWritePathEnforcementTest.java
@@ -43,3 +43,3 @@ void postingAfterThePlanDropsThePostsModule_isRejected() {
         try {
-            planTierService.setModules(planId, Set.of("gallery"));
+            fixtures.setPlanModules(planId, Set.of("gallery"));
 
```

```diff
--- a/src/test/java/event_social_media/service/platform/ModuleUnlockAvailabilityTest.java
+++ b/src/test/java/event_social_media/service/platform/ModuleUnlockAvailabilityTest.java
@@ -187,3 +187,3 @@ void unlockForOneModule_doesNotOpenAnother() {
     void anAdminsInvitationGrantOpensTheScheduleAndRsvp_andTakingItBackClosesThem() {
-        planTierService.setModules(event.getPlanTier().getId(), Set.of("wishbook"));
+        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("wishbook"));
         goLive();
```

```diff
--- a/src/test/java/event_social_media/service/platform/PlanTierModulesTest.java
+++ b/src/test/java/event_social_media/service/platform/PlanTierModulesTest.java
@@ -275,3 +275,3 @@ void setModules_switchesWhatAModuleBringsOnForThePlansEvents() {
         UUID planId = live.getPlanTier().getId();
-        planTierService.setModules(planId, Set.of("wishbook"));
+        fixtures.setPlanModules(planId, Set.of("wishbook"));
         assertFalse(row(live, "rsvp").getIsEnabled());
```

- [ ] **Step 3: Module edits that are about the edit itself use a hidden plan with no events**

`T/service/platform/PlanTierModulesTest.java`, old (99-103):

```java
    @Test
    void setModules_withAnEmptySet_removesThemAll() {
        planTierService.setModules(eventPlanId(), Set.of());
        assertTrue(planTierRepository.findById(eventPlanId()).orElseThrow().getModuleKeys().isEmpty());
    }
```

new. BASIC is on sale, where an empty plan is now refused (spec: nothing for guests to open); a hidden plan may be empty:

```java
    @Test
    void setModules_withAnEmptySet_removesThemAllFromAHiddenPlan() {
        UUID id = createEventPlan("WEDDING");
        planTierService.setModules(id, Set.of());
        assertTrue(planTierRepository.findById(id).orElseThrow().getModuleKeys().isEmpty());
    }
```

Old (164), in `setModules_announcesAddedModulesOnly`:

```java
        UUID planId = liveEvent().getPlanTier().getId();
```

new:

```java
        UUID planId = createEventPlan("WEDDING");
```

The helper `saved` that part 1 added (A2) takes Posts off BASIC. That is refused as soon as any other test has committed an
event on BASIC, so it would fail or pass by the order of the classes. Old:

```java
    private Set<String> saved(String... moduleKeys) {
        planTierService.setModules(eventPlanId(), Set.of(moduleKeys));
        return planTierRepository.findById(eventPlanId()).orElseThrow().getModuleKeys();
    }
```

new (JUnit makes a new instance for each test, so each gets its own plan):

```java
    /** Not BASIC: its events, some of them committed by other tests, keep Posts on it. */
    private UUID hiddenPlanId;

    private Set<String> saved(String... moduleKeys) {
        if (hiddenPlanId == null) {
            hiddenPlanId = createEventPlan("WEDDING");
        }
        planTierService.setModules(hiddenPlanId, Set.of(moduleKeys));
        return planTierRepository.findById(hiddenPlanId).orElseThrow().getModuleKeys();
    }
```

`T/service/platform/PlanTierDuplicateTest.java`, in part 1's `duplicating_toATypeWithoutTheInvitation_leavesWhatItBroughtBehind`
(A3), old:

```java
        planTierService.setModules(source.getId(), Set.of("save_my_date"));
```

new, set on the plan itself, as the test above it does:

```java
        source.setModuleKeys(IncludedModules.with(Set.of("save_my_date")));
        planTierRepository.saveAndFlush(source);
```

- [ ] **Step 4: Plans that tests create start hidden**

`T/service/platform/PlanTierServiceTest.java:69` and `T/service/platform/PlanTierGiftableTest.java:42`, old:

```java
        dto.setIsPublic(true);
```

new:

```java
        dto.setIsPublic(false);
```

Nothing in either class needs these plans public.

Four tests need a plan hosts can buy, so it goes on sale after it has a length.

`T/service/event/EventCreationGuardsTest.java`, old (169-175):

```java
        dto.setIsPublic(true);
        // A plan is for sale only with a currency and a live duration; the option is added below.
        dto.setPriceCurrency("EUR");
        planTierService.create(dto);
        PlanTier plan = planTierRepository.findByCodeAndScope(dto.getCode(), PlanScope.EVENT).orElseThrow();
        fixtures.addInitialOption(plan, 12, 4900L);
        return plan;
```

new:

```java
        dto.setIsPublic(false);
        dto.setPriceCurrency("EUR");
        planTierService.create(dto);
        PlanTier plan = planTierRepository.findByCodeAndScope(dto.getCode(), PlanScope.EVENT).orElseThrow();
        // A plan goes on sale only with a currency and a live duration.
        fixtures.addInitialOption(plan, 12, 4900L);
        plan.setIsPublic(true);
        return planTierRepository.saveAndFlush(plan);
```

`T/controller/theme/EventCreationThemeTest.java` (264-269), `T/service/quiz/HeOrSheModuleSeedingTest.java` (131-136) and
`T/service/theme/ThemeModuleSeedingTest.java` (131-136) each have, old:

```java
        dto.setIsPublic(true);
        dto.setPriceCurrency("EUR");
        planTierService.create(dto);
        PlanTier plan = planTierRepository.findByCodeAndScope(dto.getCode(), PlanScope.EVENT).orElseThrow();
        fixtures.addInitialOption(plan, 12, 4900L);
        return plan;
```

new, in each:

```java
        dto.setIsPublic(false);
        dto.setPriceCurrency("EUR");
        planTierService.create(dto);
        PlanTier plan = planTierRepository.findByCodeAndScope(dto.getCode(), PlanScope.EVENT).orElseThrow();
        fixtures.addInitialOption(plan, 12, 4900L);
        plan.setIsPublic(true);
        return planTierRepository.saveAndFlush(plan);
```

`AdminAuditTrailTest` needs nothing here: part 1 (A2) already made it remove the wishbook, which keeps Posts.

- [ ] **Step 5: Run them, all green**

```bash
./gradlew test \
  --tests "event_social_media.controller.billing.UpgradeCheckoutControllerTest" \
  --tests "event_social_media.controller.event.EventControllerFindByIdTest" \
  --tests "event_social_media.controller.event.LiteEventCreateControllerTest" \
  --tests "event_social_media.controller.theme.EventCreationThemeTest" \
  --tests "event_social_media.service.billing.EventAddonServiceTest" \
  --tests "event_social_media.service.billing.LiteEventCheckoutDetailsTest" \
  --tests "event_social_media.service.event.*" \
  --tests "event_social_media.service.platform.*" \
  --tests "event_social_media.service.quiz.HeOrSheModuleSeedingTest" \
  --tests "event_social_media.service.theme.ThemeModuleSeedingTest"
```

`QrLinkDefaultsSweepQueryPostgresTest` skips itself without Docker. Have Docker running, and check in the report that it
ran.

- [ ] **Step 6: Commit**

```bash
git add src/test/java/event_social_media/support/TestFixtures.java \
  src/test/java/event_social_media/controller/billing/UpgradeCheckoutControllerTest.java \
  src/test/java/event_social_media/controller/event/EventControllerFindByIdTest.java \
  src/test/java/event_social_media/controller/event/LiteEventCreateControllerTest.java \
  src/test/java/event_social_media/controller/theme/EventCreationThemeTest.java \
  src/test/java/event_social_media/service/billing/EventAddonServiceTest.java \
  src/test/java/event_social_media/service/billing/LiteEventCheckoutDetailsTest.java \
  src/test/java/event_social_media/service/event/EventCapabilitiesIntegrationTest.java \
  src/test/java/event_social_media/service/event/EventCreationGuardsTest.java \
  src/test/java/event_social_media/service/event/EventInvitationServiceTest.java \
  src/test/java/event_social_media/service/event/EventMemberLiteEventTest.java \
  src/test/java/event_social_media/service/event/EventSessionSaveMyDateTest.java \
  src/test/java/event_social_media/service/event/GuestJoinPolicyTest.java \
  src/test/java/event_social_media/service/event/LiteEventScheduleTest.java \
  src/test/java/event_social_media/service/event/QrLinkDefaultsSweepQueryPostgresTest.java \
  src/test/java/event_social_media/service/event/QrLinkServiceTest.java \
  src/test/java/event_social_media/service/platform/ModuleUnlockAvailabilityTest.java \
  src/test/java/event_social_media/service/platform/ModuleWritePathEnforcementTest.java \
  src/test/java/event_social_media/service/platform/PlanTierDuplicateTest.java \
  src/test/java/event_social_media/service/platform/PlanTierGiftableTest.java \
  src/test/java/event_social_media/service/platform/PlanTierModulesTest.java \
  src/test/java/event_social_media/service/platform/PlanTierServiceTest.java \
  src/test/java/event_social_media/service/quiz/HeOrSheModuleSeedingTest.java \
  src/test/java/event_social_media/service/theme/ThemeModuleSeedingTest.java
git commit -m "Tests set up small plans without the admin's rules

Taking Posts off a plan with events and creating a plan already on sale are
about to be refused. What the tests check is unchanged.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task B4: Going on sale, and changing a plan that is

Needs B1, B2, B3.

Who creates a plan already on sale today: the admin's new plan form and the tests changed in B3. `PlanCatalogBootstrap`,
`DevDataSeeder` and `LoadTestDataSeeder` don't go through `PlanTierService.create`, and the bootstrap's plans each have a
length, so no seeder changes.

Two refusals answer on their own, before the list of problems: no currency (5019) and one we can't charge in (5021).

Going on sale also asks the campaign price guard, whichever field did it. Until now `patch` asked it only when
`isAssignable` or `priceCurrency` was sent, so a hidden copy with a cheap length could go public with `isPublic` alone
under a campaign that takes it below the minimum.

**Files:**
- Create: `J/exception/PlanCurrencyUnsupportedException.java`
- Modify: `J/service/platform/PlanTierService.java:3-4, 10, 32, 92, 124, 149, 183, 218-223`,
  `J/service/billing/CheckoutService.java:1889-1891`
- Test: `T/service/platform/PlanTierOnSaleTest.java` (new), `T/service/campaign/CampaignPriceGuardTest.java`

- [ ] **Step 1: Write the failing tests**

`T/service/campaign/CampaignPriceGuardTest.java`, before the closing brace (line 119):

```java

    /** A copy starts hidden, and its lengths were never checked against the campaigns. */
    @Test
    void puttingAHiddenPlanWithACheapDurationOnSaleIsRefused() {
        option.setPriceAmountMinor(100L);
        optionRepository.saveAndFlush(option);
        plan.setIsPublic(false);
        planTierRepository.saveAndFlush(plan);
        campaign("Black Friday", -1, 24);
        PlanTierPatchDto patch = new PlanTierPatchDto();
        patch.setIsPublic(true);

        assertThatThrownBy(() -> planTierService.patch(plan.getId(), patch))
                .satisfies(thrown -> refusedNaming(thrown, "Black Friday"));
    }
```

Run it before adding the second file, which doesn't compile yet:

`./gradlew test --tests "event_social_media.service.campaign.CampaignPriceGuardTest"`
Expected: the new test fails, `Expecting code to raise a throwable.`

New file `T/service/platform/PlanTierOnSaleTest.java`:

```java
package event_social_media.service.platform;

import event_social_media.dto.platform.PlanProblemCode;
import event_social_media.dto.platform.PlanProblemDto;
import event_social_media.dto.platform.PlanTierPatchDto;
import event_social_media.dto.platform.PlanTierRequestDto;
import event_social_media.exception.ConflictException;
import event_social_media.exception.ErrorCode;
import event_social_media.exception.PlanCurrencyUnsupportedException;
import event_social_media.exception.PlanNotSellableException;
import event_social_media.model.platform.CoverageOptionKind;
import event_social_media.model.platform.PlanScope;
import event_social_media.model.platform.PlanTier;
import event_social_media.repository.platform.PlanTierRepository;
import event_social_media.support.TestFixtures;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * What it takes to put a plan on sale, and what a change to one on sale may not do. Which problems there
 * are is {@link PlanProblemFinderTest}. A refused change rolls back, so a test ends at its refusal.
 */
@SpringBootTest
@Transactional
class PlanTierOnSaleTest {

    @Autowired
    private PlanTierService planTierService;
    @Autowired
    private PlanTierRepository planTierRepository;
    @Autowired
    private TestFixtures fixtures;

    private static PlanTierRequestDto request(boolean isPublic, String currency) {
        PlanTierRequestDto dto = new PlanTierRequestDto();
        dto.setCode("SALE_" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        dto.setScope(PlanScope.EVENT);
        dto.setEventTypeKey("WEDDING");
        dto.setName("Sale test plan");
        dto.setSortOrder(9);
        dto.setIsDefault(false);
        dto.setIsAssignable(true);
        dto.setIsPublic(isPublic);
        dto.setPriceCurrency(currency);
        return dto;
    }

    /** Hidden, with every default module and no length. */
    private PlanTier hiddenPlan(String currency) {
        return planTierRepository.findById(planTierService.create(request(false, currency)).getId()).orElseThrow();
    }

    /** Hidden and complete: 12 months at 49 EUR. */
    private PlanTier completePlan() {
        PlanTier plan = hiddenPlan("EUR");
        fixtures.addInitialOption(plan, 12, 4900L);
        return plan;
    }

    /** On sale without being asked, as a plan from before these rules is. */
    private PlanTier alreadyOnSale(PlanTier plan) {
        plan.setIsPublic(true);
        return planTierRepository.saveAndFlush(plan);
    }

    private static PlanTierPatchDto goPublic() {
        PlanTierPatchDto patch = new PlanTierPatchDto();
        patch.setIsPublic(true);
        return patch;
    }

    private static PlanTierPatchDto currency(String currency) {
        PlanTierPatchDto patch = new PlanTierPatchDto();
        patch.setPriceCurrency(currency);
        return patch;
    }

    private static PlanTierPatchDto discount(String percent) {
        PlanTierPatchDto patch = new PlanTierPatchDto();
        patch.setDiscountPercent(new BigDecimal(percent));
        return patch;
    }

    private static PlanProblemDto tooLow(int months, long minimum, String currency) {
        return new PlanProblemDto(PlanProblemCode.PRICE_TOO_LOW, List.of(), CoverageOptionKind.INITIAL, months,
                minimum, currency);
    }

    private static final PlanProblemDto NO_DURATION =
            new PlanProblemDto(PlanProblemCode.NO_DURATION, List.of(), null, null, null, null);

    private static Map<String, Object> problems(PlanProblemDto... problems) {
        return Map.of("problems", List.of(problems));
    }

    // ---- going on sale ---------------------------------------------------------

    @Test
    void aCompletePlanGoesOnSale() {
        PlanTier plan = completePlan();

        assertTrue(planTierService.patch(plan.getId(), goPublic()).getIsPublic());
    }

    /** A new plan has no length yet, so it can't be created on sale. */
    @Test
    void aPlanCannotBeCreatedOnSale() {
        PlanNotSellableException refused = assertThrows(PlanNotSellableException.class,
                () -> planTierService.create(request(true, "EUR")));

        assertEquals(problems(NO_DURATION), refused.getDetails());
    }

    @Test
    void goingOnSaleNamesEverythingThatIsWrong() {
        PlanTier plan = hiddenPlan("EUR");
        planTierService.setModules(plan.getId(), Set.of("gallery", "stories"));
        fixtures.addInitialOption(plan, 6, 10L);

        PlanNotSellableException refused = assertThrows(PlanNotSellableException.class,
                () -> planTierService.patch(plan.getId(), goPublic()));

        assertEquals(problems(
                new PlanProblemDto(PlanProblemCode.NEEDS_POSTS, List.of("stories"), null, null, null, null),
                tooLow(6, 50L, "EUR")), refused.getDetails());
    }

    @Test
    void anArchivedPlanIsCheckedWhenItComesBackOnSale() {
        PlanTier plan = hiddenPlan("EUR");
        plan.setIsAssignable(false);
        alreadyOnSale(plan); // public, but archived
        PlanTierPatchDto unarchive = new PlanTierPatchDto();
        unarchive.setIsAssignable(true);

        assertThrows(PlanNotSellableException.class, () -> planTierService.patch(plan.getId(), unarchive));
    }

    @Test
    void aPlanWithoutACurrencyCannotGoOnSale() {
        PlanTier plan = hiddenPlan(null);
        fixtures.addInitialOption(plan, 12, 4900L);

        ConflictException refused = assertThrows(ConflictException.class,
                () -> planTierService.patch(plan.getId(), goPublic()));

        assertEquals(ErrorCode.PLAN_TIER_NOT_PRICED, refused.getErrorCode());
    }

    // ---- a change to a plan on sale --------------------------------------------

    @Test
    void aDiscountThatLeavesNothingToChargeIsRefusedOnAPlanOnSale() {
        PlanTier plan = alreadyOnSale(completePlan());

        PlanNotSellableException refused = assertThrows(PlanNotSellableException.class,
                () -> planTierService.patch(plan.getId(), discount("100")));

        assertEquals(problems(tooLow(12, 50L, "EUR")), refused.getDetails());
    }

    /** 2.00 can be charged in euros, not in Czech crowns. */
    @Test
    void aCurrencyWithAHigherMinimumIsRefusedOnAPlanOnSale() {
        PlanTier plan = hiddenPlan("EUR");
        fixtures.addInitialOption(plan, 12, 200L);
        alreadyOnSale(plan);

        PlanNotSellableException refused = assertThrows(PlanNotSellableException.class,
                () -> planTierService.patch(plan.getId(), currency("CZK")));

        assertEquals(problems(tooLow(12, 1500L, "CZK")), refused.getDetails());
    }

    @Test
    void anOlderPlanWithAProblemCanStillBeEditedAndTakenOffSale() {
        PlanTier plan = hiddenPlan("EUR");
        fixtures.addInitialOption(plan, 12, 10L);
        alreadyOnSale(plan);
        PlanTierPatchDto rename = new PlanTierPatchDto();
        rename.setName("Renamed");
        PlanTierPatchDto hide = new PlanTierPatchDto();
        hide.setIsPublic(false);

        assertEquals("Renamed", planTierService.patch(plan.getId(), rename).getName());
        assertFalse(planTierService.patch(plan.getId(), hide).getIsPublic());
    }

    @Test
    void aHiddenPlanIsSavedHalfFinished() {
        PlanTier plan = completePlan();

        assertThat(planTierService.patch(plan.getId(), discount("100")).getDiscountPercent()).isEqualByComparingTo("100");
    }

    // ---- the currency, on sale or not ------------------------------------------

    @Test
    void aNewPlanInACurrencyWeCannotChargeInIsRefused() {
        PlanTierRequestDto dto = request(false, "JPY");

        PlanCurrencyUnsupportedException refused = assertThrows(PlanCurrencyUnsupportedException.class,
                () -> planTierService.create(dto));

        assertEquals(ErrorCode.PLAN_TIER_CURRENCY_UNSUPPORTED, refused.getErrorCode());
        assertEquals(Map.of("currency", "JPY"), refused.getDetails());
        assertTrue(planTierRepository.findByCodeAndScope(dto.getCode(), PlanScope.EVENT).isEmpty());
    }

    @Test
    void aHiddenPlanCannotMoveToACurrencyWeCannotChargeIn() {
        PlanTier plan = completePlan();

        assertThrows(PlanCurrencyUnsupportedException.class,
                () -> planTierService.patch(plan.getId(), currency("KWD")));

        assertEquals("EUR", plan.getPriceCurrency());
    }

    @Test
    void accountPlansDoNotChange() {
        PlanTier free = fixtures.defaultPlan(PlanScope.ACCOUNT);

        assertEquals("JPY", planTierService.patch(free.getId(), currency("JPY")).getPriceCurrency());
    }
}
```

- [ ] **Step 2: Run it, see it fail**

`./gradlew test --tests "event_social_media.service.platform.PlanTierOnSaleTest"`
Expected: compilation fails, `cannot find symbol: class PlanCurrencyUnsupportedException`.

- [ ] **Step 3: Write the code**

`J/exception/PlanCurrencyUnsupportedException.java`:

```java
package event_social_media.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

import java.util.Map;

/** 409 {@link ErrorCode#PLAN_TIER_CURRENCY_UNSUPPORTED} on saving a plan, naming the currency. */
@Getter
public class PlanCurrencyUnsupportedException extends ApiException implements HasErrorDetails {

    private final Map<String, Object> details;

    public PlanCurrencyUnsupportedException(String currency) {
        super("This platform cannot charge in " + currency + ".",
                HttpStatus.CONFLICT, ErrorCode.PLAN_TIER_CURRENCY_UNSUPPORTED);
        this.details = Map.of("currency", currency);
    }
}
```

`PlanTierService.java`, imports:

```java
import event_social_media.dto.platform.PlanProblemDto;
import event_social_media.exception.PlanCurrencyUnsupportedException;
import event_social_media.service.billing.ChargeableAmounts;
```

The first goes before `...PlanTierDuplicateRequestDto` (line 4), the second after `...ErrorCode` (line 10), the third after
`...AdminAuditService` (line 32).

Field, after `private final CampaignPriceGuard campaignPriceGuard;` (line 92):

```java
    private final PlanProblemFinder planProblemFinder;
```

`create`, old (124):

```java
        requireEventTypeCoherentWithScope(dto.getScope(), dto.getEventTypeKey());

        PlanTier plan = planTierMapper.toEntity(dto);
```

new:

```java
        requireEventTypeCoherentWithScope(dto.getScope(), dto.getEventTypeKey());
        requireChargeableCurrency(dto.getPriceCurrency());

        PlanTier plan = planTierMapper.toEntity(dto);
```

`create`, old (148-150):

```java
        PlanTier saved = planTierRepository.save(plan);
        planTierModuleConfigService.ensureRowsForPlan(saved);
        eventPublisher.publishEvent(new PlatformConfigChangedEvent());
```

new:

```java
        PlanTier saved = planTierRepository.save(plan);
        planTierModuleConfigService.ensureRowsForPlan(saved);
        // Always refused: a new plan has no duration yet. The admin app puts it on sale last.
        if (PlanProblemFinder.onSale(saved)) {
            requireReadyForSale(saved);
        }
        eventPublisher.publishEvent(new PlatformConfigChangedEvent());
```

After `create` (before the javadoc `/** EVENT-scope plans must name a real, registered event type;`, line 156):

```java
    /** What an EVENT plan needs to go on sale: a currency we can charge in, and nothing wrong with it. */
    private void requireReadyForSale(PlanTier plan) {
        if (plan.getPriceCurrency() == null) {
            throw new ConflictException(ErrorCode.PLAN_TIER_NOT_PRICED, "Plan " + plan.getCode() + " has no currency.");
        }
        requireChargeableCurrency(plan.getPriceCurrency());
        planProblemFinder.requireSellable(plan);
    }

    /** Null is fine until the plan goes on sale. */
    private static void requireChargeableCurrency(String currency) {
        if (currency != null && !ChargeableAmounts.supports(currency)) {
            log.warn("Plan change rejected: reason=currency_unsupported currency={}", currency);
            throw new PlanCurrencyUnsupportedException(currency);
        }
    }

```

`patch`, old (183):

```java
        requireValueOrClear(id, "discountEndsAt", dto.getDiscountEndsAt(), dto.getClearDiscountEndsAt());

```

new:

```java
        requireValueOrClear(id, "discountEndsAt", dto.getDiscountEndsAt(), dto.getClearDiscountEndsAt());
        if (plan.getScope() == PlanScope.EVENT) {
            requireChargeableCurrency(dto.getPriceCurrency());
        }
        boolean wasOnSale = PlanProblemFinder.onSale(plan);
        List<PlanProblemDto> problemsBefore = wasOnSale ? planProblemFinder.find(plan) : List.of();

```

`patch`, old (218-223):

```java
        PlanTier saved = planTierRepository.save(plan);
        // Made purchasable again, or moved to another currency: a live or scheduled campaign must still
        // leave every duration chargeable (KAN-130).
        if (dto.getIsAssignable() != null || dto.getPriceCurrency() != null) {
            campaignPriceGuard.requireChargeable(saved, null);
        }
```

new:

```java
        PlanTier saved = planTierRepository.save(plan);
        boolean onSale = PlanProblemFinder.onSale(saved);
        boolean goesOnSale = onSale && !wasOnSale;
        if (goesOnSale) {
            requireReadyForSale(saved);
        } else if (onSale) {
            planProblemFinder.requireNoNewProblem(saved, problemsBefore);
        }
        // Put on sale, made purchasable again, or moved to another currency: a live or scheduled campaign must
        // still leave every duration chargeable (KAN-130).
        if (goesOnSale || dto.getIsAssignable() != null || dto.getPriceCurrency() != null) {
            campaignPriceGuard.requireChargeable(saved, null);
        }
```

`CheckoutService.java`, javadoc of `requireChargeableCurrency`, old (1889-1891):

```java
     * <p>Rejected at checkout rather than at catalog edit time on purpose: the plan or paid service
     * may have been priced by a migration or a seed, and this is the last point before somebody's
     * card is charged.
```

new:

```java
     * <p>Saving a plan in such a currency is refused too. Checked here as well: a plan or paid service
     * may have been priced by a migration or a seed, and this is the last point before somebody's
     * card is charged.
```

- [ ] **Step 4: Run them, see them pass**

`./gradlew test --tests "event_social_media.service.platform.*" --tests "event_social_media.service.campaign.*" --tests "event_social_media.service.event.*" --tests "event_social_media.controller.*"`

`CampaignPriceGuardTest.makingAPlanPurchasableAgainWithACheapDurationIsRefused` must still name the campaign: 1.00 EUR is
above the 0.50 minimum, so the new check passes and the campaign guard refuses.

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/exception/PlanCurrencyUnsupportedException.java src/main/java/event_social_media/service/platform/PlanTierService.java src/main/java/event_social_media/service/billing/CheckoutService.java src/test/java/event_social_media/service/platform/PlanTierOnSaleTest.java src/test/java/event_social_media/service/campaign/CampaignPriceGuardTest.java
git commit -m "Refuse a broken plan on sale

A plan goes on sale only with nothing wrong. One on sale refuses a change that
adds a problem. A currency we can't charge in is refused whatever the visibility.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task B5: Changing a plan's modules

Needs B4 and part 1's `setModules`.

**Files:**
- Create: `J/exception/PlanPostsRequiredException.java`
- Modify: `J/repository/event/EventRepository.java:48`, `J/service/platform/PlanTierService.java:614-618`
- Test: `T/service/platform/PlanTierOnSaleTest.java`

- [ ] **Step 1: Write the failing test**

Add to `PlanTierOnSaleTest` these imports:

```java
import event_social_media.exception.PlanPostsRequiredException;
import event_social_media.model.event.Event;
import event_social_media.repository.event.EventRepository;

import java.time.OffsetDateTime;
```

this field:

```java
    @Autowired
    private EventRepository eventRepository;
```

and, at the end of the class:

```java
    // ---- modules ---------------------------------------------------------------

    @Test
    void aModuleGuestsCannotUseIsRefusedOnAPlanOnSale() {
        PlanTier plan = completePlan();
        planTierService.setModules(plan.getId(), Set.of("gallery"));
        alreadyOnSale(plan);

        PlanNotSellableException refused = assertThrows(PlanNotSellableException.class,
                () -> planTierService.setModules(plan.getId(), Set.of("gallery", "stories")));

        assertEquals(problems(new PlanProblemDto(PlanProblemCode.NEEDS_POSTS, List.of("stories"), null, null, null, null)),
                refused.getDetails());
    }

    @Test
    void anOlderPlanIsRepairedOneModuleAtATime() {
        PlanTier plan = completePlan();
        planTierService.setModules(plan.getId(), Set.of("gallery", "stories", "quiz_polls"));
        alreadyOnSale(plan);

        assertEquals(Set.of("gallery", "stories"),
                planTierService.setModules(plan.getId(), Set.of("gallery", "stories")).getModuleKeys());
        assertEquals(Set.of("gallery"), planTierService.setModules(plan.getId(), Set.of("gallery")).getModuleKeys());
    }

    @Test
    void aPlanOnSaleCannotLoseEverythingGuestsOpen() {
        PlanTier plan = completePlan();
        planTierService.setModules(plan.getId(), Set.of("gallery"));
        alreadyOnSale(plan);

        PlanNotSellableException refused = assertThrows(PlanNotSellableException.class,
                () -> planTierService.setModules(plan.getId(), Set.of()));

        assertEquals(problems(new PlanProblemDto(PlanProblemCode.NOTHING_TO_OPEN, List.of(), null, null, null, null)),
                refused.getDetails());
    }

    private Event unpaidEventOn(PlanTier plan) {
        Event event = fixtures.newDraftEventHostedBy(fixtures.newUser());
        event.setPlanTier(plan);
        event.setCoverageOption(fixtures.initialOption(plan));
        return eventRepository.saveAndFlush(event);
    }

    /** Even unpaid, and even on a hidden plan: its host chose a plan with the feed. */
    @Test
    void postsCannotLeaveAPlanThatHasAnEvent() {
        PlanTier plan = completePlan();
        unpaidEventOn(plan);

        PlanPostsRequiredException refused = assertThrows(PlanPostsRequiredException.class,
                () -> planTierService.setModules(plan.getId(), Set.of("gallery")));

        assertEquals(ErrorCode.PLAN_TIER_POSTS_REQUIRED, refused.getErrorCode());
        assertEquals(Map.of("eventCount", 1L), refused.getDetails());
        assertTrue(plan.getModuleKeys().contains("posts"));
    }

    @Test
    void postsCanLeaveAPlanWithOnlyDeletedEvents() {
        PlanTier plan = completePlan();
        Event event = unpaidEventOn(plan);
        event.setDeletedAt(OffsetDateTime.now());
        eventRepository.saveAndFlush(event);

        assertEquals(Set.of("gallery"), planTierService.setModules(plan.getId(), Set.of("gallery")).getModuleKeys());
    }

    @Test
    void otherModulesCanLeaveAPlanThatHasAnEvent() {
        PlanTier plan = completePlan();
        unpaidEventOn(plan);

        assertFalse(planTierService.setModules(plan.getId(), Set.of("posts")).getModuleKeys().contains("stories"));
    }
```

- [ ] **Step 2: Run it, see it fail**

`./gradlew test --tests "event_social_media.service.platform.PlanTierOnSaleTest"`
Expected: compilation fails, `cannot find symbol: class PlanPostsRequiredException`.

- [ ] **Step 3: Write the code**

`J/exception/PlanPostsRequiredException.java`:

```java
package event_social_media.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

import java.util.Map;

/** 409 {@link ErrorCode#PLAN_TIER_POSTS_REQUIRED}, with how many events the plan has. */
@Getter
public class PlanPostsRequiredException extends ApiException implements HasErrorDetails {

    private final Map<String, Object> details;

    public PlanPostsRequiredException(String planCode, long eventCount) {
        super("Posts can't be removed from plan " + planCode + ": it has " + eventCount + " event(s).",
                HttpStatus.CONFLICT, ErrorCode.PLAN_TIER_POSTS_REQUIRED);
        this.details = Map.of("eventCount", eventCount);
    }
}
```

`EventRepository.java`, after `long countByPlanTier_Id(UUID planTierId);` (line 48):

```java

    /** Paid and unpaid events on a plan, without the deleted ones. */
    long countByPlanTier_IdAndDeletedAtIsNull(UUID planTierId);
```

`PlanTierService.java`, import after `...PlanCurrencyUnsupportedException`:

```java
import event_social_media.exception.PlanPostsRequiredException;
```

Inner `setModules`. The lines that build `added` and `removed`, and the argument of `plan.setModuleKeys(...)`, are part
1's: leave them. After the line `removed.removeAll(...);` (615) and before `plan.setModuleKeys(...);` (617) insert:

```java

        if (removed.contains(ModuleKey.POSTS.getKey())) {
            long eventCount = eventRepository.countByPlanTier_IdAndDeletedAtIsNull(planTierId);
            if (eventCount > 0) {
                log.warn("Plan change rejected: reason=posts_required plan={} events={}", plan.getCode(), eventCount);
                throw new PlanPostsRequiredException(plan.getCode(), eventCount);
            }
        }
        boolean onSale = PlanProblemFinder.onSale(plan);
        List<PlanProblemDto> problemsBefore = onSale ? planProblemFinder.find(plan) : List.of();
```

Old (618-619):

```java
        PlanTier saved = planTierRepository.save(plan);
        eventModuleSyncService.syncPlanModules(saved, added, removed);
```

new:

```java
        PlanTier saved = planTierRepository.save(plan);
        if (onSale) {
            planProblemFinder.requireNoNewProblem(saved, problemsBefore);
        }
        eventModuleSyncService.syncPlanModules(saved, added, removed);
```

The audited `setModules` (565) calls this one before it records anything, so a refusal leaves no audit row.

- [ ] **Step 4: Run it, see it pass**

`./gradlew test --tests "event_social_media.service.platform.*" --tests "event_social_media.service.event.*" --tests "event_social_media.service.billing.*" --tests "event_social_media.controller.*"`

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/exception/PlanPostsRequiredException.java src/main/java/event_social_media/repository/event/EventRepository.java src/main/java/event_social_media/service/platform/PlanTierService.java src/test/java/event_social_media/service/platform/PlanTierOnSaleTest.java
git commit -m "Refuse module changes that break a plan

On sale, a change can't add a module guests can't use. Posts can't leave any
plan that has events.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task B6: Changing a plan's lengths and prices

Needs B2.

Retiring the last length of a plan on sale stays refused with 5079, as today: `requireNotLastInitialOnSale`. Don't
change it.

**Files:**
- Modify: `J/service/platform/PlanCoverageOptionService.java:5, 55, 70, 80, 114, 122, 359`
- Test: `T/service/platform/PlanCoverageOptionServiceTest.java`,
  `T/controller/platform/PlanCoverageOptionAdminControllerTest.java`

- [ ] **Step 1: Write the failing tests**

`PlanCoverageOptionServiceTest`, new imports:

```java
import event_social_media.dto.platform.PlanProblemCode;
import event_social_media.dto.platform.PlanProblemDto;
import event_social_media.exception.PlanNotSellableException;
import event_social_media.model.platform.PlanCoverageOption;
import event_social_media.repository.platform.PlanCoverageOptionRepository;
import event_social_media.support.TestFixtures;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
```

new fields:

```java
    @Autowired
    private PlanCoverageOptionRepository planCoverageOptionRepository;
    @Autowired
    private TestFixtures fixtures;
```

and, at the end of the class:

```java
    // ---- prices too low to charge (BASIC is on sale) ---------------------------

    private static Map<String, Object> tooLow(CoverageOptionKind kind, int months) {
        return Map.of("problems",
                List.of(new PlanProblemDto(PlanProblemCode.PRICE_TOO_LOW, List.of(), kind, months, 50L, "EUR")));
    }

    @Test
    void aLengthTooCheapToChargeIsRefusedOnAPlanOnSale() {
        PlanTier basic = plan("BASIC", PlanScope.EVENT);

        PlanNotSellableException refused = assertThrows(PlanNotSellableException.class,
                () -> service.create(basic.getId(), initial(6, 49L), ADMIN));

        assertEquals(tooLow(CoverageOptionKind.INITIAL, 6), refused.getDetails());
    }

    @Test
    void anExtensionTooCheapToChargeIsRefusedOnAPlanOnSale() {
        PlanTier basic = plan("BASIC", PlanScope.EVENT);

        PlanNotSellableException refused = assertThrows(PlanNotSellableException.class, () -> service.create(
                basic.getId(), new CoverageOptionRequestDto(CoverageOptionKind.EXTENSION, 6, 0L, null, null), ADMIN));

        assertEquals(tooLow(CoverageOptionKind.EXTENSION, 6), refused.getDetails());
    }

    @Test
    void aPromoPriceTooLowToChargeIsRefusedOnAPlanOnSale() {
        PlanTier basic = plan("BASIC", PlanScope.EVENT);
        UUID seeded = service.list(basic.getId()).get(0).id();

        PlanNotSellableException refused = assertThrows(PlanNotSellableException.class, () -> service.patch(
                basic.getId(), seeded, new CoverageOptionPatchDto(null, 49L, null, null, null), ADMIN));

        assertEquals(tooLow(CoverageOptionKind.INITIAL, 12), refused.getDetails());
    }

    @Test
    void aPromoPriceOfAPromotionThatEndedIsNotJudged() {
        PlanTier basic = plan("BASIC", PlanScope.EVENT);
        basic.setDiscountEndsAt(OffsetDateTime.now().minusDays(1));
        planTierRepository.saveAndFlush(basic);
        UUID seeded = service.list(basic.getId()).get(0).id();

        assertEquals(49L, service.patch(basic.getId(), seeded,
                new CoverageOptionPatchDto(null, 49L, null, null, null), ADMIN).promoPriceAmountMinor());
    }

    @Test
    void aRetiredLengthTooCheapToChargeCannotComeBackOnAPlanOnSale() {
        PlanTier basic = plan("BASIC", PlanScope.EVENT);
        PlanCoverageOption cheap = fixtures.addInitialOption(basic, 6, 10L);
        cheap.setActive(false);
        planCoverageOptionRepository.saveAndFlush(cheap);

        PlanNotSellableException refused = assertThrows(PlanNotSellableException.class, () -> service.patch(
                basic.getId(), cheap.getId(), new CoverageOptionPatchDto(null, null, null, null, true), ADMIN));

        assertEquals(tooLow(CoverageOptionKind.INITIAL, 6), refused.getDetails());
    }

    /** An older plan is repaired step by step. */
    @Test
    void aLengthAlreadyTooCheapDoesNotBlockOtherChanges() {
        PlanTier basic = plan("BASIC", PlanScope.EVENT);
        PlanCoverageOption cheap = fixtures.addInitialOption(basic, 3, 10L);

        assertEquals(5900L, service.create(basic.getId(), initial(6, 5900L), ADMIN).priceAmountMinor());
        assertFalse(service.patch(basic.getId(), cheap.getId(), retire(), ADMIN).active());
    }

    @Test
    void aHiddenPlanTakesAnyPrice() {
        assertEquals(10L, service.create(offMenuPlan(), initial(6, 10L), ADMIN).priceAmountMinor());
    }
```

`PlanCoverageOptionAdminControllerTest`, at the end of the class. It covers the answer's JSON:

```java
    @Test
    void aPriceTooLowToChargeIsAnsweredWithTheProblem() throws Exception {
        mockMvc.perform(post(basicOptions()).with(admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"kind\":\"INITIAL\",\"months\":6,\"priceAmountMinor\":10}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorKey").value("PLAN_TIER_NOT_SELLABLE"))
                .andExpect(jsonPath("$.details.problems.length()").value(1))
                .andExpect(jsonPath("$.details.problems[0].code").value("PRICE_TOO_LOW"))
                .andExpect(jsonPath("$.details.problems[0].moduleKeys").isEmpty())
                .andExpect(jsonPath("$.details.problems[0].kind").value("INITIAL"))
                .andExpect(jsonPath("$.details.problems[0].months").value(6))
                .andExpect(jsonPath("$.details.problems[0].minimumAmountMinor").value(50))
                .andExpect(jsonPath("$.details.problems[0].currency").value("EUR"));
    }
```

- [ ] **Step 2: Run them, see them fail**

`./gradlew test --tests "event_social_media.service.platform.PlanCoverageOptionServiceTest" --tests "event_social_media.controller.platform.PlanCoverageOptionAdminControllerTest"`
Expected: the four `...IsRefusedOnAPlanOnSale` / `...CannotComeBack...` tests fail with
`Expected PlanNotSellableException to be thrown, but nothing was thrown`; the controller test fails with
`Status expected:<409> but was:<200>`.

- [ ] **Step 3: Write the code**

`PlanCoverageOptionService.java`, import after `...CoverageOptionResponseDto;` (line 5):

```java
import event_social_media.dto.platform.PlanProblemDto;
```

Field, after `private final CampaignPriceGuard campaignPriceGuard;` (line 55):

```java
    private final PlanProblemFinder planProblemFinder;
```

`create`, old (70):

```java
        requireNoLiveTwin(plan, dto.kind(), dto.months(), null);

```

new:

```java
        requireNoLiveTwin(plan, dto.kind(), dto.months(), null);
        boolean onSale = PlanProblemFinder.onSale(plan);
        List<PlanProblemDto> problemsBefore = onSale ? planProblemFinder.find(plan) : List.of();

```

`create`, old (80-81):

```java
        PlanCoverageOption saved = planCoverageOptionRepository.save(option);
        campaignPriceGuard.requireChargeable(plan, adminId);

        eventPublisher.publishEvent(new PlatformConfigChangedEvent());
        log.info("Plan catalog: admin {} added {} option {} to plan {}: {} months at {} {} (promo price {})",
```

new:

```java
        PlanCoverageOption saved = planCoverageOptionRepository.save(option);
        if (onSale) {
            planProblemFinder.requireNoNewProblem(plan, problemsBefore);
        }
        campaignPriceGuard.requireChargeable(plan, adminId);

        eventPublisher.publishEvent(new PlatformConfigChangedEvent());
        log.info("Plan catalog: admin {} added {} option {} to plan {}: {} months at {} {} (promo price {})",
```

`patch`, old (113-115):

```java
        }

        if (dto.priceAmountMinor() != null)      option.setPriceAmountMinor(dto.priceAmountMinor());
```

new:

```java
        }
        boolean onSale = PlanProblemFinder.onSale(plan);
        List<PlanProblemDto> problemsBefore = onSale ? planProblemFinder.find(plan) : List.of();

        if (dto.priceAmountMinor() != null)      option.setPriceAmountMinor(dto.priceAmountMinor());
```

`patch`, old (120-123):

```java
        // After the edit, so a price cut below an existing promo price is caught too.
        requireValidPromoPrice(plan, option);
        PlanCoverageOption saved = planCoverageOptionRepository.save(option);
        campaignPriceGuard.requireChargeable(plan, adminId);
```

new:

```java
        // After the edit, so a price cut below an existing promo price is caught too.
        requireValidPromoPrice(plan, option);
        PlanCoverageOption saved = planCoverageOptionRepository.save(option);
        if (onSale) {
            planProblemFinder.requireNoNewProblem(plan, problemsBefore);
        }
        campaignPriceGuard.requireChargeable(plan, adminId);
```

`requireNotLastInitialOnSale`, old (359):

```java
        boolean onSale = Boolean.TRUE.equals(plan.getIsPublic()) && Boolean.TRUE.equals(plan.getIsAssignable());
```

new:

```java
        boolean onSale = PlanProblemFinder.onSale(plan);
```

- [ ] **Step 4: Run them, see them pass**

`./gradlew test --tests "event_social_media.service.platform.*" --tests "event_social_media.controller.platform.*" --tests "event_social_media.service.campaign.*"`

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/service/platform/PlanCoverageOptionService.java src/test/java/event_social_media/service/platform/PlanCoverageOptionServiceTest.java src/test/java/event_social_media/controller/platform/PlanCoverageOptionAdminControllerTest.java
git commit -m "Refuse a price too low to charge on a plan on sale

For lengths, extensions, promo prices and a retired length coming back.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task B7: Problems and paid events in the admin's answers

Needs B2. The test uses `PlanTierOnSaleTest` from B4 and B5.

"Paid" is `EventStatus.ACTIVE` and not deleted: the enum says "Paid for and live", and `findActiveIdsByPlanTierId` counts
the same way. It includes events an admin gave for free and the demo, which a change to the plan reaches too.

**Files:**
- Modify: `J/dto/platform/PlanTierResponseDto.java:104`, `J/mapper/platform/PlanTierMapper.java:18-29`,
  `J/repository/event/EventRepository.java:56`, `J/service/platform/PlanTierService.java:745-749`
- Test: `T/service/platform/PlanTierOnSaleTest.java`

- [ ] **Step 1: Write the failing test**

Add to `PlanTierOnSaleTest` the imports

```java
import event_social_media.dto.platform.PlanTierResponseDto;
import event_social_media.model.event.EventStatus;
```

and, at the end of the class:

```java
    // ---- what the admin's answers add ------------------------------------------

    private Event paidEventOn(PlanTier plan) {
        Event event = unpaidEventOn(plan);
        event.setStatus(EventStatus.ACTIVE);
        return eventRepository.saveAndFlush(event);
    }

    private PlanTierResponseDto listed(PlanTier plan) {
        return planTierService.findAll(null, true).stream()
                .filter(dto -> dto.getId().equals(plan.getId())).findFirst().orElseThrow();
    }

    @Test
    void theAdminSeesTheProblemsOfPlansOnSaleOnly() {
        PlanTier broken = hiddenPlan("EUR");
        fixtures.addInitialOption(broken, 12, 10L);
        assertThat(listed(broken).getProblems()).as("hidden").isNull();

        alreadyOnSale(broken);
        PlanTier fine = alreadyOnSale(completePlan());

        assertThat(listed(broken).getProblems()).containsExactly(tooLow(12, 50L, "EUR"));
        assertThat(planTierService.findById(broken.getId()).getProblems()).containsExactly(tooLow(12, 50L, "EUR"));
        assertThat(listed(fine).getProblems()).isEmpty();
        assertThat(listed(fixtures.defaultPlan(PlanScope.ACCOUNT)).getProblems()).isNull();
    }

    @Test
    void theAdminSeesHowManyPaidEventsAPlanHas() {
        PlanTier plan = completePlan();
        PlanTier unused = completePlan();
        paidEventOn(plan);
        paidEventOn(plan);
        unpaidEventOn(plan);
        Event deleted = paidEventOn(plan);
        deleted.setDeletedAt(OffsetDateTime.now());
        eventRepository.saveAndFlush(deleted);

        assertEquals(2L, listed(plan).getPaidEventCount());
        assertEquals(2L, planTierService.findById(plan.getId()).getPaidEventCount());
        assertEquals(0L, listed(unused).getPaidEventCount());
        assertThat(listed(fixtures.defaultPlan(PlanScope.ACCOUNT)).getPaidEventCount()).isNull();
    }

    @Test
    void publicAnswersCarryNeither() {
        PlanTier plan = alreadyOnSale(completePlan());
        paidEventOn(plan);

        assertThat(planTierService.findPublicCatalog())
                .extracting(PlanTierResponseDto::getId).contains(plan.getId());
        assertThat(planTierService.findPublicCatalog()).allSatisfy(dto -> {
            assertThat(dto.getProblems()).isNull();
            assertThat(dto.getPaidEventCount()).isNull();
        });
        assertThat(planTierService.findPurchasableForEventType("WEDDING")).isNotEmpty().allSatisfy(dto -> {
            assertThat(dto.getProblems()).isNull();
            assertThat(dto.getPaidEventCount()).isNull();
        });
    }
```

- [ ] **Step 2: Run it, see it fail**

`./gradlew test --tests "event_social_media.service.platform.PlanTierOnSaleTest"`
Expected: compilation fails, `cannot find symbol: method getProblems()`.

- [ ] **Step 3: Write the code**

`PlanTierResponseDto.java`, after `private List<CoverageOptionResponseDto> extensionOptions;` (line 104):

```java

    /** What is wrong with a plan on sale, empty when nothing is. Admin answers only; null for a plan not on sale. */
    private List<PlanProblemDto> problems;

    /** Paid events on this EVENT plan, without the deleted ones. Admin answers only. */
    private Long paidEventCount;
```

`PlanTierMapper.java`, old (20-22):

```java
    // query per response by PlanCoverageOptionService#fillOptions; moduleConfigs likewise, by
    // PlanTierService#toPublicDtos. The campaign fields likewise.
    @Mapping(target = "paidModules", ignore = true)
```

new:

```java
    // query per response by PlanCoverageOptionService#fillOptions; moduleConfigs likewise, by
    // PlanTierService#toPublicDtos. The campaign fields likewise. problems and paidEventCount are for
    // admins only, by PlanTierService#toAdminDtos.
    @Mapping(target = "problems", ignore = true)
    @Mapping(target = "paidEventCount", ignore = true)
    @Mapping(target = "paidModules", ignore = true)
```

`EventRepository.java`, after `List<UUID> findActiveIdsByPlanTierId(@Param("planTierId") UUID planTierId);` (line 56):

```java

    /** How many paid events each of these plans has, by the same rule. A plan with none has no row. */
    @Query("select e.planTier.id as planTierId, count(e) as total from Event e "
            + "where e.planTier.id in :planTierIds and e.deletedAt is null "
            + "and e.status = event_social_media.model.event.EventStatus.ACTIVE "
            + "group by e.planTier.id")
    List<PlanEventCountRow> countActiveByPlanTierIds(@Param("planTierIds") Collection<UUID> planTierIds);

    /** Projection for {@link #countActiveByPlanTierIds}. */
    interface PlanEventCountRow {
        UUID getPlanTierId();

        long getTotal();
    }
```

`PlanTierService.java`, old (745-749):

```java
    private List<PlanTierResponseDto> toAdminDtos(List<PlanTier> plans) {
        List<PlanTierResponseDto> dtos = plans.stream().map(planTierMapper::toResponseDto).toList();
        planCoverageOptionService.fillOptions(dtos, true);
        return dtos;
    }
```

new:

```java
    private List<PlanTierResponseDto> toAdminDtos(List<PlanTier> plans) {
        List<PlanTierResponseDto> dtos = plans.stream().map(planTierMapper::toResponseDto).toList();
        planCoverageOptionService.fillOptions(dtos, true);
        Map<UUID, List<PlanProblemDto>> problems = planProblemFinder.findAll(
                plans.stream().filter(PlanProblemFinder::onSale).toList());
        dtos.forEach(dto -> dto.setProblems(problems.get(dto.getId())));
        fillPaidEventCounts(dtos);
        return dtos;
    }

    /** One query for every plan in the response. ACCOUNT plans have no events, so theirs stays null. */
    private void fillPaidEventCounts(List<PlanTierResponseDto> dtos) {
        List<PlanTierResponseDto> eventPlans = dtos.stream().filter(dto -> dto.getScope() == PlanScope.EVENT).toList();
        if (eventPlans.isEmpty()) {
            return;
        }
        Map<UUID, Long> counts = eventRepository
                .countActiveByPlanTierIds(eventPlans.stream().map(PlanTierResponseDto::getId).toList()).stream()
                .collect(Collectors.toMap(EventRepository.PlanEventCountRow::getPlanTierId,
                        EventRepository.PlanEventCountRow::getTotal));
        eventPlans.forEach(dto -> dto.setPaidEventCount(counts.getOrDefault(dto.getId(), 0L)));
    }
```

`toPublicDtos` stays as it is. Whoever builds the billing answer's own plan in part 2 must go through `toPublicDtos`, not
`toAdminDtos`, so hosts never get these two fields.

- [ ] **Step 4: Run it, see it pass**

`./gradlew test --tests "event_social_media.service.platform.*" --tests "event_social_media.controller.platform.*" --tests "event_social_media.service.discount.*"`

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/dto/platform/PlanTierResponseDto.java src/main/java/event_social_media/mapper/platform/PlanTierMapper.java src/main/java/event_social_media/repository/event/EventRepository.java src/main/java/event_social_media/service/platform/PlanTierService.java src/test/java/event_social_media/service/platform/PlanTierOnSaleTest.java
git commit -m "Show admins a plan's problems and its paid events

Two queries for the whole list. Public answers don't carry them.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task B8: A copy is hidden and has no promo prices

Needs B4 (`requireChargeableCurrency`).

A plan in a currency we can't charge in can't be copied: the copy would be a new plan in that currency. A plan with no
currency can, because the copy is hidden. A copy of an archived plan is hidden too, not archived, so it can be given to an
event; every check comes when it goes on sale (B4).

**Files:**
- Modify: `J/service/platform/PlanTierService.java:630-642, 664-666`,
  `J/service/platform/PlanCoverageOptionService.java:289, 299`
- Test: `T/service/platform/PlanTierDuplicateTest.java`

- [ ] **Step 1: Write the failing test**

Add to `PlanTierDuplicateTest` the import

```java
import event_social_media.exception.PlanCurrencyUnsupportedException;
```

and, at the end of the class:

```java
    @Test
    void duplicating_hidesTheCopyWhateverTheSourceIs() {
        PlanTier source = weddingBasic();
        assertTrue(source.getIsPublic());
        PlanTierResponseDto ofLive = planTierService.duplicate(source.getId(), oneCloneTo("BAPTISM")).get(0);
        assertFalse(ofLive.getIsPublic());
        assertTrue(ofLive.getIsAssignable());

        source.setIsAssignable(false);
        planTierRepository.saveAndFlush(source);
        PlanTierResponseDto ofArchived = planTierService.duplicate(source.getId(), oneCloneTo("BIRTHDAY")).get(0);
        assertFalse(ofArchived.getIsPublic());
        assertTrue(ofArchived.getIsAssignable(), "hidden, not archived");
    }

    /** The copy gets no promotion dates, so a promo price on it would never end. */
    @Test
    void duplicating_leavesPromoPricesOut() {
        PlanTier source = weddingBasic();
        UUID seeded = planCoverageOptionService.list(source.getId()).get(0).id();
        planCoverageOptionService.patch(source.getId(), seeded,
                new CoverageOptionPatchDto(null, 3900L, null, null, null), UUID.randomUUID());

        PlanTierResponseDto clone = planTierService.duplicate(source.getId(), oneCloneTo("BAPTISM")).get(0);

        assertThat(clone.getInitialOptions())
                .extracting(CoverageOptionResponseDto::months, CoverageOptionResponseDto::priceAmountMinor,
                        CoverageOptionResponseDto::promoPriceAmountMinor)
                .containsExactly(tuple(12, 4900L, null));
        assertEquals(3900L, planCoverageOptionService.list(source.getId()).get(0).promoPriceAmountMinor(),
                "the source keeps its own");
    }

    @Test
    void duplicatingAPlanInACurrencyWeCannotChargeIn_isRefused() {
        PlanTier source = weddingBasic();
        source.setPriceCurrency("JPY");
        planTierRepository.saveAndFlush(source);
        long plans = planTierRepository.count();

        assertThrows(PlanCurrencyUnsupportedException.class,
                () -> planTierService.duplicate(source.getId(), oneCloneTo("BAPTISM")));

        assertEquals(plans, planTierRepository.count());
        assertNull(source.getSharedGroupKey());
    }
```

- [ ] **Step 2: Run it, see it fail**

`./gradlew test --tests "event_social_media.service.platform.PlanTierDuplicateTest"`
Expected: the three new tests fail: `expected: <false> but was: <true>` for the visibility, `3900L` where `null` is
expected, and `Expected PlanCurrencyUnsupportedException to be thrown, but nothing was thrown`.

- [ ] **Step 3: Write the code**

`PlanTierService.java`, javadoc of `duplicate`, old (633-635):

```java
     * source, if it had no group yet) is stamped with the same {@code sharedGroupKey} -- see
     * {@link PlanTier#getSharedGroupKey()}.
     */
```

new:

```java
     * source, if it had no group yet) is stamped with the same {@code sharedGroupKey} -- see
     * {@link PlanTier#getSharedGroupKey()}. Every clone starts hidden, whatever the source is, and without
     * its promotion.
     */
```

`duplicate`, old (640-642):

```java
            throw new BadRequestException(ErrorCode.INVALID_PLAN_TIER_SCOPE,
                    "Only EVENT-scope plans can be duplicated across event types");
        }
```

new:

```java
            throw new BadRequestException(ErrorCode.INVALID_PLAN_TIER_SCOPE,
                    "Only EVENT-scope plans can be duplicated across event types");
        }
        requireChargeableCurrency(source.getPriceCurrency());
```

old (664-666):

```java
            clone.setIsAssignable(source.getIsAssignable());
            clone.setIsGiftable(source.getIsGiftable());
            clone.setIsPublic(source.getIsPublic());
```

new:

```java
            clone.setIsAssignable(true);
            clone.setIsGiftable(source.getIsGiftable());
            clone.setIsPublic(false);
```

`PlanCoverageOptionService.java`, old (289):

```java
    /** Copies every option of {@code source} onto {@code clone}, retired ones included. */
```

new:

```java
    /**
     * Copies every option of {@code source} onto {@code clone}, retired ones included. Promo prices stay
     * behind: the clone doesn't get the promotion's dates, so they would never end.
     */
```

and delete line 299:

```java
            copy.setPromoPriceAmountMinor(original.getPromoPriceAmountMinor());
```

- [ ] **Step 4: Run it, see it pass**

`./gradlew test --tests "event_social_media.service.platform.*"`

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/service/platform/PlanTierService.java src/main/java/event_social_media/service/platform/PlanCoverageOptionService.java src/test/java/event_social_media/service/platform/PlanTierDuplicateTest.java
git commit -m "Create copies of a plan hidden and without promo prices

A copy lost the promotion's dates and kept its prices, so they never ended.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task B9: requirePriced

Needs no other task. No behaviour changes here; the checkout section of part 2 calls it for an event's
own plan (`CheckoutService.java:268` and `:313`).

**Files:**
- Modify: `J/service/platform/PlanTierService.java:311-336`
- Test: `T/service/platform/PlanTierServiceTest.java`

- [ ] **Step 1: Write the failing test**

`PlanTierServiceTest`, new import:

```java
import event_social_media.model.platform.PlanCoverageOption;
```

after `requireAssignableForEventType_rejectsAnArchivedPlan` (line 343):

```java

    /** On the menu or not: what an unpaid event needs of its own plan to be paid for. */
    @Test
    void requirePriced_asksOnlyForACurrencyAndALiveDuration() {
        PlanTier plan = newNonPublicEventPlan("PRICEDONLY", "WEDDING");
        PlanCoverageOption only = fixtures.addInitialOption(plan, 12, 4900L);
        assertEquals(ErrorCode.PLAN_TIER_NOT_PRICED,
                assertThrows(ConflictException.class, () -> planTierService.requirePriced(plan)).getErrorCode(),
                "no currency");

        plan.setPriceCurrency("EUR");
        planTierService.requirePriced(plan);
        plan.setIsAssignable(false);
        planTierService.requirePriced(plan);
        assertEquals(ErrorCode.PLAN_TIER_NOT_PURCHASABLE,
                assertThrows(ConflictException.class, () -> planTierService.requirePurchasable("PRICEDONLY")).getErrorCode());

        only.setActive(false);
        assertEquals(ErrorCode.PLAN_TIER_NOT_PRICED,
                assertThrows(ConflictException.class, () -> planTierService.requirePriced(plan)).getErrorCode(),
                "its only duration is retired");
    }
```

- [ ] **Step 2: Run it, see it fail**

`./gradlew test --tests "event_social_media.service.platform.PlanTierServiceTest"`
Expected: compilation fails, `cannot find symbol: method requirePriced(PlanTier)`.

- [ ] **Step 3: Write the code**

Old javadoc paragraph of `requirePurchasable` (311-313):

```java
     * <p>A plan on the menu must also sell something: a currency to charge in and at least one live
     * INITIAL coverage option. Without either it is refused as {@code PLAN_TIER_NOT_PRICED}. There is
     * no free plan, and a catalog gap must block a sale rather than give one away.
```

new:

```java
     * <p>A plan on the menu must also sell something: see {@link #requirePriced}.
```

Old (329-336):

```java
        if (plan.getPriceCurrency() == null || !planCoverageOptionService.hasActiveInitial(plan.getId())) {
            log.error("Purchase blocked: plan {} has no coverage option on sale or no currency (currency={})",
                    code, plan.getPriceCurrency());
            throw new ConflictException(ErrorCode.PLAN_TIER_NOT_PRICED,
                    "Plan " + code + " has no coverage option on sale.");
        }
        return plan;
    }
```

new:

```java
        requirePriced(plan);
        return plan;
    }

    /**
     * Refuses, as {@code PLAN_TIER_NOT_PRICED}, a plan with no currency to charge in or no live INITIAL
     * coverage option. There is no free plan, and a catalog gap must block a sale rather than give one
     * away. Says nothing about the menu: an unpaid event is paid for on its own plan even after that plan
     * is hidden or archived.
     */
    @Transactional(readOnly = true)
    public void requirePriced(PlanTier plan) {
        if (plan.getPriceCurrency() == null || !planCoverageOptionService.hasActiveInitial(plan.getId())) {
            log.error("Purchase blocked: plan {} has no coverage option on sale or no currency (currency={})",
                    plan.getCode(), plan.getPriceCurrency());
            throw new ConflictException(ErrorCode.PLAN_TIER_NOT_PRICED,
                    "Plan " + plan.getCode() + " has no coverage option on sale.");
        }
    }
```

- [ ] **Step 4: Run it, see it pass**

`./gradlew test --tests "event_social_media.service.platform.PlanTierServiceTest" --tests "event_social_media.service.billing.CheckoutServiceTest" --tests "event_social_media.service.billing.UpgradeDifferenceTest"`

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/service/platform/PlanTierService.java src/test/java/event_social_media/service/platform/PlanTierServiceTest.java
git commit -m "Ask whether a plan is priced apart from whether it's on the menu

Paying for an unpaid event needs only the first.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task B10: Docs, changelog and the whole suite

Needs B1 to B9.

The only thing to fill in: `<DATE>` = `<the date of the commit, YYYY-MM-DD>`. Step 3 ends with the command that writes it.

**Files:**
- Modify: `docs/CHANGELOG.md:8`, `docs/frontend-api-types.ts:2436, 2437, 2469, 2515-2516`,
  `docs/fe-guides/billing-fe-guide.md:1652, 1728, 1732-1733`,
  `docs/fe-guides/coverage-options-and-extensions-fe-integration.md:274, 282, 312`,
  `docs/fe-guides/plan-tiers-fe-integration.md:161, 189, 206`,
  `docs/fe-guides/plan-tiers-by-event-type-fe-integration.md:115-116, 122-123`,
  `docs/fe-guides/plan-promo-price-fe-integration.md:97`

- [ ] **Step 1: `docs/CHANGELOG.md`**

After line 8 (the blank line under the first `---`), above the newest entry:

```markdown
## <DATE> — No broken plan goes on sale

- **Going on sale:** a public, assignable EVENT plan needs a currency, a live duration, prices that can be charged and
  modules guests can open. Otherwise `409 PLAN_TIER_NOT_SELLABLE` (5231) with every problem in `details.problems`.
- **A plan on sale** refuses a change that adds a problem. Older problems don't block other edits. Hidden and archived
  plans are saved as they are.
- **`POST /api/admin/plan-tiers`** can't create a plan on sale, because it has no duration yet. Create it hidden, add
  durations and modules, then `PATCH` it public.
- **Whatever the visibility:** a currency we can't charge in is refused (5021, `details.currency`), and so is taking
  `posts` off a plan with events that aren't deleted (5232, `details.eventCount`).
- **Copies** are hidden whatever the source is, and have no promo prices. They kept the prices and lost the dates, so the
  promotion never ended.
- **Admin answers** gain `problems` (plans on sale) and `paidEventCount`. Both are null on public answers.
- **Where:** `PlanProblemFinder` decides; `ChargeableAmounts` holds the currencies and minimums checkout uses.
- **Frontend:** deploy it first: the old new-plan form sends the visibility before the durations. See
  [`plan-tiers-fe-integration.md`](fe-guides/plan-tiers-fe-integration.md). No migration.

```

- [ ] **Step 2: `docs/frontend-api-types.ts`**

After `extensionOptions: CoverageOptionResponseDto[];` (2436), inside the interface:

```ts

  /** Admin endpoints only, null on public ones. What is wrong with a plan on sale: empty = nothing,
   *  null = the plan isn't on sale. */
  problems: PlanProblemDto[] | null;

  /** Admin endpoints only, null on public ones and for ACCOUNT plans. Events that are ACTIVE and not
   *  deleted. */
  paidEventCount: number | null;
```

After that interface's closing `}` (2437 before this edit):

```ts

export type PlanProblemCode =
  | 'NEEDS_POSTS'                  // moduleKeys can't be used without `posts`
  | 'NEEDS_POSTS_OR_INVITATION'    // moduleKeys need `posts` or `save_my_date`
  | 'NOTHING_TO_OPEN'              // none of posts, gallery, wishbook, save_my_date
  | 'PRICE_TOO_LOW'                // kind + months cost less than minimumAmountMinor, promotion included
  | 'NO_DURATION';                 // no live INITIAL option; only when going on sale

/** One problem of a plan: PlanTierResponseDto.problems, and `details.problems` of a 409
 *  PLAN_TIER_NOT_SELLABLE (5231). */
export interface PlanProblemDto {
  code: PlanProblemCode;
  moduleKeys: string[];                    // [] unless a NEEDS_ code
  kind: 'INITIAL' | 'EXTENSION' | null;    // this and the rest: PRICE_TOO_LOW only
  months: number | null;
  minimumAmountMinor: number | null;
  currency: string | null;
}
```

Old (2469):

```ts
  isPublic: boolean;               // required
```

new:

```ts
  isPublic: boolean;               // required. Not true together with isAssignable: a new plan has no
                                   // duration, so 409 PLAN_TIER_NOT_SELLABLE (5231)
```

Old (2515-2516):

```ts
 * "the same offer" across types. Each copy also gets the source plan's coverage options, retired
 * ones included (2026-09-23).
```

new:

```ts
 * "the same offer" across types. Each copy also gets the source plan's coverage options, retired
 * ones included (2026-09-23), without their promo prices. Every copy is hidden: `isAssignable: true`,
 * `isPublic: false`.
```

- [ ] **Step 3: The guides**

`billing-fe-guide.md`, old (1652):

```markdown
| `5021` `PLAN_TIER_CURRENCY_UNSUPPORTED` | 409 | the plan's currency is not supported by the provider | admin-facing; host sees a generic failure |
```

new:

```markdown
| `5021` `PLAN_TIER_CURRENCY_UNSUPPORTED` | 409 | the plan's currency is not supported by the provider; also an admin saving or copying an `EVENT` plan in such a currency, with `details.currency` | admin-facing; host sees a generic failure |
| `5231` `PLAN_TIER_NOT_SELLABLE` | 409 | admin putting a plan on sale with something wrong, or adding a problem to one on sale | admin panel only; list `details.problems` (`PlanProblemDto[]`) |
| `5232` `PLAN_TIER_POSTS_REQUIRED` | 409 | admin taking `posts` off a plan with events that aren't deleted | admin panel only; `details.eventCount` says how many |
```

old (1728):

```markdown
| `POST /api/admin/plan-tiers` | create; validation below |
```

new:

```markdown
| `POST /api/admin/plan-tiers` | create, hidden or archived: a new plan has no duration, so one already on sale is `409 PLAN_TIER_NOT_SELLABLE`; validation below |
```

In line 1732 replace `stamping \`sharedGroupKey\` on source + clones — see` with
`stamping \`sharedGroupKey\` on source + clones; every clone is hidden — see`.
In line 1733 replace `` `duplicate` copies them too. `` with `` `duplicate` copies them too, without their promo prices. ``

`coverage-options-and-extensions-fe-integration.md`, old (274):

```markdown
- Duplicating a plan copies all its options, retired ones included.
```

new:

```markdown
- **409 `PLAN_TIER_NOT_SELLABLE` (5231):** on a plan on sale, the option's price, promo price or price after the plan's
  discount would be 0 or under the smallest amount we can charge. Also when a retired option comes back.
- Duplicating a plan copies all its options, retired ones included, without their promo prices.
```

old (282):

```markdown
- A new EVENT plan starts with no options, so it is not on sale until one is added.
```

new:

```markdown
- A new EVENT plan starts with no options, so it can't be created on sale. Create it with `isPublic: false`, add its
  options, then `PATCH` it public.
```

After the 5019 row (312):

```markdown
| 5231 | `PLAN_TIER_NOT_SELLABLE` | 409 | Admin: a plan with a problem going on sale, or a change that adds one; `details.problems` lists them |
```

`plan-tiers-fe-integration.md`, in the create example (line 161, not the answer example at 43), old:

```json
  "isPublic": true,
```

new:

```json
  "isPublic": false,
```

After line 189 (`` `billingPeriod` is `'MONTHLY' | 'YEARLY' | 'ONE_TIME'` or `null`. ``):

```markdown

A new plan has no duration, so it can't be created on sale: `isPublic` and `isAssignable` both true is
`409 PLAN_TIER_NOT_SELLABLE` (5231). Create it hidden, add its durations and modules, then `PATCH` it public.
```

After line 206 (`controls catalog visibility).`):

```markdown

#### Plans on sale

An `EVENT` plan is on sale when it is public and assignable. These apply to `PATCH`, `PUT .../modules` and
`.../coverage-options`:

- **Going on sale** with anything wrong is `409 PLAN_TIER_NOT_SELLABLE` (5231). `details.problems` lists every problem
  (`PlanProblemDto`). Without a currency it is `409 PLAN_TIER_NOT_PRICED` (5019).
- **A change to a plan on sale** is refused the same way only if it adds a problem. The list then has the older ones too.
- **Hidden and archived plans** can be saved half finished.
- **Always refused:** a currency we can't charge in (`409`, 5021, `details.currency`), and taking `posts` off a plan with
  events that aren't deleted (`409 PLAN_TIER_POSTS_REQUIRED`, 5232, `details.eventCount`).

Admin responses carry `problems` (null unless the plan is on sale) and `paidEventCount`.
```

`plan-tiers-by-event-type-fe-integration.md`, old (115-116):

```markdown
`name`/`description` default to the source plan's own when omitted. `isDefault` is never copied —
a clone is never auto-made the default for its type. Both the source plan and every clone are
```

new:

```markdown
`name`/`description` default to the source plan's own when omitted. `isDefault` is never copied —
a clone is never auto-made the default for its type. Every clone is hidden (`isAssignable: true`,
`isPublic: false`), whatever the source is, and has no promo prices. Both the source plan and every clone are
```

old (122-123):

```markdown
An unknown `eventTypeKey` or a duplicate/invalid `code` returns `400` / `errorCode: 3018
INVALID_EVENT_TYPE` or the usual code-validation error.
```

new:

```markdown
An unknown `eventTypeKey` or a duplicate/invalid `code` returns `400` / `errorCode: 3018
INVALID_EVENT_TYPE` or the usual code-validation error. A source plan in a currency we can't charge in returns
`409` / `errorCode: 5021 PLAN_TIER_CURRENCY_UNSUPPORTED`.
```

`plan-promo-price-fe-integration.md`, old (97):

```markdown
Duplicating a plan copies promo prices with the options.
```

new:

```markdown
Duplicating a plan leaves promo prices out: the copy doesn't get the promotion's dates.
```

Then write the date. The second command must print nothing:

```bash
sed -i "s/<DATE>/$(date +%F)/g" docs/CHANGELOG.md
git grep -n "<DATE>"
```

- [ ] **Step 4: Run the whole suite**

```bash
DOCKER_HOST=npipe:////./pipe/dockerDesktopLinuxEngine ./gradlew test
```

Docker must run, so that the `*PostgresTest` classes don't skip.
Expected: `BUILD SUCCESSFUL`. A failure with 5231 or 5232 in a test not named in B3 is a test that sets up a broken plan on
sale: give it `fixtures.setPlanModules` or a hidden plan as in B3, never a weaker rule.

- [ ] **Step 5: Commit**

```bash
git add docs/CHANGELOG.md docs/frontend-api-types.ts docs/fe-guides/billing-fe-guide.md docs/fe-guides/coverage-options-and-extensions-fe-integration.md docs/fe-guides/plan-tiers-fe-integration.md docs/fe-guides/plan-tiers-by-event-type-fe-integration.md docs/fe-guides/plan-promo-price-fe-integration.md
git commit -m "Document what a plan on sale refuses

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Left as today

- Retiring the last length of a plan on sale is refused (5079): the admin adds another first, or hides the plan.
- A plan already on sale with no currency, or in one we can't charge in, shows no problem in its editor: checkout refuses
  it (5019, 5021). The spec found every plan on sale on production in order.
- `paidEventCount` counts ACTIVE events that aren't deleted, so free ones and the demo are in it: they are events a
  change of the plan reaches.

---

## Part 2, backend: the events on a plan (tasks C1 to C9)

Repo: guestwall-be, worktree `C:/Users/User/IdeaProjects/esm-plan-rules`. Every command runs there.
`J` = `src/main/java/event_social_media`, `T` = `src/test/java/event_social_media`.

- Built after part 1 and after tasks B1 to B9 of the plans half. What is used from them:
  - part 1: `IncludedModules` (`posts` brings `gallery`, `schedule`; `save_my_date` brings `schedule`, `rsvp`), and what A2 adds to
    `PublicFeedControllerTest`: `planTierRepository`, `ownPlanId`, its clean-up and `putOnPlan(planId, coverageOptionId)`
  - B3: `fixtures.setPlanModules(planId, keys)`, for taking Posts off a seeded plan in a test
  - B7: `PlanTierResponseDto.problems` and `.paidEventCount` (C5's test reads them)
  - B9: `PlanTierService.requirePriced(PlanTier)` (C3 calls it; it isn't made here)
- Order: C1, C2, C3, C4, C5, C6, C8, C9, C7. C6 needs the `ownPlan` test helper of C1. C7 needs all of them. The rest stand alone.
- Line numbers are those of `origin/staging` a1d763ac. Earlier tasks move some of them, so match on the quoted lines.
- No migration. Everything is worked out when it's read, so events already sold are right at once.
- guestwall-be#226 and storywall#587 are open and wait for the December release. #226 may add another reader of the guest limit, so
  C7 looks for one with `git grep`.

---

### Task C1: GuestLimits

One answer to "what is this event's guest limit": none on an event without Posts. An event with Posts keeps the plan's
Members number plus the places an admin granted, as today.

**Files:**
- Create: `J/service/platform/GuestLimits.java`
- Modify: `J/service/platform/ModuleAvailabilityService.java:259-266`, `J/service/platform/UsageService.java:43, 116, 160`,
  `J/service/platform/QuotaGuard.java:59, 136-141, 167`, `J/service/platform/EventUsage.java:14`,
  `J/service/event/QrLinkService.java:34, 126, 822-830`,
  `J/service/invitation/InvitationRsvpService.java:25, 60-63, 84, 223, 234`,
  `J/dto/event/admin/AdminEventDetailDto.java:35`
- Test: `T/service/platform/GuestLimitsTest.java` (new), `T/service/platform/QuotaGuardTest.java`,
  `T/service/event/EventHostServiceModuleAndQuotaTest.java`, `T/service/event/OwnInviteLinkGuestLimitTest.java`,
  `T/service/invitation/InvitationRsvpServiceTest.java`, `T/controller/event/PublicFeedControllerTest.java`

Every reader of a guest limit about one event, and what happens to it. The first six are all the direct calls of
`EventUsage.memberLimit`:

| Reader | Change |
|---|---|
| `InvitationRsvpService:223` (reply cap) | calls `GuestLimits` |
| `QuotaGuard.requireMemberHeadroom:141` (joins, co-host invites and promotions: `EventHostService:196, 262`, `EventInvitationService:379`, `EventMemberService:187`) | calls `GuestLimits` |
| `QuotaGuard.freeMemberPlaces:167` (is the event's own invite link full, and its free places: `EventInvitationService:162`, `QrLinkService:852`) | calls `GuestLimits` |
| `QrLinkService.maxGuestsOf:828` (that link's limit, as the host sees it) | calls `GuestLimits` |
| `UsageService.forEvent:116`, `forEvents:160` | call `GuestLimits` |
| `QuotaGuard.clampToMemberHeadroom:234`, the quota sweep's member warning (`MemberThresholdRule:60-68`), `AdminEventService:147` | read `EventUsage.memberLimit()`, so they follow |
| `AdminEventService:144, 147` `plan.getMaxMembers()` | stays: it shows the plan's own number |

The daily quota sweep gets one more query for each event whose plan has a Members number and no Posts.

- [ ] **Step 1: Write the failing tests**

`T/service/platform/GuestLimitsTest.java`:

```java
package event_social_media.service.platform;

import event_social_media.model.event.Event;
import event_social_media.model.platform.PlanTier;
import event_social_media.repository.event.EventModuleRepository;
import event_social_media.repository.platform.PlanTierRepository;
import event_social_media.service.audit.AdminActor;
import event_social_media.service.event.AdminEventService;
import event_social_media.support.TestFixtures;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

/** An event takes guests only with Posts, so only then does its plan's Members number limit anything. */
@SpringBootTest
@Transactional
class GuestLimitsTest {

    @Autowired private GuestLimits guestLimits;
    @Autowired private UsageService usageService;
    @Autowired private AdminEventService adminEventService;
    @Autowired private PlanTierRepository planTierRepository;
    @Autowired private EventModuleRepository eventModuleRepository;
    @Autowired private TestFixtures fixtures;

    private Event eventOn(Integer maxMembers, String... modules) {
        Event event = fixtures.newEventHostedBy(fixtures.newUser());
        fixtures.seedModules(event, eventModuleRepository);
        PlanTier plan = event.getPlanTier();
        plan.setMaxMembers(maxMembers);
        planTierRepository.saveAndFlush(plan);
        fixtures.setPlanModules(plan.getId(), Set.of(modules));
        return event;
    }

    @Test
    void withPosts_itIsThePlansNumberPlusTheAdminsPlaces() {
        Event event = eventOn(50, "posts");
        assertThat(guestLimits.of(event)).isEqualTo(50);

        event.setExtraMemberSlots(10);
        assertThat(guestLimits.of(event)).isEqualTo(60);
    }

    /** Extra places on no limit are still no limit. */
    @Test
    void withPostsAndNoNumber_thereIsNone() {
        Event event = eventOn(null, "posts");
        event.setExtraMemberSlots(10);

        assertThat(guestLimits.of(event)).isNull();
    }

    @Test
    void withoutPosts_thereIsNone_whateverTheNumber() {
        Event event = eventOn(0, "save_my_date", "gallery");
        assertThat(guestLimits.of(event)).isNull();
        assertThat(usageService.forEvent(event.getId()).memberLimit()).isNull();

        event.getPlanTier().setMaxMembers(1);
        event.setExtraMemberSlots(3);
        assertThat(guestLimits.of(event)).isNull();
    }

    @Test
    void postsFromAGrant_bringTheLimitBack() {
        Event event = eventOn(50, "gallery");

        adminEventService.grantModule(event.getId(), "posts", "Testing guest limits",
                new AdminActor(fixtures.newAdmin().getId(), "203.0.113.7"));

        assertThat(guestLimits.of(event)).isEqualTo(50);
        assertThat(usageService.forEvent(event.getId()).memberLimit()).isEqualTo(50);
    }
}
```

`T/service/platform/QuotaGuardTest.java`: new imports

```java
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.Set;
```

(the last one beside `import java.util.UUID;`) and, after `members_clampFloorsAtOneEvenWhenNoHeadroomRemains` (line 143):

```java

    private UUID anEventWithMemberLimit(int limit) {
        PlanTier plan = planTierRepository.findByCodeAndScope("BASIC", PlanScope.EVENT).orElseThrow();
        plan.setMaxMembers(limit);
        planTierRepository.saveAndFlush(plan);
        return anEventOnTheFreePlan();
    }

    /** Without Posts the event takes no guests, so the number says nothing about who else may join: co-hosts do. */
    @ParameterizedTest
    @ValueSource(ints = {0, 1})
    void members_onAPlanWithoutPosts_haveNoLimit(int maxMembers) {
        UUID eventId = anEventWithMemberLimit(maxMembers);
        PlanTier plan = planTierRepository.findByCodeAndScope("BASIC", PlanScope.EVENT).orElseThrow();
        fixtures.setPlanModules(plan.getId(), Set.of("gallery", "co_hosts"));

        assertDoesNotThrow(() -> quotaGuard.requireMemberHeadroom(eventId));
        assertEquals(5, quotaGuard.clampToMemberHeadroom(eventId, 5));
    }

    /** Every join runs this under the event's lock: a plan that lists Posts costs no question about add-ons. */
    @Test
    void memberCheck_onAPlanWithPosts_runsOnlyTheCount() {
        UUID eventId = anEventWithMemberLimit(50);

        assertEquals(1, queriesRunBy(() -> quotaGuard.requireMemberHeadroom(eventId)));
    }
```

`T/service/event/EventHostServiceModuleAndQuotaTest.java`: new imports

```java
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.Set;
```

(the last one before the static imports) and, after `inviteCoHost_promotingANewAccount_pastTheMemberLimit_isRejected` (line 96):

```java

    /** The Members number counts guests, and this event takes none. The co-hosts' own limit still applies. */
    @ParameterizedTest
    @ValueSource(ints = {0, 1})
    void inviteCoHost_onAPlanWithoutPosts_isNotStoppedByTheMembersNumber(int maxMembers) {
        raiseMemberLimitTo(maxMembers);
        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery", "co_hosts"));
        User target = fixtures.newUser();

        eventHostService.inviteCoHost(event.getId(), target.getId(), host.getId());

        assertEquals(2, eventHostRepository.countByEvent_Id(event.getId()));
    }
```

`T/service/event/OwnInviteLinkGuestLimitTest.java`: new import

```java
import java.util.Set;
```

(between `HashMap` and `UUID`) and, after `withNoGuestLimit_theHostSeesNone` (line 223):

```java

    /** A plan without Posts takes no guests, so its number isn't the link's limit. */
    @Test
    void onAPlanWithoutPosts_theHostSeesNone() {
        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery"));

        assertThat(ownLinkStats().getMaxGuests()).isNull();
        assertThat(ownLinkStats().getRemainingSlots()).isNull();
        assertThat(ownLinkForHost().getMaxGuests()).isNull();
    }
```

`T/controller/event/PublicFeedControllerTest.java`: new imports

```java
import event_social_media.service.platform.IncludedModules;
import event_social_media.service.platform.PlanTierModuleConfigService;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
```

and a field after `planTierRepository`:

```java
    @Autowired private PlanTierModuleConfigService planTierModuleConfigService;
```

Part 1 (A2) already added the fields `planTierRepository` and `ownPlanId`, the part of `cleanUp()` that removes a plan of its own,
`putOnPlan(UUID planId, UUID coverageOptionId)` and the imports of `PlanScope`, `PlanTier`, `PlanTierRepository` and `UUID`. Don't add
them again. After `putOnPlan`:

```java

    /**
     * Moves the event to a plan of its own with these modules and what they bring. These tests commit, and the
     * seeded plan holds every other test's events, so that one isn't edited.
     */
    private void ownPlan(Integer maxMembers, String... moduleKeys) {
        PlanTier plan = new PlanTier();
        plan.setCode("FEED_" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        plan.setScope(PlanScope.EVENT);
        plan.setName("Public feed test plan");
        plan.setSortOrder(99);
        plan.setIsDefault(false);
        plan.setIsAssignable(false);
        plan.setIsPublic(false);
        plan.setEventTypeKey(event.getEventType());
        plan.setMaxMembers(maxMembers);
        plan.setModuleKeys(IncludedModules.with(List.of(moduleKeys)));
        ownPlanId = planTierRepository.save(plan).getId();
        planTierModuleConfigService.ensureRowsForPlan(plan); // a grant reads them
        putOnPlan(ownPlanId, event.getCoverageOption().getId());
    }
```

and before `// ---- The host's own feed photos (KAN-262)` (line 283):

```java
    /** The cap was twice the Members number: no reply at all on 0, two on 1. */
    @ParameterizedTest
    @ValueSource(ints = {0, 1})
    void anInvitationWithoutPosts_takesReplies_whateverThePlansMembersNumber(int maxMembers) throws Exception {
        ownPlan(maxMembers, "save_my_date");
        String token = joinToken();

        for (int i = 1; i <= 3; i++) {
            Map<String, Object> answer = new HashMap<>(reply());
            answer.put("phone", "690000000" + i);
            mockMvc.perform(guest(post("/api/public/feed/" + token + "/rsvp"))
                            .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(answer)))
                    .andExpect(status().isNoContent());
        }

        assertThat(rsvpCount()).isEqualTo(3L);
    }

```

`T/service/invitation/InvitationRsvpServiceTest.java` changes because the service no longer reads the plan itself. The
expectations stay: a cap from 50, and 2,000 with no limit. The "extra places on no limit" half moved to
`GuestLimitsTest.withPostsAndNoNumber_thereIsNone`.

- line 17, `import event_social_media.model.platform.PlanTier;`: remove
- after line 24, `import event_social_media.service.event.QrLinkService;`: add `import event_social_media.service.platform.GuestLimits;`
- before line 46, `import static org.mockito.Mockito.never;`: add `import static org.mockito.Mockito.lenient;`
- after line 68: add `    @Mock private GuestLimits guestLimits;`
- `setUp`, old (77-79) and new:

```java
        PlanTier plan = new PlanTier();
        plan.setMaxMembers(50);
        event.setPlanTier(plan);
```

```java
        lenient().when(guestLimits.of(event)).thenReturn(50);
```

- `onAPlanWithNoGuestLimit_the2000thReplyIsTheLast`, old (144-145) and new:

```java
        event.getPlanTier().setMaxMembers(null);
        event.setExtraMemberSlots(10); // nothing to add to: unlimited stays 2,000
```

```java
        when(guestLimits.of(event)).thenReturn(null);
```

- [ ] **Step 2: Run them, see them fail**

`./gradlew test --tests "event_social_media.service.platform.GuestLimitsTest"`
Expected: compilation fails, `cannot find symbol: class GuestLimits`.

To see the other tests fail for their own reason, add `GuestLimits.java` of step 3 first and run the command of step 4: 15 of 176 fail.

- `GuestLimitsTest.withoutPosts_thereIsNone_whateverTheNumber` (`expected: null but was: 0`, from `usageService`)
- the two rows each in `QuotaGuardTest` and `EventHostServiceModuleAndQuotaTest` (`QuotaExceededException`)
- `OwnInviteLinkGuestLimitTest.onAPlanWithoutPosts_theHostSeesNone` (`expected: null but was: 4`)
- the two rows of the reply test in `PublicFeedControllerTest` (`Status expected:<204> but was:<409>`)
- seven tests of `InvitationRsvpServiceTest` (`NullPointerException` on `PlanTier.getMaxMembers()`: the service still reads the plan)

- [ ] **Step 3: Write the code**

`J/service/platform/GuestLimits.java`:

```java
package event_social_media.service.platform;

import event_social_media.model.event.Event;
import event_social_media.model.event.ModuleKey;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * How many guests an event may hold. The one place that answers it: an event without Posts takes no
 * guests, so its plan's Members number means nothing, and reading it there would stop co-hosts from joining
 * and guests from answering the invitation.
 */
@Component
@RequiredArgsConstructor
public class GuestLimits {

    private final ModuleAvailabilityService moduleAvailabilityService;

    /** The plan's number plus the places an admin granted; null when there is no limit. */
    public Integer of(Event event) {
        Integer limit = EventUsage.memberLimit(event.getPlanTier().getMaxMembers(), event.getExtraMemberSlots());
        return limit != null
                && moduleAvailabilityService.isPaidForOnPlan(event.getId(), event.getPlanTier(), ModuleKey.POSTS)
                ? limit : null;
    }
}
```

`ModuleAvailabilityService.isPaidForOnPlan` (259-266), old:

```java
    /**
     * {@link #isPaidFor} as the event would stand on {@code plan}: the plan's modules, with the
     * unlocks and grants the event holds now. For a caller asking what a plan change leaves behind.
     */
    @Transactional(readOnly = true)
    public boolean isPaidForOnPlan(UUID eventId, PlanTier plan, ModuleKey moduleKey) {
        return paidFor(Set.copyOf(plan.getModuleKeys()), moduleUnlocks.keysFor(eventId), moduleKey.getKey());
    }
```

new:

```java
    /**
     * {@link #isPaidFor} as the event would stand on {@code plan}: the plan's modules, with the
     * unlocks and grants the event holds now. For a caller asking what a plan change leaves behind.
     * The plan is asked first, so a module it lists costs no query.
     */
    @Transactional(readOnly = true)
    public boolean isPaidForOnPlan(UUID eventId, PlanTier plan, ModuleKey moduleKey) {
        return plan.getModuleKeys().contains(moduleKey.getKey())
                || moduleUnlocks.keysFor(eventId).contains(moduleKey.getKey());
    }
```

`UsageService`: after line 43, `    private final VendorsConfigReader vendorsConfigReader;`:

```java
    private final GuestLimits guestLimits;
```

At line 116 (16 spaces) and line 160 (28 spaces), old and new:

```java
                EventUsage.memberLimit(plan.getMaxMembers(), event.getExtraMemberSlots()),
```

```java
                guestLimits.of(event),
```

`QuotaGuard`: after line 59, `    private final EventModuleConfigResolver eventModuleConfigResolver;`:

```java
    private final GuestLimits guestLimits;
```

Old (136-141):

```java
        // The ceiling (the plan's plus any admin-granted slots) and a member count, nothing else. This runs under the event lock on
        // every join, and UsageService#forEvent also sums every media row of the event, which a
        // member cap never needed (concurrency review 2026-10-05, A2).
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event", eventId));
        Integer limit = EventUsage.memberLimit(event.getPlanTier().getMaxMembers(), event.getExtraMemberSlots());
```

new:

```java
        // The event's guest limit and a member count, nothing else. This runs under the event lock on
        // every join, and UsageService#forEvent also sums every media row of the event, which a
        // member cap never needed (concurrency review 2026-10-05, A2).
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event", eventId));
        Integer limit = guestLimits.of(event);
```

`freeMemberPlaces`, line 167, the same line and the same replacement:

```java
        Integer limit = EventUsage.memberLimit(event.getPlanTier().getMaxMembers(), event.getExtraMemberSlots());
```

```java
        Integer limit = guestLimits.of(event);
```

`QrLinkService`:

- line 34, `import event_social_media.service.platform.EventUsage;` becomes `import event_social_media.service.platform.GuestLimits;`
- after line 126, `    private final InvitationPublicationRepository invitationPublicationRepository;`: add `    private final GuestLimits guestLimits;`
- `maxGuestsOf`, old (822-830) and new:

```java
    private static Integer maxGuestsOf(QrLink link, EventInvitation invitation) {
        if (invitation == null) {
            return null;
        }
        Event event = link.getEvent();
        return Boolean.TRUE.equals(link.getAutoGenerated())
                ? EventUsage.memberLimit(event.getPlanTier().getMaxMembers(), event.getExtraMemberSlots())
                : invitation.getMaxGuests();
    }
```

```java
    private Integer maxGuestsOf(QrLink link, EventInvitation invitation) {
        if (invitation == null) {
            return null;
        }
        return Boolean.TRUE.equals(link.getAutoGenerated())
                ? guestLimits.of(link.getEvent())
                : invitation.getMaxGuests();
    }
```

`EventUsage` line 14, old and new:

```java
 * @param memberLimit      the effective member ceiling, admin-granted slots included; null if unlimited
```

```java
 * @param memberLimit      the effective member ceiling, admin-granted slots included; null if unlimited or
 *                         the event has no Posts (see {@link GuestLimits})
```

`AdminEventDetailDto` line 35, old and new:

```java
     * @param memberLimit                plan + {@code extraMemberSlots}; null if unlimited
```

```java
     * @param memberLimit                plan + {@code extraMemberSlots}; null if unlimited or without {@code posts}
```

`InvitationRsvpService`:

- line 25, `import event_social_media.service.platform.EventUsage;` becomes `import event_social_media.service.platform.GuestLimits;`
- after line 84, `    private final RsvpSessionResponsRepository rsvpSessionResponsRepository;`: add `    private final GuestLimits guestLimits;`
- javadoc 61-62, old and new:

```java
     * Replies from the invitation an event holds at most, per guest its plan allows (admin-granted slots
     * included), and in all on a plan with no guest limit. The owner's numbers (KAN-50).
```

```java
     * Replies from the invitation an event holds at most, per guest its plan allows (admin-granted slots
     * included), and in all on an event with no guest limit. The owner's numbers (KAN-50).
```

- line 223, old and new:

```java
        int cap = replyCap(EventUsage.memberLimit(event.getPlanTier().getMaxMembers(), event.getExtraMemberSlots()));
```

```java
        int cap = replyCap(guestLimits.of(event));
```

- line 234, old and new:

```java
    /** Twice the event's guest limit, or {@link #UNLIMITED_PLAN_REPLY_CAP} when the plan has none. */
```

```java
    /** Twice the event's guest limit, or {@link #UNLIMITED_PLAN_REPLY_CAP} when it has none. */
```

`git grep -n "EventUsage.memberLimit(" -- src/main/java` must now name `GuestLimits.java` only.

- [ ] **Step 4: Run them, see them pass**

```bash
./gradlew test --tests "event_social_media.service.platform.GuestLimitsTest" \
  --tests "event_social_media.service.platform.QuotaGuardTest" \
  --tests "event_social_media.service.platform.VendorSeatTest" \
  --tests "event_social_media.service.platform.UsageQueryPostgresTest" \
  --tests "event_social_media.service.platform.ModuleAvailabilityServiceTest" \
  --tests "event_social_media.service.event.EventHostServiceModuleAndQuotaTest" \
  --tests "event_social_media.service.event.QrLinkServiceTest" \
  --tests "event_social_media.service.event.OwnInviteLinkGuestLimitTest" \
  --tests "event_social_media.service.invitation.InvitationRsvpServiceTest" \
  --tests "event_social_media.controller.event.PublicFeedControllerTest"
```

`UsageQueryPostgresTest.groupedUsage_isTwoQueries_howeverManyEvents` needs Docker and must stay at 2: the seeded plans list Posts.

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/service/platform/GuestLimits.java \
  src/main/java/event_social_media/service/platform/ModuleAvailabilityService.java \
  src/main/java/event_social_media/service/platform/UsageService.java \
  src/main/java/event_social_media/service/platform/QuotaGuard.java \
  src/main/java/event_social_media/service/platform/EventUsage.java \
  src/main/java/event_social_media/service/event/QrLinkService.java \
  src/main/java/event_social_media/service/invitation/InvitationRsvpService.java \
  src/main/java/event_social_media/dto/event/admin/AdminEventDetailDto.java \
  src/test/java/event_social_media/service/platform/GuestLimitsTest.java \
  src/test/java/event_social_media/service/platform/QuotaGuardTest.java \
  src/test/java/event_social_media/service/event/EventHostServiceModuleAndQuotaTest.java \
  src/test/java/event_social_media/service/event/OwnInviteLinkGuestLimitTest.java \
  src/test/java/event_social_media/service/invitation/InvitationRsvpServiceTest.java \
  src/test/java/event_social_media/controller/event/PublicFeedControllerTest.java
git commit -m "No guest limit on an event without Posts

It takes no guests, so its plan's Members number stopped only co-hosts and
replies to the invitation. One class answers for every reader.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task C2: Guest upload is on without Posts

Needs B3.

**Files:**
- Modify: `J/service/event/EventCapabilities.java:41-55`, `J/service/event/QrLinkService.java:669-682`,
  `J/exception/ErrorCode.java:1393-1398`
- Test: `T/service/event/QrLinkServiceTest.java`, `T/service/event/EventCapabilitiesIntegrationTest.java`

`qrUploadEnabled` is read in these two places only. The default links, a scan, the upload itself and the link's status in the
host's list all go through them. The 15-minute sweep doesn't read the flag, so a live gallery event whose flag is off gets its
`GUEST` code from it.

- [ ] **Step 1: Write the failing tests**

`QrLinkServiceTest`, after `requireGuestAction_refusesAnActionTheCodeDoesNotOffer` (line 1298):

```java

    /** Without Posts the code is the only way in for photos, so the setting doesn't count (owner, 2026-12-29). */
    @Test
    void withoutPosts_theGuestCodeTakesUploads_withTheSettingOff() {
        fixtures.seedModules(event, eventModuleRepository);
        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery"));
        disableGalleryQrUpload();
        assertTrue(eventsMissingDefaultLinks().contains(event.getId()));

        qrLinkService.provisionDefaultsForEvent(event.getId());

        String token = defaultLink(QrTargetType.GUEST).getToken();
        QrLinkResolutionDto resolution = qrLinkService.resolve(token);
        assertEquals(QrLinkStatus.ACTIVE, resolution.getStatus());
        assertEquals(List.of(QrGuestAction.UPLOAD), resolution.getGuestActions());
        assertEquals(event.getId(), qrLinkService.requireActiveMediaUploadTarget(token));
        assertFalse(eventsMissingDefaultLinks().contains(event.getId()));
    }

    @Test
    void withoutPosts_anUploadLinkWorksToo_withTheSettingOff() {
        QrLink upload = persistGrandfatheredHostLink(QrTargetType.MEDIA_UPLOAD);
        fixtures.seedModules(event, eventModuleRepository);
        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery"));
        disableGalleryQrUpload();

        assertEquals(QrLinkStatus.ACTIVE, qrLinkService.resolve(upload.getToken()).getStatus());
        assertEquals(event.getId(), qrLinkService.requireActiveMediaUploadTarget(upload.getToken()));
    }

    @Test
    void withPostsFromAGrant_theGuestCodeObeysTheSettingAgain() {
        fixtures.seedModules(event, eventModuleRepository);
        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery"));
        qrLinkService.provisionDefaultsForEvent(event.getId());
        String token = defaultLink(QrTargetType.GUEST).getToken();

        adminEventService.grantModule(event.getId(), "posts", "Testing guest upload",
                new AdminActor(fixtures.newAdmin().getId(), "203.0.113.7"));
        disableGalleryQrUpload();

        assertEquals(QrLinkStatus.TARGET_UNAVAILABLE, qrLinkService.resolve(token).getStatus());
    }
```

`EventCapabilitiesIntegrationTest`: new import `import event_social_media.model.event.EventModule;` (after `EventKind`), and after
`aLiveBundleEventOpensOnItsGalleryWithBothGuestActions` (line 81):

```java

    @Test
    void aGalleryWithoutPostsShowsItsGuestCode_withTheUploadSettingOff() {
        fixtures.setPlanModules(event.getPlanTier().getId(), Set.of("gallery"));
        EventModule gallery = eventModuleRepository.findByEvent_IdAndModuleKey(event.getId(), "gallery").orElseThrow();
        gallery.getConfiguration().put("qrUploadEnabled", false);
        eventModuleRepository.saveAndFlush(gallery);

        EventCapabilitiesDto capabilities = capabilities();

        assertTrue(capabilities.showsGuestCode());
        assertEquals(List.of(QrGuestAction.UPLOAD), capabilities.guestCodeActions());
    }
```

No existing test changes. These prove an event with Posts still obeys the setting: `QrLinkServiceTest`
`provisionDefaultsForEvent_skipsMediaUploadWhenDisabled` (944), `resolve_mediaUpload_whenDisabledAfterIssuing_reportsTargetUnavailable`
(956), `moduleSync_thenProvisioning_mintsTheMissingMediaUploadLink` (1003).

- [ ] **Step 2: Run them, see them fail**

```bash
./gradlew test --tests "event_social_media.service.event.QrLinkServiceTest" \
  --tests "event_social_media.service.event.EventCapabilitiesIntegrationTest"
```

Expected: `withoutPosts_theGuestCodeTakesUploads_withTheSettingOff` fails with `NoSuchElementException` (no guest code was made),
`withoutPosts_anUploadLinkWorksToo_withTheSettingOff` with `expected: <ACTIVE> but was: <TARGET_UNAVAILABLE>`, and
`aGalleryWithoutPostsShowsItsGuestCode_withTheUploadSettingOff` on `showsGuestCode()`. The grant test passes already.

- [ ] **Step 3: Write the code**

`EventCapabilities` (41-55), old:

```java
    /** What the event's guest code offers right now, from its module states. */
    public static List<QrGuestAction> guestCodeActions(EventModuleStates states) {
        boolean qrUploadEnabled = states.modules().stream()
                .filter(module -> ModuleKey.GALLERY.getKey().equals(module.getModuleKey()))
                .map(EventModule::getConfiguration)
                .anyMatch(config -> config != null && Boolean.TRUE.equals(config.get("qrUploadEnabled")));
        return guestCodeActions(states.isAvailable(ModuleKey.GALLERY.getKey()), qrUploadEnabled,
                states.isAvailable(ModuleKey.WISHBOOK.getKey()));
    }

    /**
     * Uploads need the gallery available and its {@code qrUploadEnabled} flag explicitly on; wishes
     * need the wishbook available. In display order.
     */
    static List<QrGuestAction> guestCodeActions(boolean galleryAvailable, boolean qrUploadEnabled,
```

new:

```java
    /**
     * What the event's guest code offers right now, from its module states. Without Posts the code is the
     * only way in for photos, so uploads are on there whatever {@code qrUploadEnabled} says.
     */
    public static List<QrGuestAction> guestCodeActions(EventModuleStates states) {
        boolean qrUploadEnabled = states.modules().stream()
                .filter(module -> ModuleKey.GALLERY.getKey().equals(module.getModuleKey()))
                .map(EventModule::getConfiguration)
                .anyMatch(config -> config != null && Boolean.TRUE.equals(config.get("qrUploadEnabled")));
        return guestCodeActions(states.isAvailable(ModuleKey.GALLERY.getKey()),
                qrUploadEnabled || !states.isPaidFor(ModuleKey.POSTS),
                states.isAvailable(ModuleKey.WISHBOOK.getKey()));
    }

    /**
     * Uploads need the gallery available and guest uploads on; wishes need the wishbook available. In
     * display order.
     */
    static List<QrGuestAction> guestCodeActions(boolean galleryAvailable, boolean qrUploadEnabled,
```

`QrLinkService.mediaUploadEnabled` (669-682), old:

```java
    /**
     * Whether the Gallery upload link may exist and work for this event. Both halves must hold:
     * the Gallery module itself is available — paid for (plan or unlock), not withdrawn
     * platform-wide, switched on for the event, event live — and its {@code qrUploadEnabled} flag is
     * explicitly {@code true}. An absent row or absent flag means no link.
     *
```

new:

```java
    /**
     * Whether the Gallery upload link may exist and work for this event. Both halves must hold:
     * the Gallery module itself is available — paid for (plan or unlock), not withdrawn
     * platform-wide, switched on for the event, event live — and its {@code qrUploadEnabled} flag is
     * explicitly {@code true}. An absent row or absent flag means no link. Without Posts a code is the
     * only way in for photos, so there the flag isn't asked.
     *
```

and in its body, old:

```java
        if (!moduleAvailabilityService.isAvailable(eventId, ModuleKey.GALLERY.getKey())) {
            return false;
        }
        return eventModuleRepository.findByEvent_IdAndModuleKey(eventId, ModuleKey.GALLERY.getKey())
```

new:

```java
        if (!moduleAvailabilityService.isAvailable(eventId, ModuleKey.GALLERY.getKey())) {
            return false;
        }
        if (!guestJoinPolicy.takesGuests(eventId)) {
            return true;
        }
        return eventModuleRepository.findByEvent_IdAndModuleKey(eventId, ModuleKey.GALLERY.getKey())
```

`ErrorCode` (1394-1395), old and new:

```java
     * 5066 — A Gallery QR upload link was created, or an existing one was scanned, for an event
     * whose {@code gallery} module has {@code configuration.qrUploadEnabled = false}. Distinct from
```

```java
     * 5066 — A Gallery QR upload link was created, or an existing one was scanned, for an event with Posts
     * whose {@code gallery} module has {@code configuration.qrUploadEnabled = false}. Distinct from
```

- [ ] **Step 4: Run them, see them pass**

```bash
./gradlew test --tests "event_social_media.service.event.QrLinkServiceTest" \
  --tests "event_social_media.service.event.EventCapabilitiesIntegrationTest" \
  --tests "event_social_media.service.event.EventCapabilitiesTest" \
  --tests "event_social_media.service.event.QrLinkDefaultsListenerTest"
```

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/service/event/EventCapabilities.java \
  src/main/java/event_social_media/service/event/QrLinkService.java \
  src/main/java/event_social_media/exception/ErrorCode.java \
  src/test/java/event_social_media/service/event/QrLinkServiceTest.java \
  src/test/java/event_social_media/service/event/EventCapabilitiesIntegrationTest.java
git commit -m "Guest upload is always on without Posts

The QR code is the only way in for photos there, so a plan or event with the
setting off had a gallery nobody could fill. With Posts nothing changes.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task C3: An unpaid event is paid for on its own plan

Needs B9 (`requirePriced`).

**Files:**
- Modify: `J/service/billing/CheckoutService.java:267-268, 313`, `J/service/platform/PlanTierService.java:308-309`
- Test: `T/service/billing/CheckoutServiceTest.java`, `T/service/billing/breakdown/QuoteTest.java`

Nothing else on the way asks for a plan on sale. The code preview for an existing event reads `event.getPlanTier()`; add-ons picked on
a draft are checked by their own visibility; settlement checks nothing. The preview for an event that doesn't exist yet
(`CollaborationPreviewService:156`), creating an event and upgrading keep `requirePurchasable`. Once a plan's only length is retired, an
unpaid event on it is refused with `PLAN_TIER_NOT_PRICED`: `requirePriced` runs before the length is looked at.

- [ ] **Step 1: Write the failing tests**

`CheckoutServiceTest`: new imports `org.junit.jupiter.params.ParameterizedTest` and `org.junit.jupiter.params.provider.CsvSource` after
`org.junit.jupiter.api.Test`. `aPlanWeNoLongerSellCannotBeCheckedOut` (217-229) is replaced. It expected
`PLAN_TIER_NOT_PURCHASABLE` and no order; the spec ("Unpaid events survive their plan") now wants the opposite. Old:

```java
    @Test
    void aPlanWeNoLongerSellCannotBeCheckedOut() {
        User host = fixtures.newUser();
        Event event = dated(fixtures.newDraftEventHostedBy(host));
        PlanTier plan = fixtures.defaultPlan(PlanScope.EVENT);
        plan.setIsPublic(false);
        planTierRepository.saveAndFlush(plan);

        ConflictException e = assertThrows(ConflictException.class,
                () -> checkoutService.startActivation(event.getId(), host.getId(), null, CheckoutConsent.given("2026-10-12")));
        assertEquals(ErrorCode.PLAN_TIER_NOT_PURCHASABLE, e.getErrorCode());
        assertNoOrder(event);
    }
```

new:

```java
    /** Taking a plan off sale stops new events, not one already on it (owner, 2026-12-29). */
    @ParameterizedTest(name = "public={0}, assignable={1}")
    @CsvSource({"false, true", "true, false"})
    void anUnpaidEventIsPaidForOnItsOwnPlan_hiddenOrArchived(boolean isPublic, boolean isAssignable) {
        User host = fixtures.newUser();
        Event event = dated(fixtures.newDraftEventHostedBy(host));
        PlanTier plan = event.getPlanTier();
        plan.setIsPublic(isPublic);
        plan.setIsAssignable(isAssignable);
        planTierRepository.saveAndFlush(plan);

        checkoutService.startActivation(event.getId(), host.getId(), null, CheckoutConsent.given("2026-10-12"));

        List<EventOrder> orders = ordersFor(event);
        assertEquals(1, orders.size());
        assertEquals(event.getCoverageOption().getPriceAmountMinor(), orders.get(0).getAmountMinor());
    }

    /** Retiring the length stays the way to stop a wrong price, on a hidden plan too. */
    @Test
    void onAHiddenPlan_aRetiredLengthIsStillRefused() {
        User host = fixtures.newUser();
        Event event = dated(fixtures.newDraftEventHostedBy(host));
        PlanTier plan = event.getPlanTier();
        fixtures.addInitialOption(plan, 24, 9900L);
        plan.setIsPublic(false);
        planTierRepository.saveAndFlush(plan);
        PlanCoverageOption own = event.getCoverageOption();
        own.setActive(false);
        planCoverageOptionRepository.saveAndFlush(own);

        ConflictException e = assertThrows(ConflictException.class,
                () -> checkoutService.startActivation(event.getId(), host.getId(), null, CheckoutConsent.given("2026-10-12")));
        assertEquals(ErrorCode.COVERAGE_OPTION_UNAVAILABLE, e.getErrorCode());
        assertNoOrder(event);
    }
```

Class javadoc (44), old and new:

```java
 * settled schedule, an event already paid for, or a plan we do not sell.
```

```java
 * settled schedule, an event already paid for, or a length we do not sell.
```

The `PlanScope` import stays: 288 and 390 use it.

`QuoteTest`: new imports `event_social_media.model.event.EventStatus` (after `Event`) and `java.util.UUID` (after `java.time.OffsetDateTime`),
and after `anActivationQuoteEqualsTheCheckoutThatFollows` (line 68):

```java

    /** The review page and checkout both take the event's own plan, on sale or not, through to payment. */
    @Test
    void anUnpaidEventOnAPlanTakenOffSaleIsQuotedAndPaidFor() {
        User host = fixtures.newUser();
        Event event = draft(host);
        PlanTier plan = event.getPlanTier();
        plan.setIsPublic(false);
        plan.setIsAssignable(false);
        planTierRepository.saveAndFlush(plan);

        PriceBreakdown quote = checkoutService.quote(event.getId(), host.getId(),
                new QuoteRequestDto(OrderKind.ACTIVATION, null));
        CheckoutResponseDto checkout = checkoutService.startActivation(event.getId(), host.getId(), null,
                CheckoutConsent.given(TERMS));
        assertEquals(quote.totalMinor(), checkout.breakdown().totalMinor());

        billingService.settleManually(checkout.orderId(), UUID.randomUUID());
        assertEquals(EventStatus.ACTIVE, eventRepository.findById(event.getId()).orElseThrow().getStatus());
    }
```

These stay as they are: `aPlanSoldAtNoDurationIsARefusal_notAFreeEvent` (232), `EventDraftLifecycleTest` 100-124 (a new event on such a plan
is refused), `PlanUpgradeTest` 182-186 (so is an upgrade to one).

- [ ] **Step 2: Run them, see them fail**

```bash
./gradlew test --tests "event_social_media.service.billing.CheckoutServiceTest" \
  --tests "event_social_media.service.billing.breakdown.QuoteTest"
```

Expected: the two hidden and archived rows, the retired length on a hidden plan and the quote fail with
`ConflictException: Plan BASIC is not available for purchase.` (for the retired length: `expected: <COVERAGE_OPTION_UNAVAILABLE> but was:
<PLAN_TIER_NOT_PURCHASABLE>`).

- [ ] **Step 3: Write the code**

`CheckoutService` activation (267-268), old:

```java
        // requirePurchasable refuses a plan with no currency or no duration on sale.
        PlanTier plan = planTierService.requirePurchasable(event.getPlanTier().getCode());
```

new:

```java
        // The event's own plan, hidden or archived by now or not: that takes it off the menu, not away from
        // an event already on it. Retiring its length is what stops it being paid for.
        PlanTier plan = event.getPlanTier();
        planTierService.requirePriced(plan);
```

Quote (313), old:

```java
                    PlanTier plan = planTierService.requirePurchasable(event.getPlanTier().getCode());
```

new:

```java
                    PlanTier plan = event.getPlanTier();
                    planTierService.requirePriced(plan);
```

`PlanTierService.requirePurchasable` javadoc (306-309), old:

```java
     * <p>Stricter than {@link #requireAssignable}: purchasing additionally requires {@code isPublic},
     * because an admin-only plan (a comped tier, a migration placeholder) must never be reachable by
     * naming its code on a request. Both event creation and checkout go through here, so the menu is
     * defined in one place and cannot drift between the two.
```

new:

```java
     * <p>Stricter than {@link #requireAssignable}: purchasing additionally requires {@code isPublic},
     * because an admin-only plan (a comped tier, a migration placeholder) must never be reachable by
     * naming its code on a request. Both event creation and upgrades go through here, so the menu is
     * defined in one place and cannot drift between the two. An unpaid event already on the plan is
     * paid for through {@link #requirePriced} alone.
```

- [ ] **Step 4: Run them, see them pass**

```bash
./gradlew test --tests "event_social_media.service.billing.CheckoutServiceTest" \
  --tests "event_social_media.service.billing.breakdown.QuoteTest" \
  --tests "event_social_media.service.billing.CoverageOptionCheckoutTest" \
  --tests "event_social_media.service.billing.PlanUpgradeTest" \
  --tests "event_social_media.service.event.EventDraftLifecycleTest"
```

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/service/billing/CheckoutService.java \
  src/main/java/event_social_media/service/platform/PlanTierService.java \
  src/test/java/event_social_media/service/billing/CheckoutServiceTest.java \
  src/test/java/event_social_media/service/billing/breakdown/QuoteTest.java
git commit -m "Let an unpaid event be paid for after its plan is hidden or archived

Taking a plan off sale left its unpaid events with no way to pay. Retiring
the length still stops a wrong price, and new events still need a plan on
sale.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task C4: The date before payment

Needs B3. A plan with the invitation or Posts needs a date; only one with Posts needs a place.

**Files:**
- Modify: `J/dto/platform/PlanRequirementsDto.java:7-24`, `J/service/platform/ModuleAvailabilityService.java:3, 266`,
  `J/service/billing/CheckoutService.java:24, 486-489, 548-549, 557-564, 1941, 1955-1963`,
  `J/service/collaboration/CollaborationPreviewService.java:6, 18, 236-237`, `J/service/event/EventService.java:446-450`
- Javadoc only: `J/dto/event/EventDetailsDto.java:12-13`, `J/dto/event/EventRequestDto.java:37-38`,
  `J/dto/billing/UpgradeCheckoutRequestDto.java:19`, `J/exception/ErrorCode.java:183-184, 725-727`,
  `J/model/event/Event.java:125-126`, `J/model/billing/EventOrder.java:267`, `J/service/billing/BillingService.java:546`
- Test: `T/service/event/EventCapabilitiesTest.java`, `T/service/event/LiteEventScheduleTest.java`,
  `T/service/billing/LiteEventCheckoutDetailsTest.java`, `T/service/collaboration/CollaborationPreviewServiceTest.java`,
  `T/config/JsonNullInclusionTest.java`

Readers that follow without a change: `PlanTierResponseDto.getRequirements:110`, `UpgradeOptionResponseDto:36`, and
`requireStartWithinCoverage:1940`, which runs whenever there is a date. The backend never refuses a payment for a missing place; `needsVenue` is
for the frontend. `capabilities.hasSchedule` means "has a date" and stays. `hasInvitationOrFeed` (`EventCapabilities:75`) already counts the
invitation. Buying the invitation on a live event goes through the module-unlock checkout, which has no date check: no change.

An admin creating an event for a host goes through `EventService:448` too, so an invitation-only plan without a date is refused there with
`3133`. An upgrade counts what the event holds: one without a date that was granted the invitation is asked for it, also when it upgrades to
a plan without the invitation. The invitation is sold as an add-on only on an event with Posts (`5040`), so without Posts only a grant or an
older row reaches the add-on case of the tests.

- [ ] **Step 1: Write the failing tests**

`EventCapabilitiesTest` (111-124). `needsDetails` was one answer for all three fields; the spec separates them ("Only a plan with Posts needs a
place"). The four old rows keep their answers. Old:

```java
    @ParameterizedTest(name = "{0} -> needs details {1}")
    @CsvSource({
            "'gallery',                 false",
            "'wishbook',                false",
            "'gallery wishbook',        false",
            "'posts gallery wishbook',  true"
    })
    void aPlanNeedsEventDetailsOnlyWithTheFeed(String modules, boolean needsDetails) {
        PlanRequirementsDto requirements = PlanRequirementsDto.of(keys(modules));

        assertEquals(needsDetails, requirements.takesGuests());
        assertEquals(needsDetails, requirements.needsSchedule());
        assertEquals(needsDetails, requirements.needsVenue());
    }
```

new:

```java
    @ParameterizedTest(name = "{0} -> guests {1}, date {2}, place {3}")
    @CsvSource({
            "'gallery',                       false, false, false",
            "'wishbook',                      false, false, false",
            "'gallery wishbook',              false, false, false",
            "'save_my_date',                  false, true,  false",
            "'save_my_date gallery wishbook', false, true,  false",
            "'posts gallery wishbook',        true,  true,  true",
            "'posts save_my_date',            true,  true,  true"
    })
    void aPlanNeedsADateWithTheFeedOrTheInvitation_andAPlaceOnlyWithTheFeed(String modules, boolean takesGuests,
                                                                            boolean needsSchedule, boolean needsVenue) {
        PlanRequirementsDto requirements = PlanRequirementsDto.of(keys(modules));

        assertEquals(takesGuests, requirements.takesGuests());
        assertEquals(needsSchedule, requirements.needsSchedule());
        assertEquals(needsVenue, requirements.needsVenue());
    }
```

`JsonNullInclusionTest` line 35, old and new (the same three `true`):

```java
                PlanRequirementsDto.forTakesGuests(true)));
```

```java
                PlanRequirementsDto.of(true, false)));
```

`LiteEventScheduleTest`: class javadoc (46-47), old and new:

```java
 * A plan without {@code posts} takes no guests, so its event needs no date: the host gives a title
 * and pays. A plan with {@code posts} still needs one, as before. An event without a date can be
```

```java
 * A photo QR or wishbook plan's event needs no date: the host gives a title and pays. A plan with
 * {@code posts} or the invitation needs one before it is paid for. An event without a date can be
```

After `aFullPlanStillNeedsADate` (line 103):

```java

    /** Its guests are invited to a day, though none of them join (owner, 2026-12-29). */
    @Test
    void anInvitationPlanNeedsADate() {
        signedIn();
        EventRequestDto dto = request(invitationPlan());
        withoutSchedule(dto);

        BadRequestException e = assertThrows(BadRequestException.class, () -> eventService.create(dto));
        assertEquals(ErrorCode.EVENT_SCHEDULE_REQUIRED, e.getErrorCode());
    }

    @Test
    void anInvitationPlanTooShortForItsDateIsRefused() {
        signedIn();
        EventRequestDto dto = request(invitationPlan());
        dto.setStartAt(OffsetDateTime.now().plusYears(5));
        dto.setEndAt(OffsetDateTime.now().plusYears(5).plusDays(1));

        BadRequestException e = assertThrows(BadRequestException.class, () -> eventService.create(dto));
        assertEquals(ErrorCode.EVENT_START_TOO_FAR_AHEAD, e.getErrorCode());
    }
```

After `anAdminProvisionedFullPlanStillNeedsADate` (line 146):

```java

    @Test
    void anAdminProvisionedInvitationPlanNeedsADate() {
        User host = fixtures.newUser();
        EventRequestDto dto = request(invitationPlan());
        withoutSchedule(dto);

        BadRequestException e = assertThrows(BadRequestException.class,
                () -> eventService.createForHost(dto, host.getId()));
        assertEquals(ErrorCode.EVENT_SCHEDULE_REQUIRED, e.getErrorCode());
    }
```

After `litePlan()` (line 262):

```java

    /** Another public wedding plan, with the invitation and no posts. */
    private PlanTier invitationPlan() {
        PlanTier plan = fixtures.dearerPlanThan(weddingDefault());
        fixtures.setPlanModules(plan.getId(), Set.of("save_my_date"));
        return planTierRepository.findByCodeAndScope(plan.getCode(), PlanScope.EVENT).orElseThrow();
    }
```

`LiteEventCheckoutDetailsTest`: new imports `event_social_media.model.billing.EventAddon` (before `EventOrder`),
`event_social_media.repository.billing.EventAddonRepository` (before `EventOrderRepository`),
`event_social_media.service.audit.AdminActor` (before `WithdrawalService`) and `event_social_media.service.event.AdminEventService`
(before `EventService`); two fields beside `eventOrderRepository`:

```java
    @Autowired
    private EventAddonRepository eventAddonRepository;
    @Autowired
    private AdminEventService adminEventService;
```

Class javadoc (48-50), old and new:

```java
 * Paying for a lite event, which has no date, and upgrading it to a plan that takes guests, which
 * needs one. The upgrade checkout carries the date and place; they are kept on the order and only
 * land on the event once the payment does, so an abandoned payment page changes nothing.
```

```java
 * Paying for a lite event, which has no date, and upgrading it to a plan with the feed or the invitation,
 * which needs one. The upgrade checkout carries the date and place; they are kept on the order and only
 * land on the event once the payment does, so an abandoned payment page changes nothing.
```

After `aFullDraftWithoutADateStillCannotBePaidFor` (line 122):

```java

    @Test
    void anInvitationDraftWithoutADateCannotBePaidFor() {
        fixtures.setPlanModules(lite.getId(), Set.of("save_my_date"));
        Event event = dateless(fixtures.newDraftEventHostedBy(host));

        BadRequestException e = assertThrows(BadRequestException.class, () -> activate(event));
        assertEquals(ErrorCode.EVENT_DATES_INCOMPLETE, e.getErrorCode());
    }

    /** The fixture's draft has a date and no place. */
    @Test
    void anInvitationDraftWithADateCanBePaidForWithoutAPlace() {
        fixtures.setPlanModules(lite.getId(), Set.of("save_my_date"));
        Event event = fixtures.newDraftEventHostedBy(host);
        assertNull(event.getLocationName());

        assertDoesNotThrow(() -> activate(event));
    }

    /** The question is about the event's modules, not only its plan's: here an add-on picked before paying. */
    @Test
    void aDraftHoldingTheInvitationAsAnAddonNeedsADate() {
        Event event = dateless(fixtures.newDraftEventHostedBy(host));
        EventAddon invitation = new EventAddon();
        invitation.setEvent(event);
        invitation.setPaidService(fixtures.newModuleUnlock("save_my_date", 500));
        invitation.setActivatedAt(OffsetDateTime.now());
        eventAddonRepository.saveAndFlush(invitation);

        BadRequestException e = assertThrows(BadRequestException.class, () -> activate(event));
        assertEquals(ErrorCode.EVENT_DATES_INCOMPLETE, e.getErrorCode());
    }

    /** An admin's grant counts too, while the event is still unpaid. */
    @Test
    void aDraftGivenTheInvitationByAnAdminNeedsADate() {
        Event event = dateless(fixtures.newDraftEventHostedBy(host));
        adminEventService.grantModule(event.getId(), "save_my_date", "Testing the date before payment",
                new AdminActor(fixtures.newAdmin().getId(), "203.0.113.7"));

        BadRequestException e = assertThrows(BadRequestException.class, () -> activate(event));
        assertEquals(ErrorCode.EVENT_DATES_INCOMPLETE, e.getErrorCode());
    }
```

After `detailsSentForAnotherLitePlanAreNotKept` (line 247):

```java

    @Test
    void anUpgradeToAnInvitationPlanNeedsTheDate() {
        Event event = liveLite();
        fixtures.setPlanModules(dearer.getId(), Set.of("save_my_date", "gallery"));

        BadRequestException e = assertThrows(BadRequestException.class, () -> upgrade(event, dearer, null));
        assertEquals(ErrorCode.EVENT_SCHEDULE_REQUIRED, e.getErrorCode());
    }

    @Test
    void anUpgradeToAnInvitationPlanTakesTheDateWithoutAPlace() {
        Event event = liveLite();
        fixtures.setPlanModules(dearer.getId(), Set.of("save_my_date", "gallery"));
        OffsetDateTime start = inDays(40);

        UUID orderId = upgrade(event, dearer, new EventDetailsDto(start, null, ATHENS, null, null, null));
        billingService.settleManually(orderId, UUID.randomUUID());

        Event upgraded = reload(event);
        assertTrue(start.isEqual(upgraded.getStartAt()));
        assertNotNull(mainSession(upgraded));
    }
```

`CollaborationPreviewServiceTest`, after `anUpgradeBetweenLitePlansAsksForNothing` (line 650):

```java

    @Test
    void anUpgradeToAnInvitationPlanAsksForTheDateOnly() {
        Event event = activated(dated(fixtures.newDraftEventHostedBy(fixtures.newUser())));
        withModules(event.getPlanTier(), "gallery");
        PlanTier targetPlan = fixtures.dearerPlanThan(event.getPlanTier());
        withModules(targetPlan, "save_my_date", "gallery");

        UpgradeOptionResponseDto offer = offerFor(event, targetPlan);

        assertFalse(offer.requirements().takesGuests());
        assertTrue(offer.requirements().needsSchedule());
        assertFalse(offer.requirements().needsVenue());
    }
```

- [ ] **Step 2: Run them, see them fail**

`./gradlew test --tests "event_social_media.service.event.LiteEventScheduleTest"`
Expected: compilation fails, `method of in record PlanRequirementsDto cannot be applied to given types` (the two booleans in
`JsonNullInclusionTest`).

- [ ] **Step 3: Write the code**

`PlanRequirementsDto` (7-24), old:

```java
/**
 * What buying a plan asks of the event, by the plan's modules. A plan without the feed
 * ({@code posts}) takes no guests, so it needs no date or place.
 *
```

new:

```java
/**
 * What buying a plan asks of the event, by its modules. The feed ({@code posts}) invites guests to a day
 * and a place. The invitation ({@code save_my_date}) without the feed invites them to a day; its host may
 * leave the place out. Any other plan asks for neither.
 *
```

(the three `@param` lines stay) and old:

```java
    public static PlanRequirementsDto of(Collection<String> moduleKeys) {
        return forTakesGuests(moduleKeys.contains(ModuleKey.POSTS.getKey()));
    }

    public static PlanRequirementsDto forTakesGuests(boolean takesGuests) {
        return new PlanRequirementsDto(takesGuests, takesGuests, takesGuests);
    }
```

new:

```java
    public static PlanRequirementsDto of(Collection<String> moduleKeys) {
        return of(moduleKeys.contains(ModuleKey.POSTS.getKey()), moduleKeys.contains(ModuleKey.SAVE_MY_DATE.getKey()));
    }

    public static PlanRequirementsDto of(boolean posts, boolean invitation) {
        return new PlanRequirementsDto(posts, posts || invitation, posts);
    }
```

`ModuleAvailabilityService`: import `event_social_media.dto.platform.PlanRequirementsDto` before line 3, and after `isPaidForOnPlan`:

```java

    /**
     * What {@code plan} asks of this event: the plan's modules with the unlocks and grants the event holds
     * now, an add-on picked on a draft included.
     */
    @Transactional(readOnly = true)
    public PlanRequirementsDto requirementsOnPlan(UUID eventId, PlanTier plan) {
        Set<String> planKeys = Set.copyOf(plan.getModuleKeys());
        Set<String> unlocked = moduleUnlocks.keysFor(eventId);
        return PlanRequirementsDto.of(paidFor(planKeys, unlocked, ModuleKey.POSTS.getKey()),
                paidFor(planKeys, unlocked, ModuleKey.SAVE_MY_DATE.getKey()));
    }
```

`CheckoutService`: remove line 24, `import event_social_media.model.event.ModuleKey;` (558 and 1961 were its only uses).

`startUpgrade` javadoc (486-489), old:

```java
     * (credited to the order when it matches a saved one), and the date and place a lite
     * event without a date needs when the target plan takes guests (400 3133 without them). They are
     * checked here and kept on the order; settlement writes them to the event. Ignored, and not kept,
     * when the event already has a date or the target takes no guests.
```

new:

```java
     * (credited to the order when it matches a saved one), and the date and place a lite
     * event without a date needs when the target plan needs a date (400 3133 without one). They are
     * checked here and kept on the order; settlement writes them to the event. Ignored, and not kept,
     * when the event already has a date or the target needs none.
```

`upgradeDetails` javadoc (548-549), old and new:

```java
     * The details an upgrade has to bring, checked, or null when it brings none: the event already
     * has a date, or the target plan (with any grant the event holds) takes no guests.
```

```java
     * The details an upgrade has to bring, checked, or null when it brings none: the event already
     * has a date, or the target plan (with any unlock or grant the event holds) needs none.
```

Code (557-564), old:

```java
        if (event.getStartAt() != null
                || !moduleAvailabilityService.isPaidForOnPlan(event.getId(), target, ModuleKey.POSTS)) {
            return null;
        }
        if (details == null || details.startAt() == null) {
            throw new BadRequestException(ErrorCode.EVENT_SCHEDULE_REQUIRED,
                    "Plan " + target.getCode() + " takes guests, so the upgrade needs the event's date.");
        }
```

new (the message is the one `EventService:452` already uses for this error):

```java
        if (event.getStartAt() != null
                || !moduleAvailabilityService.requirementsOnPlan(event.getId(), target).needsSchedule()) {
            return null;
        }
        if (details == null || details.startAt() == null) {
            throw new BadRequestException(ErrorCode.EVENT_SCHEDULE_REQUIRED,
                    "This plan needs the event's date.");
        }
```

Line 1941, old and new:

```java
        // Only a lite event gets here without a date (requireSettledSchedule), and it has none to fit.
```

```java
        // Only an event that needs no date gets here without one (requireSettledSchedule): nothing to fit.
```

`requireSettledSchedule` (1955-1963), old:

```java
    /**
     * A plan that takes guests is paid for once the host knows when the event runs. A lite plan (no
     * {@code posts}, nor a grant of it) needs no date; one it has anyway is held to the same rules.
     */
    private void requireSettledSchedule(Event event) {
        if (event.getStartAt() == null
                && !moduleAvailabilityService.isPaidForOnPlan(event.getId(), event.getPlanTier(), ModuleKey.POSTS)) {
            return;
        }
```

new:

```java
    /**
     * An event with the feed or the invitation, from its plan, a picked add-on or a grant, is paid for once
     * the host knows when it runs. Any other needs no date; one it has anyway is held to the same rules.
     */
    private void requireSettledSchedule(Event event) {
        if (event.getStartAt() == null
                && !moduleAvailabilityService.requirementsOnPlan(event.getId(), event.getPlanTier()).needsSchedule()) {
            return;
        }
```

`CollaborationPreviewService`: remove line 6, `import event_social_media.dto.platform.PlanRequirementsDto;`, and line 18,
`import event_social_media.model.event.ModuleKey;`. Old (236-237) and new:

```java
                options, PlanRequirementsDto.forTakesGuests(
                        moduleAvailabilityService.isPaidForOnPlan(event.getId(), target, ModuleKey.POSTS)));
```

```java
                options, moduleAvailabilityService.requirementsOnPlan(event.getId(), target));
```

`EventService` (446-450), old:

```java
            // A plan that takes guests invites them to a day. A lite plan (no posts) has no guests to
            // invite, so its host gives a title and pays; the date can come later or with an upgrade.
            if (PlanRequirementsDto.of(planTier.getModuleKeys()).needsSchedule()) {
                log.info("Event creation refused: plan {} takes guests and no start date was given",
                        planTier.getCode());
```

new:

```java
            // The feed and the invitation invite guests to a day. A photo QR or wishbook plan invites
            // nobody, so its host gives a title and pays; the date can come later or with an upgrade.
            if (PlanRequirementsDto.of(planTier.getModuleKeys()).needsSchedule()) {
                log.info("Event creation refused: plan {} needs a date and none was given",
                        planTier.getCode());
```

Javadocs that say "takes guests" where the rule is now "needs a date", old and new:

`EventDetailsDto` 12-13

```java
 * The date and place an upgrade checkout asks for when a lite event without a date moves to a plan
 * that takes guests. Kept on the order and written to the event when the payment settles.
```

```java
 * The date and place an upgrade checkout asks for when a lite event without a date moves to a plan
 * that needs one. Kept on the order and written to the event when the payment settles.
```

`EventRequestDto` 37-38

```java
         * Required when the plan takes guests (includes {@code posts}): 400 3133 without one. A lite
         * plan's event may have none; the host can add one later or when upgrading.
```

```java
         * Required when the plan's {@code requirements.needsSchedule} is true: 400 3133 without one. Any
         * other plan's event may have none; the host can add one later or when upgrading.
```

`UpgradeCheckoutRequestDto` 19

```java
 * @param details          the date and place, when the event has no date and the plan takes guests:
```

```java
 * @param details          the date and place, when the event has no date and the plan needs one:
```

`ErrorCode` 183-184

```java
     * end without a start, a start without a time zone, or a plan that takes guests checked out
     * without a start, so a host knows when their event actually runs before paying for it.
```

```java
     * end without a start, a start without a time zone, or an event that needs a date checked out
     * without a start, so a host knows when their event actually runs before paying for it.
```

`ErrorCode` 725-727

```java
     * 3133 — The plan takes guests, so the event needs a date and a time zone. Refused when a host
     * creates an event on such a plan without one, and when a lite event without a date upgrades to
     * one without sending {@code details}. A lite plan (no {@code posts}) needs neither.
```

```java
     * 3133 — The plan has the feed or the invitation, so the event needs a date and a time zone. Refused
     * when a host creates an event on such a plan without one, and when a lite event without a date
     * upgrades to one without sending {@code details}. Any other plan needs neither.
```

`Event` 125-126

```java
     * such as upcoming-events feeds. Null on a lite event (a plan without {@code posts}) whose
     * host has not given one; every plan that takes guests has one before it is paid for.
```

```java
     * such as upcoming-events feeds. Null on an event with neither the feed nor the invitation whose
     * host has not given one; any other has one before it is paid for.
```

`EventOrder` 267

```java
     * The date and place an upgrade to a plan that takes guests brings to an event that had none.
```

```java
     * The date and place an upgrade to a plan that needs a date brings to an event that had none.
```

`BillingService` 546

```java
        // A lite event without a date moving to a plan that takes guests: checkout kept the date and
```

```java
        // A lite event without a date moving to a plan that needs one: checkout kept the date and
```

- [ ] **Step 4: Run them, see them pass**

`git grep -n "forTakesGuests" -- src` must print nothing. Then:

```bash
./gradlew test --tests "event_social_media.service.event.EventCapabilitiesTest" \
  --tests "event_social_media.service.event.LiteEventScheduleTest" \
  --tests "event_social_media.controller.event.LiteEventCreateControllerTest" \
  --tests "event_social_media.service.billing.LiteEventCheckoutDetailsTest" \
  --tests "event_social_media.service.billing.CheckoutServiceTest" \
  --tests "event_social_media.service.billing.ModuleUnlockCheckoutServiceTest" \
  --tests "event_social_media.service.collaboration.CollaborationPreviewServiceTest" \
  --tests "event_social_media.config.JsonNullInclusionTest"
```

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/dto/platform/PlanRequirementsDto.java \
  src/main/java/event_social_media/service/platform/ModuleAvailabilityService.java \
  src/main/java/event_social_media/service/billing/CheckoutService.java \
  src/main/java/event_social_media/service/billing/BillingService.java \
  src/main/java/event_social_media/service/collaboration/CollaborationPreviewService.java \
  src/main/java/event_social_media/service/event/EventService.java \
  src/main/java/event_social_media/dto/event/EventDetailsDto.java \
  src/main/java/event_social_media/dto/event/EventRequestDto.java \
  src/main/java/event_social_media/dto/billing/UpgradeCheckoutRequestDto.java \
  src/main/java/event_social_media/exception/ErrorCode.java \
  src/main/java/event_social_media/model/event/Event.java \
  src/main/java/event_social_media/model/billing/EventOrder.java \
  src/test/java/event_social_media/service/event/EventCapabilitiesTest.java \
  src/test/java/event_social_media/service/event/LiteEventScheduleTest.java \
  src/test/java/event_social_media/service/billing/LiteEventCheckoutDetailsTest.java \
  src/test/java/event_social_media/service/collaboration/CollaborationPreviewServiceTest.java \
  src/test/java/event_social_media/config/JsonNullInclusionTest.java
git commit -m "Ask for the date before an invitation is paid for

A plan with the invitation and no Posts was sold from a title alone, for any
length, and its date could turn out to be after the end. It needs a date now,
at creation, at checkout and on an upgrade. The place stays with Posts.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task C5: The event's own plan in its billing details

Needs B7 for the last two assertions of the test.

**Files:**
- Modify: `J/service/platform/PlanTierService.java:289`, `J/service/billing/EventBillingQueryService.java:18, 40, 89`,
  `J/dto/billing/EventBillingResponseDto.java:3, 37, 47`, `J/dto/platform/PlanTierResponseDto.java:68-70, 86-88`
- Test: `T/service/billing/EventBillingQueryServiceTest.java`

`toPublicDtos` already fills the live options, `moduleConfigs` and the campaign, and `applyPaidModules` the add-ons: the same two calls
`findPurchasableForEventType` makes, a few small queries on every billing read. Only `CheckoutController` uses `EventBillingQueryService`, so
there is no cycle. On a gift event `plan` shows the plan's catalog price; what somebody else paid stays hidden as today.

- [ ] **Step 1: Write the failing test**

`EventBillingQueryServiceTest`: new imports

```java
import event_social_media.dto.platform.PlanTierResponseDto;
import event_social_media.model.platform.PaidService;
import event_social_media.model.platform.PlanTier;
import event_social_media.repository.platform.PlanTierRepository;
```

`import java.util.Set;` after `import java.util.List;`, a field after `eventRepository`:

```java
    @Autowired
    private PlanTierRepository planTierRepository;
```

and after `theDurationTheEventIsOnIsReported` (line 147):

```java

    /** The public list leaves out a plan taken off sale, so its events' hosts get it here, in the same shape. */
    @Test
    void theEventsOwnPlanIsSentAsThePublicListWould_evenOffSale() {
        Event event = fixtures.newEventHostedBy(fixtures.newUser());
        PlanTier plan = event.getPlanTier();
        fixtures.setPlanModules(plan.getId(), Set.of("posts", "gallery"));
        PaidService wishbook = fixtures.newModuleUnlock("wishbook", 500);
        PlanCoverageOption retired = fixtures.addInitialOption(plan, 6, 5900L);
        retired.setActive(false);
        plan.setIsPublic(false);
        plan.setIsAssignable(false);
        planTierRepository.saveAndFlush(plan);

        PlanTierResponseDto sent = service.forEvent(event.getId()).plan();

        assertEquals(plan.getCode(), sent.getCode());
        assertEquals(false, sent.getIsPublic());
        assertTrue(sent.getInitialOptions().stream().anyMatch(o -> o.id().equals(event.getCoverageOption().getId())));
        assertTrue(sent.getInitialOptions().stream().noneMatch(o -> o.id().equals(retired.getId())), "live options only");
        assertTrue(sent.getModuleConfigs().containsKey("gallery"));
        assertTrue(sent.getPaidModules().stream().anyMatch(s -> wishbook.getCode().equals(s.getCode())));
        assertTrue(sent.getRequirements().takesGuests());
        assertNull(sent.getProblems(), "for admins only");
        assertNull(sent.getPaidEventCount(), "for admins only");
    }
```

- [ ] **Step 2: Run it, see it fail**

`./gradlew test --tests "event_social_media.service.billing.EventBillingQueryServiceTest"`
Expected: compilation fails, `cannot find symbol: method plan()`.

- [ ] **Step 3: Write the code**

`PlanTierService`, after `findPurchasableForEventTypes` (line 289):

```java

    /** One plan in the public shape, on sale or not: for the host of an event that is on it. */
    @Transactional(readOnly = true)
    public PlanTierResponseDto publicView(PlanTier plan) {
        List<PlanTierResponseDto> plans = toPublicDtos(List.of(plan));
        paidServiceCatalogService.applyPaidModules(plans, paidServiceCatalogService.findPublicCatalog());
        return plans.get(0);
    }
```

`EventBillingQueryService`: import `event_social_media.service.platform.PlanTierService` after line 18; after line 40,
`    private final GiftOrderVisibility giftOrderVisibility;`:

```java
    private final PlanTierService planTierService;
```

Line 89, old and new:

```java
                event.getStorageTrimDueAt());
```

```java
                event.getStorageTrimDueAt(),
                planTierService.publicView(event.getPlanTier()));
```

`EventBillingResponseDto`: import `event_social_media.dto.platform.PlanTierResponseDto` before line 3. Javadoc (37), old and new:

```java
 *                         holds. Null when nothing is scheduled (withdrawal compliance spec §4.7).
```

```java
 *                         holds. Null when nothing is scheduled (withdrawal compliance spec §4.7).
 * @param plan the event's own plan as the public catalog would show it, sent whether or not it is still on
 *             sale: the catalog leaves out a hidden or archived plan, and an unpaid event can still be paid
 *             for on it
```

Line 47, old and new:

```java
                                      OffsetDateTime storageTrimDueAt) {
```

```java
                                      OffsetDateTime storageTrimDueAt,
                                      PlanTierResponseDto plan) {
```

`PlanTierResponseDto`, `moduleConfigs` (68-70), old and new:

```java
     * Populated on the public catalog ({@code GET /api/config}, {@code GET /api/plan-tiers}); null
     * on the admin endpoints, which serve the same rows at
     * {@code /api/admin/plan-tiers/{id}/modules}.
```

```java
     * Populated on the public catalog ({@code GET /api/config}, {@code GET /api/plan-tiers}) and an
     * event's billing details; null on the admin endpoints, which serve the same rows at
     * {@code /api/admin/plan-tiers/{id}/modules}.
```

`paidModules` (86-88), old and new:

```java
     * Always empty for ACCOUNT-scope plans. Populated on {@code GET /api/config} and
     * {@code GET /api/plan-tiers}, where {@code moduleKeys} and the public paid-service catalog are
     * both in scope to cross-reference; null elsewhere (e.g. the admin catalog endpoints).
```

```java
     * Always empty for ACCOUNT-scope plans. Populated on {@code GET /api/config},
     * {@code GET /api/plan-tiers} and an event's billing details, where {@code moduleKeys} and the public
     * paid-service catalog are both in scope to cross-reference; null elsewhere (e.g. the admin catalog
     * endpoints).
```

- [ ] **Step 4: Run it, see it pass**

```bash
./gradlew test --tests "event_social_media.service.billing.EventBillingQueryServiceTest" \
  --tests "event_social_media.service.platform.PlanTierServiceTest" --tests "event_social_media.controller.billing.*"
```

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/service/platform/PlanTierService.java \
  src/main/java/event_social_media/service/billing/EventBillingQueryService.java \
  src/main/java/event_social_media/dto/billing/EventBillingResponseDto.java \
  src/main/java/event_social_media/dto/platform/PlanTierResponseDto.java \
  src/test/java/event_social_media/service/billing/EventBillingQueryServiceTest.java
git commit -m "Send the event's own plan with its billing details

The public list leaves out a hidden or archived plan, so its events lost
their price, Pay button and add-ons page.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task C6: The gift account on an invitation without guests

Needs C1 (the `ownPlan` helper in `PublicFeedControllerTest`).

**Files:**
- Create: `J/dto/event/PublicGiftAccountDto.java`
- Modify: `J/service/event/FeedLayoutRules.java:165`, `J/service/event/PublicFeedService.java:3-50`,
  `J/dto/event/PublicFeedDto.java:10-27`
- Javadoc only: `J/service/event/EventGiftAccountService.java:38-43`, `J/controller/event/EventGiftAccountController.java:25-28`,
  `J/dto/event/EventGiftAccountResponseDto.java:12-14`
- Test: `T/service/event/FeedLayoutRulesTest.java`, `T/controller/event/PublicFeedControllerTest.java`

**The IBAN must never be logged.** `PublicGiftAccountDto` is a class with getters, not a record: a record prints its values, and so would
`PublicFeedDto`, which holds it. No new log line mentions the account.

The checks run before the one query, so every other public page costs what it costs today. No statement test covers this route
(`GuestPageLoadStatementsTest` doesn't call it). The route sets no cache headers of its own, so Spring Security's `no-store` applies; the test
holds that.

- [ ] **Step 1: Write the failing tests**

`FeedLayoutRulesTest`, after `withoutMembersOnly_dropsThem` (line 233):

```java

    private static Map<String, Object> page(Map<String, Object> block) {
        return Map.of("themeId", "wall", "sections", List.of(section("feedCover"), block));
    }

    /** Decides whether a visitor with no account is sent the gift account. */
    @Test
    void showsModule_onlyForAShownBlockOfThatModule() {
        Map<String, Object> hidden = module("wishlist");
        hidden.put("visible", false);
        Map<String, Object> hiddenByTheme = module("wishlist");
        hiddenByTheme.put("hiddenByTheme", true);
        Map<String, Object> membersOnly = module("wishlist");
        membersOnly.put("membersOnly", true);

        assertThat(FeedLayoutRules.showsModule(page(module("wishlist")), "wishlist")).isTrue();
        assertThat(FeedLayoutRules.showsModule(page(hidden), "wishlist")).isFalse();
        assertThat(FeedLayoutRules.showsModule(page(hiddenByTheme), "wishlist")).isFalse();
        assertThat(FeedLayoutRules.showsModule(FeedLayoutRules.withoutMembersOnly(page(membersOnly)), "wishlist")).isFalse();
        assertThat(FeedLayoutRules.showsModule(page(module("playlist")), "wishlist")).isFalse();
        assertThat(FeedLayoutRules.showsModule(FeedLayoutRules.defaultDocument(), "wishlist")).isFalse();
    }
```

`PublicFeedControllerTest`: new imports

```java
import event_social_media.dto.event.EventGiftAccountRequestDto;
import event_social_media.dto.event.PublicGiftAccountDto;
import event_social_media.service.event.EventGiftAccountService;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.test.web.servlet.ResultActions;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
```

`@ExtendWith(OutputCaptureExtension.class)` on the class, under `@AutoConfigureMockMvc` (line 52). A constant and a field:

```java
    /** A structurally valid German IBAN from the ECB's own test set. */
    private static final String IBAN = "DE89370400440532013000";

    @Autowired private EventGiftAccountService giftAccountService;
```

First line of `cleanUp()`:

```java
        jdbc.update("delete from event_gift_accounts where event_id = ?", event.getId());
```

Before `// ---- The host's own feed photos (KAN-262)`:

```java
    // ---- The gift account, on an invitation without guests (2026-12-29)

    private void setGiftAccount() {
        EventGiftAccountRequestDto dto = new EventGiftAccountRequestDto();
        dto.setIban(IBAN);
        dto.setAccountHolder("Anna Schmidt");
        dto.setBankName("Deutsche Bank");
        dto.setNote("Towards the honeymoon");
        giftAccountService.upsert(event.getId(), dto, host.getId());
    }

    private void saveWithGiftBlock(boolean visible) throws Exception {
        Map<String, Object> wishlist = section("feedModule");
        wishlist.put("id", "m-wishlist");
        wishlist.put("visible", visible);
        wishlist.put("data", Map.of("module", "wishlist"));
        saveAsHost(wallDocument(section("feedCover"), wishlist));
    }

    private ResultActions readFeed() throws Exception {
        return mockMvc.perform(guest(get("/api/public/feed/" + joinToken()))).andExpect(status().isOk());
    }

    private void assertNoGiftAccountIsSent() throws Exception {
        String body = readFeed().andExpect(jsonPath("$.giftAccount").doesNotExist())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertThat(body).doesNotContain(IBAN);
    }

    @Test
    void theGiftAccount_isSentOnAnInvitationWithoutPosts_andNeverLoggedNorCached(CapturedOutput output) throws Exception {
        setGiftAccount();
        ownPlan(null, "save_my_date", "wishlist");
        saveWithGiftBlock(true);

        readFeed()
                .andExpect(header().string("Cache-Control", containsString("no-store")))
                .andExpect(jsonPath("$.giftAccount.accountHolder").value("Anna Schmidt"))
                .andExpect(jsonPath("$.giftAccount.iban").value(IBAN))
                .andExpect(jsonPath("$.giftAccount.bankName").value("Deutsche Bank"))
                .andExpect(jsonPath("$.giftAccount.note").value("Towards the honeymoon"))
                // Those four and nothing else: no ids, no dates.
                .andExpect(jsonPath("$.giftAccount.length()").value(4));

        assertThat(output.getAll()).doesNotContain(IBAN);
        assertThat(new PublicGiftAccountDto("Anna Schmidt", IBAN, "Deutsche Bank", null).toString()).doesNotContain(IBAN);
    }

    @Test
    void theGiftAccount_isNotSent_whileItsBlockIsHidden() throws Exception {
        setGiftAccount();
        ownPlan(null, "save_my_date", "wishlist");
        saveWithGiftBlock(false);

        assertNoGiftAccountIsSent();
    }

    @Test
    void theGiftAccount_isNotSent_withNoSuchBlockOnThePage() throws Exception {
        setGiftAccount();
        ownPlan(null, "save_my_date", "wishlist");
        saveAsHost(wallDocument(section("feedCover")));

        assertNoGiftAccountIsSent();
    }

    @Test
    void theGiftAccount_isNotSent_withNothingSaved() throws Exception {
        setGiftAccount();
        ownPlan(null, "save_my_date", "wishlist");

        assertNoGiftAccountIsSent();
    }

    @Test
    void theGiftAccount_isNotSent_onAPlanWithPosts() throws Exception {
        setGiftAccount();
        ownPlan(null, "posts", "save_my_date", "wishlist");
        saveWithGiftBlock(true);

        assertNoGiftAccountIsSent();
    }

    @Test
    void theGiftAccount_isNotSent_withPostsFromAGrant() throws Exception {
        setGiftAccount();
        ownPlan(null, "save_my_date", "wishlist");
        saveWithGiftBlock(true);
        adminEventService.grantModule(event.getId(), "posts", "Testing the gift account",
                new AdminActor(fixtures.newAdmin().getId(), "203.0.113.7"));

        assertNoGiftAccountIsSent();
    }

    @Test
    void theGiftAccount_isNotSent_withoutItsModule() throws Exception {
        setGiftAccount();
        ownPlan(null, "save_my_date");
        saveWithGiftBlock(true);

        assertNoGiftAccountIsSent();
    }

    @Test
    void theGiftAccount_isNull_whileTheHostHasGivenNone() throws Exception {
        ownPlan(null, "save_my_date", "wishlist");
        saveWithGiftBlock(true);

        assertNoGiftAccountIsSent();
    }

```

`EventGiftAccountTest.aNonMemberCannotReadIt` (197-206) stays: the members' route doesn't change.

- [ ] **Step 2: Run them, see them fail**

`./gradlew test --tests "event_social_media.service.event.FeedLayoutRulesTest"`
Expected: compilation fails, `cannot find symbol: method showsModule(...)` and `class PublicGiftAccountDto`.

- [ ] **Step 3: Write the code**

`J/dto/event/PublicGiftAccountDto.java`:

```java
package event_social_media.dto.event;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * Where to send a gift, as the public invitation of an event without guests shows it: what a guest copies
 * and nothing else. A class and not a record on purpose: a record prints its values, and the IBAN must
 * never reach a log.
 */
@Getter
@RequiredArgsConstructor
public class PublicGiftAccountDto {

    private final String accountHolder;
    private final String iban;
    private final String bankName;
    private final String note;
}
```

`FeedLayoutRules`, after `shows` (line 165):

```java

    /** Whether this module's block is on the page, hidden neither by the host nor by the theme. */
    public static boolean showsModule(Map<String, Object> document, String moduleKey) {
        return sections(document).stream().anyMatch(s -> MODULE_TYPE.equals(String.valueOf(s.get("type")))
                && !Boolean.FALSE.equals(s.get("visible"))
                && !Boolean.TRUE.equals(s.get("hiddenByTheme"))
                && s.get("data") instanceof Map<?, ?> data && moduleKey.equals(data.get("module")));
    }
```

`PublicFeedDto` javadoc (11-12 and 23), old:

```java
 * The event's feed as a guest with no account sees it from the join link (customizable feed, KAN-243): the
 * invitation blocks only. No posts, stories, members or counts, and no ids.
```

new:

```java
 * The event's feed as a guest with no account sees it from the join link (customizable feed, KAN-243): the
 * invitation blocks only. No posts, stories, members or counts, and no ids. The IBAN in {@code giftAccount}
 * must never be logged.
```

old:

```java
 * @param createdAt   when the event was made: the page draws the ready invitation on new events only
 */
```

new:

```java
 * @param createdAt   when the event was made: the page draws the ready invitation on new events only
 * @param giftAccount where to send a gift: only on an event with the invitation and no Posts, while its Gift
 *                    account block is shown. Null otherwise
 */
```

old (27) and new:

```java
                            boolean rsvpOpen, List<String> modules, OffsetDateTime createdAt) {
```

```java
                            boolean rsvpOpen, List<String> modules, OffsetDateTime createdAt,
                            PublicGiftAccountDto giftAccount) {
```

`PublicFeedService`: new imports

```java
import event_social_media.dto.event.PublicGiftAccountDto;
import event_social_media.repository.event.EventGiftAccountRepository;
import java.util.UUID;
```

after line 30, `    private final InvitationFormatValidator validator;`:

```java
    private final EventGiftAccountRepository giftAccountRepository;
```

Old (46-50):

```java
        return new PublicFeedDto(layout.orElse(null), eventLink.eventData(event, open), description, event.getEndAt(),
                themeService.themeOf(event), imageUrls, states.isAvailable(ModuleKey.RSVP.getKey()), modules,
                event.getCreatedAt());
    }
}
```

new:

```java
        return new PublicFeedDto(layout.orElse(null), eventLink.eventData(event, open), description, event.getEndAt(),
                themeService.themeOf(event), imageUrls, states.isAvailable(ModuleKey.RSVP.getKey()), modules,
                event.getCreatedAt(), giftAccount(event.getId(), open, states));
    }

    /**
     * The gift account, where nobody can join to see it: an invitation on an event without Posts, while its
     * Gift account block is shown (owner, 2026-12-29). With Posts only members read it, from
     * {@link EventGiftAccountService}. The account is read last, so other pages cost no query. Never log it.
     */
    private PublicGiftAccountDto giftAccount(UUID eventId, Map<String, Object> open,
                                             ModuleAvailabilityService.EventModuleStates states) {
        if (states.isPaidFor(ModuleKey.POSTS)
                || !states.isAvailable(ModuleKey.SAVE_MY_DATE.getKey())
                || !states.isAvailable(ModuleKey.WISHLIST.getKey())
                || !FeedLayoutRules.showsModule(open, ModuleKey.WISHLIST.getKey())) {
            return null;
        }
        return giftAccountRepository.findByEvent_Id(eventId)
                .map(account -> new PublicGiftAccountDto(account.getAccountHolder(), account.getIban(),
                        account.getBankName(), account.getNote()))
                .orElse(null);
    }
}
```

`EventGiftAccountService` javadoc (38-43), old:

```java
 *   <li><b>Members only.</b> {@link #find} requires membership. A payment destination handed to
 *       whoever scans the QR code on a poster is a payment destination handed to strangers, and the
 *       host has no way to tell afterwards that it happened.</li>
 *   <li><b>Never on the event.</b> This is a separate resource with a separate call, deliberately
 *       absent from {@code EventDetailResponseDto}. Anonymous callers reach that endpoint, so the
 *       IBAN must not be reachable from anything they can load.</li>
```

new:

```java
 *   <li><b>Members only.</b> {@link #find} requires membership. A payment destination handed to
 *       whoever scans the QR code on a poster is a payment destination handed to strangers, and the
 *       host has no way to tell afterwards that it happened. The one exception is the owner's
 *       (2026-12-29): an event with the invitation and no Posts has no members, so
 *       {@link PublicFeedService} sends the account to whoever opens the invitation while its host shows
 *       the Gift account block.</li>
 *   <li><b>Never on the event.</b> This is a separate resource with a separate call, deliberately
 *       absent from {@code EventDetailResponseDto}. Anonymous callers reach that endpoint for every
 *       event, so the IBAN must not be in it.</li>
```

`EventGiftAccountController` javadoc (27-28), old and new:

```java
 * there may carry a payment destination. Here, every method resolves the caller and the service
 * checks their membership.
```

```java
 * there may carry a payment destination. Here, every method resolves the caller and the service
 * checks their membership. An invitation without guests sends it in its public answer instead (see
 * {@code PublicFeedService}).
```

`EventGiftAccountResponseDto` javadoc (13-14), old and new:

```java
 * that safe is the route, not the shape: this is served only to members, and it is deliberately
 * absent from the event detail response that anonymous QR scanners receive.
```

```java
 * that safe is the route, not the shape: this is served only to members, and it is deliberately
 * absent from the event detail response that anonymous QR scanners receive. See
 * {@link PublicGiftAccountDto} for the one public case.
```

- [ ] **Step 4: Run them, see them pass**

```bash
./gradlew test --tests "event_social_media.service.event.FeedLayoutRulesTest" \
  --tests "event_social_media.controller.event.PublicFeedControllerTest" \
  --tests "event_social_media.service.event.EventGiftAccountTest"
```

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/dto/event/PublicGiftAccountDto.java \
  src/main/java/event_social_media/dto/event/PublicFeedDto.java \
  src/main/java/event_social_media/dto/event/EventGiftAccountResponseDto.java \
  src/main/java/event_social_media/service/event/PublicFeedService.java \
  src/main/java/event_social_media/service/event/FeedLayoutRules.java \
  src/main/java/event_social_media/service/event/EventGiftAccountService.java \
  src/main/java/event_social_media/controller/event/EventGiftAccountController.java \
  src/test/java/event_social_media/service/event/FeedLayoutRulesTest.java \
  src/test/java/event_social_media/controller/event/PublicFeedControllerTest.java
git commit -m "Show the gift account on an invitation without guests

Nobody joins such an event, so nobody could see where to send a gift. Its
public answer carries the account while the host shows the block. With Posts
it stays for members only.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task C8: The event's plan by name

Approved by the owner on 2026-12-29. Needs no other task.

A hidden or archived plan isn't in `/api/config`, so the host's screens show its code. The usage answer now carries the name, whatever the
plan's visibility. The demo's answer and the admin's plan change use the same DTO, so they get it too.

The only thing to fill in: `<DATE>` = `<the date of the commit, YYYY-MM-DD>`. Step 4 ends with the command that writes it.

**Files:**
- Modify: `J/service/platform/EventUsage.java:11, 25`, `J/service/platform/UsageService.java:113, 157`,
  `J/dto/platform/EventUsageResponseDto.java:17-18`, `J/mapper/platform/UsageMapper.java:18`
- Docs: `docs/CHANGELOG.md:8`, `docs/frontend-api-types.ts:446`, `docs/fe-guides/billing-fe-guide.md:317-318, 894`
- Test: `T/controller/platform/UsageControllerSecurityTest.java`; the new record field also in
  `T/service/notification/rules/EventAutoDeletionWarningRuleTest.java:40`, `EventLifecycleRuleTest.java:46, 157` and
  `NotificationRuleTest.java:53, 142` of the same folder

- [ ] **Step 1: Write the failing test**

`UsageControllerSecurityTest`: new imports

```java
import event_social_media.model.platform.PlanTier;
import event_social_media.repository.platform.PlanTierRepository;
```

a field after `mediaRepository` (line 58):

```java
    @Autowired
    private PlanTierRepository planTierRepository;
```

and, after `eventUsage_asHost_returnsUsageAgainstTheEventTier` (line 97):

```java

    /** A hidden or archived plan isn't in the catalog, so the app can't find its name there. */
    @Test
    void eventUsage_namesThePlan_alsoWhenItIsNotOnSale() throws Exception {
        PlanTier plan = fixtures.defaultPlan(PlanScope.EVENT);
        plan.setName("Last year's offer");
        plan.setIsPublic(false);
        plan.setIsAssignable(false);
        planTierRepository.saveAndFlush(plan);

        mockMvc.perform(get("/api/events/{id}/usage", event.getId())
                        .with(authentication(userToken(hostUser.getId()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.planTier").value(plan.getCode()))
                .andExpect(jsonPath("$.planTierName").value("Last year's offer"));
    }
```

- [ ] **Step 2: Run it, see it fail**

`./gradlew test --tests "event_social_media.controller.platform.UsageControllerSecurityTest"`
Expected: the new test fails, `No value at JSON path "$.planTierName"`.

- [ ] **Step 3: Write the code**

`EventUsage`, old (11) and new:

```java
 * @param planStorageBytes the plan's own storage ceiling, before any purchased extra
```

```java
 * @param planName         the plan's name as hosts read it: the catalog has none for a plan that isn't on sale
 * @param planStorageBytes the plan's own storage ceiling, before any purchased extra
```

old (25) and new:

```java
        String planCode,
```

```java
        String planCode,
        String planName,
```

`UsageService.forEvent`, old (113-114) and new:

```java
                plan.getCode(),
                plan.getStorageBytes(),
                extraStorageBytes(event),
```

```java
                plan.getCode(),
                plan.getName(),
                plan.getStorageBytes(),
                extraStorageBytes(event),
```

`UsageService.forEvents`, old (157-158) and new:

```java
                            plan.getCode(),
                            plan.getStorageBytes(),
```

```java
                            plan.getCode(),
                            plan.getName(),
                            plan.getStorageBytes(),
```

`EventUsageResponseDto`, old (17-18) and new:

```java
    /** The event's own plan code, which grants the storage and member limits below. */
    private String planTier;
```

```java
    /** The event's own plan code, which grants the storage and member limits below. */
    private String planTier;

    /** That plan's name, on sale or not: the public catalog leaves out hidden and archived plans. */
    private String planTierName;
```

`UsageMapper`, old (18) and new:

```java
    @Mapping(target = "planTier", source = "planCode")
```

```java
    @Mapping(target = "planTier", source = "planCode")
    @Mapping(target = "planTierName", source = "planName")
```

The five `new EventUsage(` in the tests: `EventAutoDeletionWarningRuleTest` (40) and `EventLifecycleRuleTest` (46, 157), old and new:

```java
                EVENT_ID, EVENT_PLAN.code(), EVENT_PLAN.storageBytes(), 0L, EVENT_PLAN.maxMembers(),
```

```java
                EVENT_ID, EVENT_PLAN.code(), EVENT_PLAN.name(), EVENT_PLAN.storageBytes(), 0L, EVENT_PLAN.maxMembers(),
```

`NotificationRuleTest` (53, 142), old and new:

```java
                EVENT_ID, FREE_EVENT_PLAN.code(), FREE_EVENT_PLAN.storageBytes(), 0L, FREE_EVENT_PLAN.maxMembers(),
```

```java
                EVENT_ID, FREE_EVENT_PLAN.code(), FREE_EVENT_PLAN.name(), FREE_EVENT_PLAN.storageBytes(), 0L,
                FREE_EVENT_PLAN.maxMembers(),
```

- [ ] **Step 4: Docs**

`docs/CHANGELOG.md`, after line 8 (the blank line under the first `---`), above the newest entry:

```markdown
## <DATE> — The plan's name in an event's usage

- **`GET /api/events/{id}/usage`** gains `planTierName`, the name of the event's plan, on sale or not. `/api/config` leaves
  out hidden and archived plans, so the app had only their code to show. The demo's `usage` has it too.
- **Frontend:** show it when `planTier` isn't in the catalog. No migration.

```

`docs/frontend-api-types.ts`, `EventUsageResponseDto`, old (446-447) and new:

```ts
  planTier: string;
  storageBytes: number;
```

```ts
  planTier: string;
  /** The plan's name, on sale or not. GET /api/config leaves out hidden and archived plans. Added <DATE>. */
  planTierName: string;
  storageBytes: number;
```

`docs/fe-guides/billing-fe-guide.md`, old (317-318) and new:

```markdown
`GET /api/events/{id}/usage` returns `planTier` as a plain string for the same reason. The wire
value never changed; only the declared type widened.
```

```markdown
`GET /api/events/{id}/usage` returns `planTier` as a plain string for the same reason. The wire
value never changed; only the declared type widened. Since <DATE> it also returns `planTierName`: use it when the
event's plan isn't in `planTiers`, because it is hidden or archived.
```

old (894) and new:

```markdown
  "planTier": "BASIC",
  "storageBytes": 1900000000,
```

```markdown
  "planTier": "BASIC",
  "planTierName": "Basic",
  "storageBytes": 1900000000,
```

Then write the date. The second command must print nothing:

```bash
sed -i "s/<DATE>/$(date +%F)/g" docs/CHANGELOG.md docs/frontend-api-types.ts docs/fe-guides/billing-fe-guide.md
git grep -n "<DATE>"
```

- [ ] **Step 5: Run them, see them pass**

```bash
./gradlew test --tests "event_social_media.controller.platform.UsageControllerSecurityTest" \
  --tests "event_social_media.controller.platform.PlanAssignmentAdminControllerTest" \
  --tests "event_social_media.service.notification.rules.*" \
  --tests "event_social_media.service.platform.GuestLimitsTest" \
  --tests "event_social_media.service.demo.*"
```

- [ ] **Step 6: Commit**

```bash
git add src/main/java/event_social_media/service/platform/EventUsage.java \
  src/main/java/event_social_media/service/platform/UsageService.java \
  src/main/java/event_social_media/dto/platform/EventUsageResponseDto.java \
  src/main/java/event_social_media/mapper/platform/UsageMapper.java \
  src/test/java/event_social_media/controller/platform/UsageControllerSecurityTest.java \
  src/test/java/event_social_media/service/notification/rules/EventAutoDeletionWarningRuleTest.java \
  src/test/java/event_social_media/service/notification/rules/EventLifecycleRuleTest.java \
  src/test/java/event_social_media/service/notification/rules/NotificationRuleTest.java \
  docs/CHANGELOG.md docs/frontend-api-types.ts docs/fe-guides/billing-fe-guide.md
git commit -m "Send the plan's name with an event's usage

The catalog leaves out hidden and archived plans, so their events could only
show the plan's code.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task C9: Legal pages

The owner approved these exact words on 2026-12-29, and that nobody accepts again. Must be merged with or before C6, on the release day: from C6 on, anyone who opens such an
invitation sees the gift account, and the legal pages say only members do.

It follows commit `abff99c7` (`git show abff99c7`). A published version is never edited: the texts go into a new folder, named by its date, and the
version in force moves to it. The required Terms version (`app.legal.terms.required-version`) stays, so nobody is asked to accept again.

The only thing to fill in: `<DATE>` = `<the date of the commit, YYYY-MM-DD>`. Set it once in the shell; every command below uses it:

```bash
D=<DATE>
OLD=2026-12-14
grep -n "currentVersion = \"$OLD\"" src/main/java/event_social_media/config/LegalProperties.java
```

The `grep` must print line 108. If it prints nothing, a newer version came first: set `OLD` to that one, and write it for `2026-12-14` in the changelog
entry and the commit message.

**Files:**
- Create: `src/main/resources/legal/<DATE>/{en,el}/` with `contact.md`, `cookie-policy.md`, `model-withdrawal-form.md`, `privacy-policy.md`,
  `terms-of-use.md` and `withdrawal-information.md`
- Modify: `J/config/LegalProperties.java:108`, `src/main/resources/application.properties:421`, `docs/CHANGELOG.md:8`
- Test: `T/service/legal/LegalDocumentServiceTest.java`, and the version in the 29 files of step 1

- [ ] **Step 1: Write the failing test**

`LegalDocumentServiceTest`, after `thePoliciesDescribeTheTikTokPixel` (line 145):

```java

    @Test
    void thePoliciesSayWhoSeesTheGiftAccount() {
        assertThat(service.current("privacy", "en").markdown())
                .contains("IBAN and note, which members can see. If the StoryWall does not include posts, anyone who "
                        + "opens the invitation can see them. We never use the IBAN for any transaction.");
        assertThat(service.current("privacy", "el").markdown())
                .contains("IBAN και σημείωση, που τα βλέπουν τα μέλη. Αν το StoryWall δεν περιλαμβάνει δημοσιεύσεις, "
                        + "τα βλέπει όποιος ανοίγει την πρόσκληση. Δεν χρησιμοποιούμε το IBAN για καμία συναλλαγή.");
        assertThat(service.current("terms", "en").markdown())
                .contains("Members can see these details. If the StoryWall does not include posts, anyone who opens "
                        + "the invitation can see them.");
        assertThat(service.current("terms", "el").markdown())
                .contains("Τα στοιχεία είναι ορατά στα μέλη. Αν το StoryWall δεν περιλαμβάνει δημοσιεύσεις, είναι ορατά "
                        + "σε όποιον ανοίγει την πρόσκληση.");
    }
```

The tests that name the version in force, 29 files. `OrderAdMatchCleanupJobTest` has the same day as a moment in time and stays:

```bash
git grep -l "$OLD" -- src/test | grep -v OrderAdMatchCleanupJobTest | xargs sed -i "s/$OLD/$D/g"
git diff --stat -- src/test
```

Expected: `29 files changed`, one or a few lines each.

- [ ] **Step 2: Run it, see it fail**

```bash
./gradlew test --tests "event_social_media.service.legal.LegalDocumentServiceTest" \
  --tests "event_social_media.controller.legal.LegalControllerTest" \
  --tests "event_social_media.service.user.TermsAcceptanceServiceTest"
```

Expected: `thePoliciesSayWhoSeesTheGiftAccount` fails on the English privacy policy, and
`theConfiguredVersionHasEveryPageInBothLanguagesWithNothingLeftToFill` with `but was: "2026-12-14"`; the tests of the other two classes that name the
version fail too.

- [ ] **Step 3: The new version**

```bash
cp -r src/main/resources/legal/$OLD src/main/resources/legal/$D
sed -i "s/$OLD/$D/" src/main/java/event_social_media/config/LegalProperties.java src/main/resources/application.properties
```

In the new folder only, one sentence in each of four files. Old and new:

`en/privacy-policy.md`, line 111:

```markdown
The main Host can publish a bank name, account holder, IBAN and note, which members can see. We never use the IBAN for any transaction.
```

```markdown
The main Host can publish a bank name, account holder, IBAN and note, which members can see. If the StoryWall does not include posts, anyone who opens the invitation can see them. We never use the IBAN for any transaction.
```

`el/privacy-policy.md`, line 111:

```markdown
Ο κύριος Host μπορεί να δημοσιεύσει όνομα τράπεζας, δικαιούχο, IBAN και σημείωση, που τα βλέπουν τα μέλη. Δεν χρησιμοποιούμε το IBAN για καμία συναλλαγή.
```

```markdown
Ο κύριος Host μπορεί να δημοσιεύσει όνομα τράπεζας, δικαιούχο, IBAN και σημείωση, που τα βλέπουν τα μέλη. Αν το StoryWall δεν περιλαμβάνει δημοσιεύσεις, τα βλέπει όποιος ανοίγει την πρόσκληση. Δεν χρησιμοποιούμε το IBAN για καμία συναλλαγή.
```

`en/terms-of-use.md`, in line 186:

```markdown
Members can see these details.
```

```markdown
Members can see these details. If the StoryWall does not include posts, anyone who opens the invitation can see them.
```

`el/terms-of-use.md`, in line 186:

```markdown
Τα στοιχεία είναι ορατά στα μέλη.
```

```markdown
Τα στοιχεία είναι ορατά στα μέλη. Αν το StoryWall δεν περιλαμβάνει δημοσιεύσεις, είναι ορατά σε όποιον ανοίγει την πρόσκληση.
```

Then compare the two folders. Four files must differ, by one line each:

```bash
diff -r src/main/resources/legal/$OLD src/main/resources/legal/$D
```

- [ ] **Step 4: `docs/CHANGELOG.md`**

After line 8 (the blank line under the first `---`), above the newest entry:

```markdown
## <DATE> — Legal texts <DATE>: who sees the gift account

- **Legal:** `legal/<DATE>/` is a full copy of `2026-12-14`. One line changes in the Privacy Policy (§15) and one in the Terms
  of Use (§21), in EN and EL: without posts, anyone who opens the invitation can see the gift account. The other texts are
  unchanged. The owner approved every line.
- **Versions:** `app.legal.policies.current-version` is now `<DATE>`. The required Terms version doesn't change, so nobody is
  asked to accept again.
- **Deploy:** if `LEGAL_POLICIES_VERSION` is set in the environment, set it to `<DATE>`. This version goes live with
  `giftAccount` in `GET /api/public/feed/{joinToken}`, or before it.

```

Then write the date. The second command must print nothing:

```bash
sed -i "s/<DATE>/$D/g" docs/CHANGELOG.md
git grep -n "<DATE>"
```

- [ ] **Step 5: Run them, see them pass**

With Docker running, for the two Postgres tests:

```bash
DOCKER_HOST=npipe:////./pipe/dockerDesktopLinuxEngine ./gradlew test \
  --tests "event_social_media.config.LegalPropertiesTest" --tests "event_social_media.controller.legal.*" \
  --tests "event_social_media.controller.auth.*" --tests "event_social_media.controller.user.MeTermsAcceptanceTest" \
  --tests "event_social_media.controller.event.AdminEventProvisioningControllerTest" \
  --tests "event_social_media.controller.platform.PlanAssignmentAdminControllerTest" \
  --tests "event_social_media.migration.InvitationDraftPostgresTest" \
  --tests "event_social_media.security.TermsAcceptanceGateTest" --tests "event_social_media.service.auth.*" \
  --tests "event_social_media.service.legal.*" --tests "event_social_media.service.newsletter.NewsletterPostgresIntegrationTest" \
  --tests "event_social_media.service.user.*" --tests "event_social_media.service.vendor.VendorJoinTest"
```

- [ ] **Step 6: Commit**

```bash
git add src/main/resources/legal/$D src/main/resources/application.properties docs/CHANGELOG.md \
  src/main/java/event_social_media/config/LegalProperties.java \
  src/test/java/event_social_media/controller/auth/AuthControllerBusinessProfileSignupTest.java \
  src/test/java/event_social_media/controller/auth/AuthControllerClientAddressTest.java \
  src/test/java/event_social_media/controller/auth/AuthControllerEmailFlowTest.java \
  src/test/java/event_social_media/controller/auth/AuthControllerInviteRedemptionTest.java \
  src/test/java/event_social_media/controller/auth/AuthControllerNewAccountTest.java \
  src/test/java/event_social_media/controller/auth/AuthControllerOAuthLoginTest.java \
  src/test/java/event_social_media/controller/auth/AuthControllerRegisterRateLimitTest.java \
  src/test/java/event_social_media/controller/auth/AuthControllerSignupSourceTest.java \
  src/test/java/event_social_media/controller/auth/LoginFailureThrottleTest.java \
  src/test/java/event_social_media/controller/auth/PasswordByteLimitTest.java \
  src/test/java/event_social_media/controller/auth/PasswordResetPerAddressLimitTest.java \
  src/test/java/event_social_media/controller/auth/RegisterGuidelinesAcceptanceTest.java \
  src/test/java/event_social_media/controller/auth/RegisterTermsAcceptanceTest.java \
  src/test/java/event_social_media/controller/auth/ResendVerificationPerAddressLimitTest.java \
  src/test/java/event_social_media/controller/event/AdminEventProvisioningControllerTest.java \
  src/test/java/event_social_media/controller/legal/LegalControllerTest.java \
  src/test/java/event_social_media/controller/platform/PlanAssignmentAdminControllerTest.java \
  src/test/java/event_social_media/controller/user/MeTermsAcceptanceTest.java \
  src/test/java/event_social_media/migration/InvitationDraftPostgresTest.java \
  src/test/java/event_social_media/security/TermsAcceptanceGateTest.java \
  src/test/java/event_social_media/service/auth/AuthServiceLastActiveTest.java \
  src/test/java/event_social_media/service/auth/AuthServicePasswordHashingTest.java \
  src/test/java/event_social_media/service/auth/AuthServiceSessionRevocationTest.java \
  src/test/java/event_social_media/service/auth/OAuthServiceTest.java \
  src/test/java/event_social_media/service/legal/LegalDocumentServiceTest.java \
  src/test/java/event_social_media/service/newsletter/NewsletterPostgresIntegrationTest.java \
  src/test/java/event_social_media/service/user/EmailCaseInsensitivityTest.java \
  src/test/java/event_social_media/service/user/TermsAcceptanceServiceTest.java \
  src/test/java/event_social_media/service/vendor/VendorJoinTest.java
git commit -m "Legal texts: who sees the gift account without posts

A full copy of 2026-12-14 with one line changed in the Privacy Policy and one in
the Terms, in both languages. The required Terms version is unchanged.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task C7: Docs, changelog and the whole suite

Runs last, after C8 and C9 (or without the ones that aren't built). Needs C1 to C6. B10 and C8 edit other lines of the same files; the only
shared spot is the top of the changelog.

The only thing to fill in: `<DATE>` = `<the date of the commit, YYYY-MM-DD>`. Step 3 ends with the command that writes it.

**Files:** `docs/CHANGELOG.md:8`, `docs/frontend-api-types.ts:453, 2409-2410, 2426, 3208-3210, 3679-3680`, and in `docs/fe-guides/`:
`billing-fe-guide.md:1165-1170, 1645, 2067-2068`, `withdrawal-compliance-phase4-fe-integration.md:271`,
`feed-layout-fe-integration.md:116-117, 131-132`, `event-capabilities-fe-integration.md:58`,
`lite-events-without-date-fe-integration.md:6-8, 52-53, 106-107`, `gallery-qr-link-plan-gating-fe-integration.md:18, 45`,
`lite-tiers-fe-integration.md:103`, `app-config-fe-integration.md:524, 537-538`, `admin-event-management-fe-integration.md:60`,
`wishlist-wishbook-cohost-fe-integration.md:259`, `event-type-feature-toggles-quotas-fe-integration.md:57`

- [ ] **Step 1: `docs/CHANGELOG.md`**

After line 8 (the blank line under the first `---`), above the newest entry:

```markdown
## <DATE> — Events without Posts: no guest limit, uploads on, a date before payment

- **Guest limit:** an event without `posts` has none, whatever its plan's `maxMembers`. Replies to its invitation stop at
  2,000 and co-hosts can join. `memberLimit` is null there in the event's usage and the admin's event page. An event given
  `posts` by a grant has its limit back.
- **Guest upload:** without `posts` the gallery's QR code always takes photos; `qrUploadEnabled` counts only with `posts`.
  Live events with it off get their `GUEST` code from the 15-minute sweep.
- **Date:** `requirements.needsSchedule` is true with `posts` or `save_my_date`; `needsVenue` only with `posts`. Creating an
  event (`3133`), paying for a draft (`3008`) and upgrading (`3133`) follow it, an add-on or grant included. This changes
  what an invitation-only plan asked before: nothing.
- **Paying for a draft** works after its plan is hidden or archived. A retired length is still refused (`5078`). Creating
  an event and upgrading still need a plan on sale.
- **`GET /api/events/{id}/billing`** gains `plan`: the event's own plan as `/api/config` would send it, on sale or not.
- **`GET /api/public/feed/{joinToken}`** gains `giftAccount` (`accountHolder`, `iban`, `bankName`, `note`), only on an event
  with `save_my_date` and `wishlist` and without `posts`, while its gift account block is shown. Null otherwise. Never log it.
- **Where:** `GuestLimits` answers for every guest limit about one event. Don't call `EventUsage.memberLimit` elsewhere.
- **Frontend:** deploy it first: the old wizard sends no date for an invitation-only plan. See `billing-fe-guide.md`,
  `lite-events-without-date-fe-integration.md` and `feed-layout-fe-integration.md`. No migration.

```

- [ ] **Step 2: `docs/frontend-api-types.ts`**

`EventUsageResponseDto` (453), old and new:

```ts
  memberLimit: number;
```

```ts
  memberLimit: number | null;       // null when unlimited, and since <DATE> on an event without `posts`
```

2409-2410, old and new:

```ts
   *  missing key reads as 0 or empty, never unlimited). `{}` for ACCOUNT plans. Populated on GET /api/config and
   *  GET /api/plan-tiers; null on admin endpoints. */
```

```ts
   *  missing key reads as 0 or empty, never unlimited). `{}` for ACCOUNT plans. Populated on GET /api/config,
   *  GET /api/plan-tiers and an event's billing `plan`; null on admin endpoints. */
```

2426, old and new:

```ts
   *  ACCOUNT-scope plans. Only populated on `GET /api/config`. */
```

```ts
   *  ACCOUNT-scope plans. Populated on `GET /api/config`, `GET /api/plan-tiers` and an event's billing `plan`. */
```

3208-3210, old and new:

```ts
 * Served only to members of the event, and deliberately absent from EventDetailResponseDto —
 * that endpoint is reachable by anonymous QR scanners. Stored encrypted at rest; don't put the
 * value in localStorage, a URL, or an analytics event.
```

```ts
 * Served only to members of the event, and deliberately absent from EventDetailResponseDto —
 * that endpoint is reachable by anonymous QR scanners. Stored encrypted at rest; don't put the
 * value in localStorage, a URL, or an analytics event. Since <DATE> an invitation without `posts` sends
 * accountHolder, iban, bankName and note in GET /api/public/feed/{joinToken} (`giftAccount`) instead.
```

3679-3680, old and new:

```ts
  storageTrimDueAt: string | null;
}
```

```ts
  storageTrimDueAt: string | null;
  /** The event's own plan as GET /api/config would send it, on sale or not. Use it instead of looking the code up
   *  in the catalog, which leaves out hidden and archived plans. Added <DATE>. */
  plan: PlanTierResponseDto;
}
```

- [ ] **Step 3: The guides**

`billing-fe-guide.md` 1165-1170, old:

```
  "storageTrimDueAt": null                 // set while media over the storage limit is scheduled
                                            // for deletion — §7b, §9
}
```

new:

```
  "storageTrimDueAt": null,                // set while media over the storage limit is scheduled
                                            // for deletion — §7b, §9
  "plan": { "code": "PREMIUM", "…": "…" }  // added <DATE>: the event's own plan, the same shape as in
                                            // GET /api/config, on sale or not
}
```

and 1170, old and new:

```
**That's the whole shape**, `discount` and `storageTrimDueAt` included. There is no `coverage` block and no `subscription`
```

```
Read the plan's price, limits and add-ons from `plan`, not by looking `planTierCode` up in the catalog: the catalog
leaves out a hidden or archived plan, and a draft can still be paid for on one.

**That's the whole shape**, `discount`, `storageTrimDueAt` and `plan` included. There is no `coverage` block and no `subscription`
```

1645, old and new:

```
| `5015` `PLAN_TIER_NOT_PURCHASABLE` | 409 | the plan was archived or hidden since page load | refetch `/api/config`, ask them to pick again |
```

```
| `5015` `PLAN_TIER_NOT_PURCHASABLE` | 409 | creating an event or upgrading: the plan was archived or hidden since page load. Since <DATE> never when paying for a draft | refetch `/api/config`, ask them to pick again |
```

2067-2068, old and new:

```ts
  storageTrimDueAt: string | null;   // added 2026-09-23 — §7b
}
```

```ts
  storageTrimDueAt: string | null;   // added 2026-09-23 — §7b
  plan: PlanTierResponseDto;         // added <DATE> — the event's own plan, on sale or not
}
```

`withdrawal-compliance-phase4-fe-integration.md` 271: remove the row

```
| 409 | 5015 `PLAN_TIER_NOT_PURCHASABLE` | activation: the event's plan is archived or not public |
```

`feed-layout-fe-integration.md` 116-117, old and new:

```
  "rsvpOpen": true
}
```

```
  "rsvpOpen": true,
  "giftAccount": null
}
```

and 132, old and new:

```
- **Nothing else.** No members, posts, stories, counts or ids of people, and no event id.
```

```
- `giftAccount` (<DATE>) is `{ "accountHolder", "iban", "bankName", "note" }` on an event with the invitation and the gift
  account and without `posts`, while its `feedModule` block for `wishlist` is shown. `null` everywhere else. `note` may be
  `null`. Keep it out of the page's metadata, logs, analytics and storage.
- **Nothing else.** No members, posts, stories, counts or ids of people, and no event id.
```

`event-capabilities-fe-integration.md` 58, old and new:

```
All three are `true` when the plan includes `posts`, `false` otherwise. `null` on `ACCOUNT` plans.
```

```
`takesGuests` and `needsVenue` are `true` when the plan includes `posts`. `needsSchedule` is `true` when it includes `posts`
or, since <DATE>, the invitation (`save_my_date`). `null` on `ACCOUNT` plans.
```

`lite-events-without-date-fe-integration.md` 6-8, old and new:

```
A plan without `posts` takes no guests, so its event needs no date, time zone or place. A plan with
`posts` still needs a date, as before. Check `requirements.needsSchedule` on the plan or the upgrade
option. Don't check modules.
```

```
A plan with neither `posts` nor the invitation (`save_my_date`) needs no date, time zone or place. A plan with `posts`
needs a date, as before. Since <DATE> a plan with the invitation needs a date too, and no place. Check
`requirements.needsSchedule` and `requirements.needsVenue` on the plan or the upgrade option. Don't check modules.
```

52-53, old and new:

```
A lite draft without a date checks out as normal. A draft on a plan that takes guests still needs a
date (400 `3008`, as before). Save it on the draft with `PATCH` first, then check out. The checkout
```

```
A draft that needs no date checks out without one. A draft with `posts` or the invitation, from its plan, a picked add-on
or a grant, needs a date (400 `3008`). Save it on the draft with `PATCH` first, then check out. The checkout
```

106-107, old and new:

```
`POST /api/admin/events` (provision for a host) follows the same rules: a lite plan needs no date, and a
full plan without one gets 400 `3133`. An admin moving a dateless lite event onto a full plan
```

```
`POST /api/admin/events` (provision for a host) follows the same rules: a plan whose `needsSchedule` is `true` gets 400
`3133` without a date, an invitation-only plan included. An admin moving a dateless lite event onto a full plan
```

`gallery-qr-link-plan-gating-fe-integration.md` 18, old and new:

```
2. **`gallery.configuration.qrUploadEnabled` is `true`.** A missing key now counts as off.
```

```
2. **`gallery.configuration.qrUploadEnabled` is `true`.** A missing key now counts as off. Since <DATE> this counts only
   on an event with `posts`: without them the event's code always takes photos while Gallery is enabled.
```

45, old and new:

```
      or with `qrUploadEnabled: false`, there is only the `EVENT_JOIN` one.
```

```
      or with `posts` and `qrUploadEnabled: false`, there is only the `EVENT_JOIN` one.
```

`lite-tiers-fe-integration.md` 103, old and new:

```
| `GUEST` | `UPLOAD` if the gallery is on and `qrUploadEnabled`; `WISH` if the wishbook is on. Order: `["UPLOAD", "WISH"]` |
```

```
| `GUEST` | `UPLOAD` if the gallery is on and, on an event with `posts`, `qrUploadEnabled`; `WISH` if the wishbook is on. Order: `["UPLOAD", "WISH"]` |
```

`event-type-feature-toggles-quotas-fe-integration.md` 57, old and new:

```
- `qrUploadEnabled: false` means: don't offer "create an upload link" in the host UI, and any
```

```
- `qrUploadEnabled: false` counts only on an event with `posts` (<DATE>). There it means: don't offer "create an upload link" in the host UI, and any
```

`app-config-fe-integration.md` 524, old and new:

```
| `gallery.qrUploadEnabled` | whether the Gallery upload QR link exists; must be `true` | frozen onto the event at creation |
```

```
| `gallery.qrUploadEnabled` | whether the Gallery upload QR link exists; must be `true`. Not read on an event without `posts`, where uploads are always on | frozen onto the event at creation |
```

537-538, old and new:

```
A plan that is archived or not public is not in `planTiers`. For an event on such a plan, show no
cap and rely on the server's 409.
```

```
A plan that is archived or not public is not in `planTiers`. For an event on such a plan, read `plan` from its billing
details (`GET /api/events/{id}/billing`, hosts only, since <DATE>).
```

`admin-event-management-fe-integration.md` 60, old and new:

```
| `usage.memberLimit` | `planMaxMembers + extraMemberSlots`. Null when unlimited. |
```

```
| `usage.memberLimit` | `planMaxMembers + extraMemberSlots`. Null when unlimited, and on an event without `posts`. |
```

`wishlist-wishbook-cohost-fe-integration.md`: after the block that ends at line 259, add:

```
An event with the invitation and without `posts` has no members. While its gift account block is shown, the account comes with
`GET /api/public/feed/{joinToken}` as `giftAccount` (<DATE>, see `feed-layout-fe-integration.md`).
```

Then write the date. The second command must print nothing:

```bash
sed -i "s/<DATE>/$(date +%F)/g" $(git grep -l "<DATE>" -- docs)
git grep -n "<DATE>"
```

- [ ] **Step 4: Run everything**

`git grep -n "EventUsage.memberLimit(" -- src/main/java` must print only `GuestLimits.java`. Another line is a reader that came with a later merge
(#226, for one): give it `guestLimits.of(event)` too. Then, with Docker running so the Postgres tests don't skip themselves:

```bash
DOCKER_HOST=npipe:////./pipe/dockerDesktopLinuxEngine ./gradlew test
```

Expected: green. A test that fails here because it takes `posts` off a plan and still expects a guest limit, an upload switch or no date for an
invitation needs a look against the spec before it's changed.

- [ ] **Step 5: Commit**

```bash
git add docs/CHANGELOG.md docs/frontend-api-types.ts docs/fe-guides/billing-fe-guide.md \
  docs/fe-guides/withdrawal-compliance-phase4-fe-integration.md docs/fe-guides/feed-layout-fe-integration.md \
  docs/fe-guides/event-capabilities-fe-integration.md docs/fe-guides/lite-events-without-date-fe-integration.md \
  docs/fe-guides/gallery-qr-link-plan-gating-fe-integration.md docs/fe-guides/lite-tiers-fe-integration.md \
  docs/fe-guides/event-type-feature-toggles-quotas-fe-integration.md docs/fe-guides/app-config-fe-integration.md \
  docs/fe-guides/admin-event-management-fe-integration.md docs/fe-guides/wishlist-wishbook-cohost-fe-integration.md
git commit -m "Docs: events without Posts, the date before payment and the billing plan

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

Don't push.

---

### Left as today

- The admin's dashboard and calendar compare members with the plan's own number (`EventRepository:194, 245-251`), Posts or not: an admin view that
  stops nobody.
- The admin's event page gets the stored `qrUploadEnabled` (`EventModuleConfigResolver:50`), so it can say off while uploads work: the admin
  frontend shows the switch locked on.
- The invitation is sold as an add-on only on an event with Posts (`5040`).
- No saved page layout, no gift account on the public answer (`FeedLayoutRules:171`): the default page has no module blocks, and the setup
  wizard always saves one.
- A printed guest code stops uploading when a gallery event moves to a plan with Posts whose upload setting is off: the rule for Posts.
