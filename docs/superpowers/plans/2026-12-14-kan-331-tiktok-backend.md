# KAN-331 TikTok Events API (guestwall-be) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** When an order is paid, guestwall-be sends a TikTok `Purchase` through the Events API. It uses the ad-click data the browser sent at checkout, and only when the visitor gave ads consent. Sign-in responses also say when the request created the account.

**Architecture:** Checkout requests gain an optional `adTracking` body. The controller hands it, with the client IP and user agent, to `OrderAdMatchRecorder`, which saves an `order_ad_match` row keyed by order id. `TikTokPurchaseListener` runs on the existing `OrderPaidEvent` after commit. It reads and deletes the row in a short transaction, builds the payload with `TikTokPurchasePayload`, and posts it with `TikTokEventsClient` outside any transaction. `OrderAdMatchCleanupJob` deletes rows older than 7 days. Everything is off while `app.tiktok.pixel-id` or `app.tiktok.events-access-token` is blank.

**Tech Stack:** Spring Boot, JPA/Hibernate, Flyway, Java `HttpClient`, Jackson, JUnit 5 + Mockito + AssertJ, Gradle.

**Spec:** storywall `docs/superpowers/specs/2026-12-14-kan-331-tiktok-pixel-design.md`, Part 2.

**Repo:** `C:\Users\User\IdeaProjects\event_social_media` (guestwall-be). Branch `claude/kan-331-tiktok-events-api` from the latest `origin/staging`. Every commit message starts with `KAN-331:` and ends with the `Co-Authored-By` line. Read that repo's `CLAUDE.md` before starting.

**One change from the spec:** the spec says the match row is saved "in the same transaction as the order". `CheckoutService` opens several short transactions around the provider call, so threading `adTracking` through its eight overloads would be invasive. Instead, the controller saves the row right after `CheckoutService` returns and before it responds. The browser only goes to the payment page after that response, so the order can't be paid before the row exists.

---

## File structure

| File | Responsibility |
|---|---|
| Create `src/main/java/event_social_media/config/TikTokProperties.java` | `app.tiktok.*` settings and `isEnabled()` |
| Modify `src/main/resources/application.properties` | the three `app.tiktok.*` keys plus the cleanup cron |
| Modify `.env.example` | `TIKTOK_PIXEL_ID`, `TIKTOK_EVENTS_ACCESS_TOKEN` |
| Create `src/main/resources/db/migration/V241__order_ad_match.sql` | table |
| Create `src/main/java/event_social_media/model/billing/OrderAdMatch.java` | entity |
| Create `src/main/java/event_social_media/repository/billing/OrderAdMatchRepository.java` | repo plus `deleteCreatedBefore` |
| Create `src/main/java/event_social_media/dto/billing/AdTrackingDto.java` | request body part |
| Create `src/main/java/event_social_media/service/tiktok/OrderAdMatchRecorder.java` | cleans the values, saves a row |
| Modify the 5 checkout request DTOs in `src/main/java/event_social_media/dto/billing/` | `AdTrackingDto adTracking` last |
| Modify `src/main/java/event_social_media/controller/billing/CheckoutController.java` | record after each of the 5 checkouts |
| Create `src/main/java/event_social_media/service/tiktok/TikTokPurchasePayload.java` | pure payload builder plus SHA-256 |
| Create `src/main/java/event_social_media/service/tiktok/TikTokEventsClient.java` | POST, one retry, never throws |
| Create `src/main/java/event_social_media/service/tiktok/TikTokPurchaseListener.java` | `OrderPaidEvent` → read+delete row → send |
| Create `src/main/java/event_social_media/service/tiktok/OrderAdMatchCleanupJob.java` | nightly delete of old rows |
| Modify `src/main/java/event_social_media/dto/auth/AuthResponseDto.java` | `newAccount` |
| Modify `src/main/java/event_social_media/controller/auth/AuthController.java` | register sets `newAccount` |
| Modify `src/main/java/event_social_media/service/auth/OAuthService.java` | OAuth sets `newAccount` when it created the user |
| Tests under `src/test/java/event_social_media/service/tiktok/`, plus `OAuthServiceTest`, plus new `AuthControllerNewAccountTest` | |

---

### Task 0: Branch

- [ ] **Step 1: Create the branch**

```bash
cd /c/Users/User/IdeaProjects/event_social_media
git fetch origin staging
git status --short   # must be clean; if not, stop and ask the owner
git switch -c claude/kan-331-tiktok-events-api origin/staging
```

- [ ] **Step 2: Check the migration number is free**

```bash
ls src/main/resources/db/migration | sed 's/^V//' | sort -n | tail -1
```

Expected: `240__invitation_theme_feed_document.sql`. If the top number is higher, use the next free number instead of `241` everywhere below.

---

### Task 1: Properties

**Files:**
- Create: `src/main/java/event_social_media/config/TikTokProperties.java`
- Modify: `src/main/resources/application.properties` (append)
- Modify: `.env.example` (append)
- Test: `src/test/java/event_social_media/config/TikTokPropertiesTest.java`

- [ ] **Step 1: Write the failing test**

```java
package event_social_media.config;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class TikTokPropertiesTest {

    @Test
    void offUntilBothThePixelAndTheTokenAreSet() {
        TikTokProperties properties = new TikTokProperties();
        assertThat(properties.isEnabled()).isFalse();

        properties.setPixelId("PIXEL");
        assertThat(properties.isEnabled()).isFalse();

        properties.setEventsAccessToken("  ");
        assertThat(properties.isEnabled()).isFalse();

        properties.setEventsAccessToken("token");
        assertThat(properties.isEnabled()).isTrue();
    }

    @Test
    void defaultsToTikToksTrackEndpoint() {
        assertThat(new TikTokProperties().getEventsUrl())
                .isEqualTo("https://business-api.tiktok.com/open_api/v1.3/event/track/");
    }
}
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `./gradlew test --tests "event_social_media.config.TikTokPropertiesTest"`
Expected: compilation failure, `TikTokProperties` not found.

- [ ] **Step 3: Write the class**

```java
package event_social_media.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * The TikTok Events API (KAN-331). Set on Railway Prod only, so staging and local runs store and
 * send nothing. Off until both the pixel id and the access token are set.
 */
@Component
@ConfigurationProperties("app.tiktok")
@Getter
@Setter
public class TikTokProperties {

    /** The pixel the server events are sent to; the same pixel the browser loads. */
    private String pixelId = "";

    /** Generated in TikTok Events Manager (pixel → Settings). A secret: never logged. */
    private String eventsAccessToken = "";

    private String eventsUrl = "https://business-api.tiktok.com/open_api/v1.3/event/track/";

    public boolean isEnabled() {
        return pixelId != null && !pixelId.isBlank()
                && eventsAccessToken != null && !eventsAccessToken.isBlank();
    }
}
```

- [ ] **Step 4: Add the configuration keys**

Append to `src/main/resources/application.properties`:

```properties
# TikTok Events API (KAN-331). Railway Prod only; blank turns it off.
app.tiktok.pixel-id=${TIKTOK_PIXEL_ID:}
app.tiktok.events-access-token=${TIKTOK_EVENTS_ACCESS_TOKEN:}
app.tiktok.cleanup.cron=${TIKTOK_CLEANUP_CRON:0 40 3 * * *}
```

Append to `.env.example`:

```
# TikTok Events API (KAN-331). Leave blank outside production.
TIKTOK_PIXEL_ID=
TIKTOK_EVENTS_ACCESS_TOKEN=
```

- [ ] **Step 5: Run the test to make sure it passes**

Run: `./gradlew test --tests "event_social_media.config.TikTokPropertiesTest"`
Expected: PASS (2 tests).

- [ ] **Step 6: Commit**

```bash
git add src/main/java/event_social_media/config/TikTokProperties.java src/test/java/event_social_media/config/TikTokPropertiesTest.java src/main/resources/application.properties .env.example
git commit -m "KAN-331: TikTok Events API settings

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Table, entity, repository

**Files:**
- Create: `src/main/resources/db/migration/V241__order_ad_match.sql`
- Create: `src/main/java/event_social_media/model/billing/OrderAdMatch.java`
- Create: `src/main/java/event_social_media/repository/billing/OrderAdMatchRepository.java`
- Test: `src/test/java/event_social_media/repository/billing/OrderAdMatchRepositoryTest.java`

- [ ] **Step 1: Write the migration**

```sql
-- KAN-331: what TikTok needs to match a paid order to an ad click. Written at checkout only when the
-- visitor gave ads consent, deleted once the Purchase is sent; rows for orders never paid are deleted
-- after 7 days by OrderAdMatchCleanupJob.
CREATE TABLE order_ad_match (
    order_id   UUID         PRIMARY KEY REFERENCES event_orders (id) ON DELETE CASCADE,
    ttp        VARCHAR(255),
    ttclid     VARCHAR(255),
    ip         VARCHAR(64),
    user_agent VARCHAR(512),
    created_at TIMESTAMPTZ  NOT NULL
);

CREATE INDEX idx_order_ad_match_created_at ON order_ad_match (created_at);
```

- [ ] **Step 2: Write the entity**

```java
package event_social_media.model.billing;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * The ad-click facts for one order, kept until its TikTok Purchase is sent (KAN-331). Saved only
 * with the visitor's ads consent. Keyed by the order id alone: no relation is mapped, so loading
 * a row never loads the order.
 */
@Getter
@Setter
@Entity
@Table(name = "order_ad_match")
public class OrderAdMatch {

    @Id
    @Column(name = "order_id", nullable = false)
    private UUID orderId;

    @Column(name = "ttp", length = 255)
    private String ttp;

    @Column(name = "ttclid", length = 255)
    private String ttclid;

    @Column(name = "ip", length = 64)
    private String ip;

    @Column(name = "user_agent", length = 512)
    private String userAgent;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;
}
```

- [ ] **Step 3: Write the repository**

```java
package event_social_media.repository.billing;

import event_social_media.model.billing.OrderAdMatch;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.UUID;

public interface OrderAdMatchRepository extends JpaRepository<OrderAdMatch, UUID> {

    /** @return how many rows were deleted */
    @Modifying
    @Query("delete from OrderAdMatch m where m.createdAt < :cutoff")
    int deleteCreatedBefore(@Param("cutoff") OffsetDateTime cutoff);
}
```

- [ ] **Step 4: Write the repository test**

It runs against the same test database the other `@SpringBootTest` classes use, so Flyway applies V241. It persists orders with `TestFixtures.newPaidOrder`, the way `AdminOrderControllerTest` does.

```java
package event_social_media.repository.billing;

import event_social_media.model.billing.EventOrder;
import event_social_media.model.billing.OrderAdMatch;
import event_social_media.support.TestFixtures;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@Transactional
class OrderAdMatchRepositoryTest {

    @Autowired private OrderAdMatchRepository matches;
    @Autowired private TestFixtures fixtures;

    private EventOrder savedOrder() {
        return fixtures.newPaidOrder(fixtures.newEventHostedBy(fixtures.newUser()), 4_900L);
    }

    private OrderAdMatch match(EventOrder order, OffsetDateTime createdAt) {
        OrderAdMatch match = new OrderAdMatch();
        match.setOrderId(order.getId());
        match.setTtp("ttp-1");
        match.setCreatedAt(createdAt);
        return matches.save(match);
    }

    @Test
    void deletesOnlyRowsOlderThanTheCutoff() {
        OffsetDateTime now = OffsetDateTime.now();
        match(savedOrder(), now.minusDays(8));
        OrderAdMatch fresh = match(savedOrder(), now.minusDays(1));

        int deleted = matches.deleteCreatedBefore(now.minusDays(7));

        assertThat(deleted).isEqualTo(1);
        assertThat(matches.findAll()).extracting(OrderAdMatch::getOrderId).containsExactly(fresh.getOrderId());
    }
}
```

- [ ] **Step 5: Run it**

Run: `./gradlew test --tests "event_social_media.repository.billing.OrderAdMatchRepositoryTest"`
Expected: PASS. A Flyway error means the migration number is taken; go back to Task 0 step 2.

- [ ] **Step 6: Commit**

```bash
git add src/main/resources/db/migration/V241__order_ad_match.sql src/main/java/event_social_media/model/billing/OrderAdMatch.java src/main/java/event_social_media/repository/billing/OrderAdMatchRepository.java src/test/java/event_social_media/repository/billing/OrderAdMatchRepositoryTest.java
git commit -m "KAN-331: order_ad_match table

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Recording the ad-click facts at checkout

**Files:**
- Create: `src/main/java/event_social_media/dto/billing/AdTrackingDto.java`
- Create: `src/main/java/event_social_media/service/tiktok/OrderAdMatchRecorder.java`
- Test: `src/test/java/event_social_media/service/tiktok/OrderAdMatchRecorderTest.java`

- [ ] **Step 1: Write the DTO**

No bean-validation annotations on purpose. A bad tracking value is dropped by the recorder and never turns a checkout into a 400.

```java
package event_social_media.dto.billing;

/**
 * TikTok's {@code _ttp} cookie and the {@code ttclid} from the ad link (KAN-331). The browser sends
 * it only with the visitor's ads consent; its presence is that consent. Values come from cookies,
 * so the server cleans them and never refuses a checkout over them.
 */
public record AdTrackingDto(String ttp, String ttclid) {}
```

- [ ] **Step 2: Write the failing test**

```java
package event_social_media.service.tiktok;

import event_social_media.config.TikTokProperties;
import event_social_media.dto.billing.AdTrackingDto;
import event_social_media.model.billing.OrderAdMatch;
import event_social_media.repository.billing.OrderAdMatchRepository;
import event_social_media.security.ClientAddressResolver;
import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class OrderAdMatchRecorderTest {

    private final TikTokProperties properties = new TikTokProperties();
    private final OrderAdMatchRepository matches = mock(OrderAdMatchRepository.class);
    private final ClientAddressResolver addresses = mock(ClientAddressResolver.class);
    private final HttpServletRequest request = mock(HttpServletRequest.class);
    private final OrderAdMatchRecorder recorder = new OrderAdMatchRecorder(properties, matches, addresses);
    private final UUID orderId = UUID.randomUUID();

    @BeforeEach
    void on() {
        properties.setPixelId("PIXEL");
        properties.setEventsAccessToken("token");
        when(addresses.resolve(request)).thenReturn("203.0.113.7");
        when(request.getHeader("User-Agent")).thenReturn("Mozilla/5.0 Test");
    }

    private OrderAdMatch saved() {
        ArgumentCaptor<OrderAdMatch> captor = ArgumentCaptor.forClass(OrderAdMatch.class);
        verify(matches).save(captor.capture());
        return captor.getValue();
    }

    @Test
    void savesTheCookieClickIdAddressAndBrowser() {
        recorder.record(orderId, new AdTrackingDto(" ttp-1 ", "E.C.P.abc"), request);

        OrderAdMatch match = saved();
        assertThat(match.getOrderId()).isEqualTo(orderId);
        assertThat(match.getTtp()).isEqualTo("ttp-1");
        assertThat(match.getTtclid()).isEqualTo("E.C.P.abc");
        assertThat(match.getIp()).isEqualTo("203.0.113.7");
        assertThat(match.getUserAgent()).isEqualTo("Mozilla/5.0 Test");
        assertThat(match.getCreatedAt()).isNotNull();
    }

    @Test
    void savesNothingWithoutConsent() {
        recorder.record(orderId, null, request);
        verifyNoInteractions(matches);
    }

    @Test
    void savesNothingWhileTheFeatureIsOff() {
        properties.setEventsAccessToken("");
        recorder.record(orderId, new AdTrackingDto("ttp-1", null), request);
        verifyNoInteractions(matches);
    }

    @Test
    void dropsValuesNoCookieCouldHold() {
        recorder.record(orderId, new AdTrackingDto("x".repeat(256), "bad\nvalue"), request);

        OrderAdMatch match = saved();
        assertThat(match.getTtp()).isNull();
        assertThat(match.getTtclid()).isNull();
    }

    @Test
    void cutsALongUserAgent() {
        when(request.getHeader("User-Agent")).thenReturn("a".repeat(600));
        recorder.record(orderId, new AdTrackingDto("ttp-1", null), request);
        assertThat(saved().getUserAgent()).hasSize(512);
    }

    @Test
    void aFailingSaveNeverReachesTheCheckout() {
        when(matches.save(org.mockito.ArgumentMatchers.any())).thenThrow(new RuntimeException("db down"));
        recorder.record(orderId, new AdTrackingDto("ttp-1", null), request);
        // No exception: the host still goes to the payment page.
    }
}
```

- [ ] **Step 3: Run it to make sure it fails**

Run: `./gradlew test --tests "event_social_media.service.tiktok.OrderAdMatchRecorderTest"`
Expected: compilation failure, `OrderAdMatchRecorder` not found.

- [ ] **Step 4: Write the recorder**

```java
package event_social_media.service.tiktok;

import event_social_media.config.TikTokProperties;
import event_social_media.dto.billing.AdTrackingDto;
import event_social_media.model.billing.OrderAdMatch;
import event_social_media.repository.billing.OrderAdMatchRepository;
import event_social_media.security.ClientAddressResolver;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Saves what TikTok needs to match an order to an ad click, right after its checkout opens and before
 * the browser is sent to pay (KAN-331). Only with ads consent (the body is present) and only while
 * the feature is on. Never throws: a tracking failure must not stop a payment.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class OrderAdMatchRecorder {

    static final int MAX_VALUE = 255;
    static final int MAX_USER_AGENT = 512;
    private static final Pattern CONTROL = Pattern.compile("\\p{Cntrl}");

    private final TikTokProperties properties;
    private final OrderAdMatchRepository matches;
    private final ClientAddressResolver addresses;

    @Transactional
    public void record(UUID orderId, AdTrackingDto adTracking, HttpServletRequest request) {
        if (adTracking == null || !properties.isEnabled()) return;
        try {
            OrderAdMatch match = new OrderAdMatch();
            match.setOrderId(orderId);
            match.setTtp(clean(adTracking.ttp()));
            match.setTtclid(clean(adTracking.ttclid()));
            match.setIp(addresses.resolve(request));
            match.setUserAgent(cut(request.getHeader("User-Agent")));
            match.setCreatedAt(OffsetDateTime.now());
            // save() merges, so a second click on the same open order replaces the row.
            matches.save(match);
        } catch (RuntimeException e) {
            log.warn("TikTok match for order {} not saved: {}", orderId, e.toString());
        }
    }

    /** null for anything a cookie value could not be: blank, too long, or with control characters. */
    static String clean(String value) {
        if (value == null) return null;
        String trimmed = value.strip();
        if (trimmed.isEmpty() || trimmed.length() > MAX_VALUE || CONTROL.matcher(trimmed).find()) return null;
        return trimmed;
    }

    private static String cut(String userAgent) {
        if (userAgent == null || userAgent.isBlank()) return null;
        return userAgent.length() > MAX_USER_AGENT ? userAgent.substring(0, MAX_USER_AGENT) : userAgent;
    }
}
```

- [ ] **Step 5: Run the test to make sure it passes**

Run: `./gradlew test --tests "event_social_media.service.tiktok.OrderAdMatchRecorderTest"`
Expected: PASS (6 tests).

- [ ] **Step 6: Commit**

```bash
git add src/main/java/event_social_media/dto/billing/AdTrackingDto.java src/main/java/event_social_media/service/tiktok/OrderAdMatchRecorder.java src/test/java/event_social_media/service/tiktok/OrderAdMatchRecorderTest.java
git commit -m "KAN-331: save TikTok ad-click facts for an order

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Checkout requests carry `adTracking`

**Files:**
- Modify: `src/main/java/event_social_media/dto/billing/ActivationCheckoutRequestDto.java`
- Modify: `src/main/java/event_social_media/dto/billing/UpgradeCheckoutRequestDto.java`
- Modify: `src/main/java/event_social_media/dto/billing/StorageCheckoutRequestDto.java`
- Modify: `src/main/java/event_social_media/dto/billing/AddonCheckoutRequestDto.java`
- Modify: `src/main/java/event_social_media/dto/billing/ExtensionCheckoutRequestDto.java`
- Modify: `src/main/java/event_social_media/controller/billing/CheckoutController.java`
- Test: `src/test/java/event_social_media/controller/billing/CheckoutAdTrackingControllerTest.java`

- [ ] **Step 1: Add the field to each DTO**

Add `AdTrackingDto adTracking` as the **last** record component of each of the five records. No annotation. Example for storage:

```java
public record StorageCheckoutRequestDto(
        @NotBlank
        @Size(max = 30)
        String paidServiceCode,
        Boolean requestsImmediateStart,
        Boolean acknowledgesWithdrawalTerms,
        @NotBlank @Size(max = 40) String termsVersion,
        AdTrackingDto adTracking) {
}
```

Do the same in `ActivationCheckoutRequestDto` (after `attribution`), `UpgradeCheckoutRequestDto` (after `details`), `AddonCheckoutRequestDto` and `ExtensionCheckoutRequestDto`. `AdTrackingDto` is in the same package, so no import is needed. These records are only built by Jackson (`git grep "new StorageCheckoutRequestDto("` finds nothing), so no call sites change.

- [ ] **Step 2: Record in the controller**

In `CheckoutController`, inject the recorder:

```java
    private final OrderAdMatchRecorder orderAdMatchRecorder;
```

with `import event_social_media.service.tiktok.OrderAdMatchRecorder;` and `import jakarta.servlet.http.HttpServletRequest;`.

Change each of the five checkout methods (`startActivation`, `startUpgrade`, `startStorageCheckout`, `startAddonCheckout`, `startExtension`) the same way. Add an `HttpServletRequest request` parameter after `Authentication authentication`, keep the existing call, and record before returning. `startActivation` becomes:

```java
    public CheckoutResponseDto startActivation(
            @PathVariable UUID eventId,
            @Valid @RequestBody ActivationCheckoutRequestDto body,
            Authentication authentication,
            HttpServletRequest request) {
        UUID callerId = UUID.fromString((String) authentication.getPrincipal());
        eventAuthorizationService.requirePrimaryHost(eventId, callerId, ErrorCode.PURCHASE_NOT_PRIMARY_HOST);
        CheckoutResponseDto response = checkoutService.startActivation(eventId, callerId, body.collaborationCode(),
                CheckoutConsent.of(body.termsVersion(), body.requestsImmediateStart(), body.acknowledgesWithdrawalTerms()),
                new PartnerBrandingAcceptance(body.acceptsPartnerBranding(), body.partnerBrandingNoticeVersion()),
                body.attribution());
        // Before responding: the browser only goes to pay after this, so the order can't be paid first (KAN-331).
        orderAdMatchRecorder.record(response.orderId(), body.adTracking(), request);
        return response;
    }
```

For the other four, keep their existing `checkoutService.startX(...)` arguments exactly as they are. Assign the result to `CheckoutResponseDto response`, then call `orderAdMatchRecorder.record(response.orderId(), body.adTracking(), request);` and `return response;`.

- [ ] **Step 3: Write the controller test**

It uses the same setup as `ExtensionCheckoutControllerTest`: a host, their event with coverage, and a payable extension option. If that test's `termsVersion` has changed since this plan was written, use its current value.

```java
package event_social_media.controller.billing;

import com.jayway.jsonpath.JsonPath;
import event_social_media.model.billing.OrderAdMatch;
import event_social_media.model.event.Event;
import event_social_media.model.platform.PlanCoverageOption;
import event_social_media.model.user.User;
import event_social_media.repository.billing.OrderAdMatchRepository;
import event_social_media.repository.event.EventRepository;
import event_social_media.support.TestFixtures;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** A checkout with ads consent saves TikTok's match row for its order (KAN-331). */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@TestPropertySource(properties = {"app.tiktok.pixel-id=PIXEL", "app.tiktok.events-access-token=token"})
class CheckoutAdTrackingControllerTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private EventRepository eventRepository;
    @Autowired private OrderAdMatchRepository matches;
    @Autowired private TestFixtures fixtures;

    private User host;
    private Event event;
    private PlanCoverageOption option;

    @BeforeEach
    void setUp() {
        host = fixtures.newUser();
        event = fixtures.newEventHostedBy(host);
        event.setCoverageEndsAt(OffsetDateTime.now().plusMonths(6));
        event = eventRepository.saveAndFlush(event);
        option = fixtures.addExtensionOption(event.getPlanTier(), 3, 1_500L);
    }

    @Test
    void aCheckoutWithAdTrackingSavesTheMatch() throws Exception {
        UUID orderId = postExtensionCheckout(",\"adTracking\":{\"ttp\":\"ttp-1\",\"ttclid\":\"E.C.P.abc\"}");

        OrderAdMatch match = matches.findById(orderId).orElseThrow();
        assertThat(match.getTtp()).isEqualTo("ttp-1");
        assertThat(match.getTtclid()).isEqualTo("E.C.P.abc");
        assertThat(match.getCreatedAt()).isNotNull();
    }

    @Test
    void withoutAdTrackingNothingIsSaved() throws Exception {
        UUID orderId = postExtensionCheckout("");
        assertThat(matches.findById(orderId)).isEmpty();
    }

    @Test
    void aBadTrackingValueNeverBlocksTheCheckout() throws Exception {
        UUID orderId = postExtensionCheckout(",\"adTracking\":{\"ttp\":\"" + "x".repeat(300) + "\"}");
        assertThat(matches.findById(orderId).orElseThrow().getTtp()).isNull();
    }

    /** @param extraJson spliced in after the consent fields: empty, or {@code ,"adTracking":{...}} */
    private UUID postExtensionCheckout(String extraJson) throws Exception {
        String body = "{\"coverageOptionId\":\"" + option.getId() + "\""
                + ",\"requestsImmediateStart\":true,\"acknowledgesWithdrawalTerms\":true,"
                + "\"termsVersion\":\"2026-10-12\"" + extraJson + "}";
        String response = mockMvc.perform(post("/api/events/" + event.getId() + "/extension-checkout")
                        .with(authentication(userToken(host.getId())))
                        .header("User-Agent", "Mozilla/5.0 Test")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return UUID.fromString(JsonPath.read(response, "$.orderId"));
    }

    private static UsernamePasswordAuthenticationToken userToken(UUID userId) {
        return new UsernamePasswordAuthenticationToken(
                userId.toString(), null, List.of(new SimpleGrantedAuthority("ROLE_USER")));
    }
}
```

- [ ] **Step 4: Run the billing tests**

Run: `./gradlew test --tests "event_social_media.controller.billing.*"`
Expected: PASS, including the existing checkout controller tests. They still compile because the controller's new parameter is filled in by Spring.

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/dto/billing src/main/java/event_social_media/controller/billing/CheckoutController.java src/test/java/event_social_media/controller/billing/CheckoutAdTrackingControllerTest.java
git commit -m "KAN-331: checkouts accept TikTok ad-click facts

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: The Purchase payload

**Files:**
- Create: `src/main/java/event_social_media/service/tiktok/TikTokPurchasePayload.java`
- Test: `src/test/java/event_social_media/service/tiktok/TikTokPurchasePayloadTest.java`

- [ ] **Step 1: Write the failing test**

```java
package event_social_media.service.tiktok;

import event_social_media.model.billing.OrderKind;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class TikTokPurchasePayloadTest {

    private static final UUID ORDER = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID EVENT = UUID.fromString("22222222-2222-2222-2222-222222222222");
    private static final UUID BUYER = UUID.fromString("33333333-3333-3333-3333-333333333333");
    private static final OffsetDateTime PAID = OffsetDateTime.of(2026, 12, 14, 10, 0, 0, 0, ZoneOffset.UTC);

    private static TikTokPurchasePayload.Purchase purchase(String ttp, String ttclid) {
        return new TikTokPurchasePayload.Purchase(ORDER, EVENT, OrderKind.ACTIVATION, 4_900L, "EUR", PAID,
                " Host@Example.com ", BUYER, ttp, ttclid, "203.0.113.7", "Mozilla/5.0 Test");
    }

    @Test
    void sha256IsLowercaseHex() {
        assertThat(TikTokPurchasePayload.sha256("abc"))
                .isEqualTo("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    }

    @Test
    @SuppressWarnings("unchecked")
    void buildsTheEventsApiBody() {
        Map<String, Object> body = TikTokPurchasePayload.build("PIXEL", "https://www.storywall.gr", purchase("ttp-1", "E.C.P.abc"));

        assertThat(body).containsEntry("event_source", "web").containsEntry("event_source_id", "PIXEL");
        Map<String, Object> event = ((List<Map<String, Object>>) body.get("data")).get(0);
        assertThat(event).containsEntry("event", "Purchase")
                .containsEntry("event_id", ORDER.toString())
                .containsEntry("event_time", PAID.toEpochSecond());

        Map<String, Object> properties = (Map<String, Object>) event.get("properties");
        assertThat(properties).containsEntry("value", new BigDecimal("49.00")).containsEntry("currency", "EUR");
        assertThat((List<Map<String, Object>>) properties.get("contents")).containsExactly(
                Map.of("content_id", "ACTIVATION", "content_type", "product", "content_name", "ACTIVATION"));

        assertThat((Map<String, Object>) event.get("page"))
                .containsEntry("url", "https://www.storywall.gr/events/" + EVENT + "/checkout/success");

        Map<String, Object> user = (Map<String, Object>) event.get("user");
        assertThat(user)
                .containsEntry("email", TikTokPurchasePayload.sha256("host@example.com"))
                .containsEntry("external_id", TikTokPurchasePayload.sha256(BUYER.toString()))
                .containsEntry("ttp", "ttp-1")
                .containsEntry("ttclid", "E.C.P.abc")
                .containsEntry("ip", "203.0.113.7")
                .containsEntry("user_agent", "Mozilla/5.0 Test");
    }

    @Test
    @SuppressWarnings("unchecked")
    void leavesOutWhatIsMissing() {
        TikTokPurchasePayload.Purchase bare = new TikTokPurchasePayload.Purchase(ORDER, EVENT, OrderKind.STORAGE_PACK,
                null, null, PAID, null, null, null, null, null, null);

        Map<String, Object> event = ((List<Map<String, Object>>) TikTokPurchasePayload
                .build("PIXEL", "https://www.storywall.gr/", bare).get("data")).get(0);

        assertThat((Map<String, Object>) event.get("properties")).doesNotContainKeys("value", "currency");
        assertThat((Map<String, Object>) event.get("user")).isEmpty();
        assertThat((Map<String, Object>) event.get("page"))
                .containsEntry("url", "https://www.storywall.gr/events/" + EVENT + "/checkout/success");
    }
}
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `./gradlew test --tests "event_social_media.service.tiktok.TikTokPurchasePayloadTest"`
Expected: compilation failure.

- [ ] **Step 3: Write the builder**

```java
package event_social_media.service.tiktok;

import event_social_media.model.billing.OrderKind;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.OffsetDateTime;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * The Events API body for one paid order (KAN-331). The order id is the event id, the same one the
 * browser pixel sends, so TikTok counts the purchase once. Missing facts are left out, never sent
 * as null.
 */
final class TikTokPurchasePayload {

    private TikTokPurchasePayload() {}

    /** Everything the payload needs, read from the order and its match row inside a transaction. */
    record Purchase(UUID orderId, UUID eventId, OrderKind kind, Long amountMinor, String currency,
                    OffsetDateTime paidAt, String buyerEmail, UUID buyerId,
                    String ttp, String ttclid, String ip, String userAgent) {}

    static Map<String, Object> build(String pixelId, String siteUrl, Purchase purchase) {
        Map<String, Object> properties = new LinkedHashMap<>();
        if (purchase.amountMinor() != null) {
            properties.put("value", BigDecimal.valueOf(purchase.amountMinor(), 2));
            properties.put("currency", purchase.currency() == null ? "EUR" : purchase.currency());
        }
        String kind = purchase.kind().name();
        properties.put("contents", List.of(Map.of("content_id", kind, "content_type", "product", "content_name", kind)));

        Map<String, Object> user = new LinkedHashMap<>();
        if (purchase.buyerEmail() != null && !purchase.buyerEmail().isBlank()) {
            user.put("email", sha256(purchase.buyerEmail().strip().toLowerCase(Locale.ROOT)));
        }
        if (purchase.buyerId() != null) user.put("external_id", sha256(purchase.buyerId().toString()));
        putIfPresent(user, "ttp", purchase.ttp());
        putIfPresent(user, "ttclid", purchase.ttclid());
        putIfPresent(user, "ip", purchase.ip());
        putIfPresent(user, "user_agent", purchase.userAgent());

        String base = siteUrl.endsWith("/") ? siteUrl.substring(0, siteUrl.length() - 1) : siteUrl;

        Map<String, Object> event = new LinkedHashMap<>();
        event.put("event", "Purchase");
        event.put("event_id", purchase.orderId().toString());
        event.put("event_time", purchase.paidAt().toEpochSecond());
        event.put("properties", properties);
        event.put("page", Map.of("url", base + "/events/" + purchase.eventId() + "/checkout/success"));
        event.put("user", user);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("event_source", "web");
        body.put("event_source_id", pixelId);
        body.put("data", List.of(event));
        return body;
    }

    static String sha256(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is always available", e);
        }
    }

    private static void putIfPresent(Map<String, Object> map, String key, String value) {
        if (value != null && !value.isBlank()) map.put(key, value);
    }
}
```


- [ ] **Step 4: Run the test to make sure it passes**

Run: `./gradlew test --tests "event_social_media.service.tiktok.TikTokPurchasePayloadTest"`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/service/tiktok/TikTokPurchasePayload.java src/test/java/event_social_media/service/tiktok/TikTokPurchasePayloadTest.java
git commit -m "KAN-331: TikTok Purchase payload

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: The Events API client

**Files:**
- Create: `src/main/java/event_social_media/service/tiktok/TikTokEventsClient.java`
- Test: `src/test/java/event_social_media/service/tiktok/TikTokEventsClientTest.java`

- [ ] **Step 1: Write the failing test**

```java
package event_social_media.service.tiktok;

import com.fasterxml.jackson.databind.ObjectMapper;
import event_social_media.config.TikTokProperties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.io.IOException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class TikTokEventsClientTest {

    private final TikTokProperties properties = new TikTokProperties();
    private final HttpClient http = mock(HttpClient.class);
    private final TikTokEventsClient client = new TikTokEventsClient(properties, new ObjectMapper(), http);

    @BeforeEach
    void on() {
        properties.setPixelId("PIXEL");
        properties.setEventsAccessToken("secret-token");
    }

    @SuppressWarnings("unchecked")
    private static HttpResponse<String> response(int status, String body) {
        HttpResponse<String> response = mock(HttpResponse.class);
        when(response.statusCode()).thenReturn(status);
        when(response.body()).thenReturn(body);
        return response;
    }

    @Test
    @SuppressWarnings("unchecked")
    void postsTheBodyWithTheAccessToken() throws Exception {
        when(http.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenReturn(response(200, "{\"code\":0,\"message\":\"OK\"}"));

        boolean sent = client.send(Map.of("event_source", "web"));

        assertThat(sent).isTrue();
        ArgumentCaptor<HttpRequest> request = ArgumentCaptor.forClass(HttpRequest.class);
        verify(http).send(request.capture(), any(HttpResponse.BodyHandler.class));
        assertThat(request.getValue().uri().toString()).isEqualTo(properties.getEventsUrl());
        assertThat(request.getValue().headers().firstValue("Access-Token")).contains("secret-token");
        assertThat(request.getValue().method()).isEqualTo("POST");
    }

    @Test
    @SuppressWarnings("unchecked")
    void retriesOnceAfterAServerError() throws Exception {
        HttpResponse<String> failed = response(503, "");
        HttpResponse<String> ok = response(200, "{\"code\":0}");
        when(http.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(failed, ok);

        assertThat(client.send(Map.of())).isTrue();
        verify(http, times(2)).send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class));
    }

    @Test
    @SuppressWarnings("unchecked")
    void givesUpAfterTheRetryWithoutThrowing() throws Exception {
        when(http.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenThrow(new IOException("down"));

        assertThat(client.send(Map.of())).isFalse();
        verify(http, times(2)).send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class));
    }

    @Test
    @SuppressWarnings("unchecked")
    void doesNotRetryWhatTikTokRefused() throws Exception {
        when(http.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenReturn(response(200, "{\"code\":40001,\"message\":\"bad pixel\"}"));

        assertThat(client.send(Map.of())).isFalse();
        verify(http, times(1)).send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class));
    }
}
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `./gradlew test --tests "event_social_media.service.tiktok.TikTokEventsClientTest"`
Expected: compilation failure.

- [ ] **Step 3: Write the client**

```java
package event_social_media.service.tiktok;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import event_social_media.config.TikTokProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;

/**
 * Posts one Events API body to TikTok (KAN-331). Tries twice on a network error or a 5xx, once on
 * anything else, and never throws: a lost ad event is logged, never a reason to fail a payment.
 * The access token and the body are never logged.
 */
@Slf4j
@Component
public class TikTokEventsClient {

    private static final Duration TIMEOUT = Duration.ofSeconds(5);

    private final TikTokProperties properties;
    private final ObjectMapper objectMapper;
    private final HttpClient http;

    @Autowired
    public TikTokEventsClient(TikTokProperties properties, ObjectMapper objectMapper) {
        this(properties, objectMapper, HttpClient.newBuilder().connectTimeout(TIMEOUT).build());
    }

    TikTokEventsClient(TikTokProperties properties, ObjectMapper objectMapper, HttpClient http) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.http = http;
    }

    /** @return whether TikTok accepted the event */
    public boolean send(Map<String, Object> body) {
        HttpRequest request;
        try {
            request = HttpRequest.newBuilder(URI.create(properties.getEventsUrl()))
                    .timeout(TIMEOUT)
                    .header("Access-Token", properties.getEventsAccessToken())
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                    .build();
        } catch (IOException e) {
            log.warn("TikTok event not sent: the body could not be written ({})", e.toString());
            return false;
        }

        for (int attempt = 1; attempt <= 2; attempt++) {
            try {
                HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
                if (response.statusCode() >= 500) {
                    log.warn("TikTok Events API answered HTTP {} (attempt {})", response.statusCode(), attempt);
                    continue;
                }
                return accepted(response);
            } catch (IOException e) {
                log.warn("TikTok Events API unreachable (attempt {}): {}", attempt, e.toString());
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return false;
            }
        }
        return false;
    }

    private boolean accepted(HttpResponse<String> response) {
        if (response.statusCode() / 100 != 2) {
            log.warn("TikTok Events API refused the event: HTTP {}", response.statusCode());
            return false;
        }
        try {
            JsonNode json = objectMapper.readTree(response.body() == null ? "{}" : response.body());
            int code = json.path("code").asInt(-1);
            if (code == 0) return true;
            log.warn("TikTok Events API refused the event: code {} ({})", code, json.path("message").asText(""));
        } catch (IOException e) {
            log.warn("TikTok Events API answer could not be read: {}", e.toString());
        }
        return false;
    }
}
```

- [ ] **Step 4: Run the test to make sure it passes**

Run: `./gradlew test --tests "event_social_media.service.tiktok.TikTokEventsClientTest"`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/service/tiktok/TikTokEventsClient.java src/test/java/event_social_media/service/tiktok/TikTokEventsClientTest.java
git commit -m "KAN-331: TikTok Events API client

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Send Purchase when an order is paid

**Files:**
- Create: `src/main/java/event_social_media/service/tiktok/TikTokPurchaseListener.java`
- Test: `src/test/java/event_social_media/service/tiktok/TikTokPurchaseListenerTest.java`

- [ ] **Step 1: Write the failing test**

```java
package event_social_media.service.tiktok;

import event_social_media.config.BillingProperties;
import event_social_media.config.TikTokProperties;
import event_social_media.model.billing.EventOrder;
import event_social_media.model.billing.OrderAdMatch;
import event_social_media.model.billing.OrderKind;
import event_social_media.model.event.Event;
import event_social_media.model.user.User;
import event_social_media.repository.billing.EventOrderRepository;
import event_social_media.repository.billing.OrderAdMatchRepository;
import event_social_media.service.billing.OrderPaidEvent;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.transaction.support.TransactionOperations;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class TikTokPurchaseListenerTest {

    private final TikTokProperties properties = new TikTokProperties();
    private final BillingProperties billing = new BillingProperties();
    private final EventOrderRepository orders = mock(EventOrderRepository.class);
    private final OrderAdMatchRepository matches = mock(OrderAdMatchRepository.class);
    private final TikTokEventsClient client = mock(TikTokEventsClient.class);
    // Runs the callback inline: no transaction manager in a unit test.
    private final TikTokPurchaseListener listener = new TikTokPurchaseListener(
            properties, billing, orders, matches, client, TransactionOperations.withoutTransaction());

    private EventOrder order;
    private OrderAdMatch match;

    @BeforeEach
    void setUp() {
        properties.setPixelId("PIXEL");
        properties.setEventsAccessToken("token");
        billing.setAppBaseUrl("https://www.storywall.gr");

        User buyer = new User();
        buyer.setId(UUID.randomUUID());
        buyer.setEmail("host@example.com");
        Event event = new Event();
        event.setId(UUID.randomUUID());
        order = new EventOrder();
        order.setId(UUID.randomUUID());
        order.setEvent(event);
        order.setBuyer(buyer);
        order.setKind(OrderKind.ACTIVATION);
        order.setAmountMinor(4_900L);
        order.setCurrency("EUR");
        order.setPaidAt(OffsetDateTime.now());

        match = new OrderAdMatch();
        match.setOrderId(order.getId());
        match.setTtp("ttp-1");
        match.setCreatedAt(OffsetDateTime.now());
    }

    @Test
    @SuppressWarnings("unchecked")
    void sendsThePurchaseAndDeletesTheMatch() {
        when(matches.findById(order.getId())).thenReturn(Optional.of(match));
        when(orders.findById(order.getId())).thenReturn(Optional.of(order));

        listener.onOrderPaid(new OrderPaidEvent(order.getId()));

        verify(matches).delete(match);
        ArgumentCaptor<Map<String, Object>> body = ArgumentCaptor.forClass(Map.class);
        verify(client).send(body.capture());
        Map<String, Object> event = ((List<Map<String, Object>>) body.getValue().get("data")).get(0);
        assertThat(event).containsEntry("event_id", order.getId().toString());
        assertThat((Map<String, Object>) event.get("user")).containsEntry("ttp", "ttp-1");
    }

    @Test
    void sendsNothingWithoutAMatch() {
        when(matches.findById(order.getId())).thenReturn(Optional.empty());

        listener.onOrderPaid(new OrderPaidEvent(order.getId()));

        verifyNoInteractions(client);
    }

    @Test
    void readsNothingWhileTheFeatureIsOff() {
        properties.setPixelId("");

        listener.onOrderPaid(new OrderPaidEvent(order.getId()));

        verifyNoInteractions(matches, orders, client);
    }

    @Test
    void anOrderWithoutAnEventIsDroppedButItsMatchStillGoes() {
        order.setEvent(null);
        when(matches.findById(order.getId())).thenReturn(Optional.of(match));
        when(orders.findById(order.getId())).thenReturn(Optional.of(order));

        listener.onOrderPaid(new OrderPaidEvent(order.getId()));

        verify(matches).delete(match);
        verifyNoInteractions(client);
    }

    @Test
    void aFailureNeverEscapes() {
        when(matches.findById(any())).thenThrow(new RuntimeException("db down"));
        listener.onOrderPaid(new OrderPaidEvent(order.getId()));
        verifyNoInteractions(client);
    }
}
```


- [ ] **Step 2: Run it to make sure it fails**

Run: `./gradlew test --tests "event_social_media.service.tiktok.TikTokPurchaseListenerTest"`
Expected: compilation failure.

- [ ] **Step 3: Write the listener**

```java
package event_social_media.service.tiktok;

import event_social_media.config.AsyncConfig;
import event_social_media.config.BillingProperties;
import event_social_media.config.TikTokProperties;
import event_social_media.model.billing.EventOrder;
import event_social_media.model.billing.OrderAdMatch;
import event_social_media.model.user.User;
import event_social_media.repository.billing.EventOrderRepository;
import event_social_media.repository.billing.OrderAdMatchRepository;
import event_social_media.service.billing.OrderPaidEvent;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.TransactionOperations;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.Optional;

/**
 * Sends TikTok a Purchase for a provider-paid order that has a match row, i.e. whose checkout came
 * with ads consent (KAN-331). Admin-settled orders publish no {@link OrderPaidEvent}, so they are
 * never sent. The row is read and deleted in one short transaction, then the request goes out with
 * no connection held. Deleted first, so a redelivered event can never send twice.
 */
@Slf4j
@Component
public class TikTokPurchaseListener {

    private final TikTokProperties properties;
    private final BillingProperties billing;
    private final EventOrderRepository orders;
    private final OrderAdMatchRepository matches;
    private final TikTokEventsClient client;
    private final TransactionOperations transactions;

    @Autowired
    public TikTokPurchaseListener(TikTokProperties properties, BillingProperties billing, EventOrderRepository orders,
                                  OrderAdMatchRepository matches, TikTokEventsClient client,
                                  PlatformTransactionManager transactionManager) {
        this(properties, billing, orders, matches, client, new TransactionTemplate(transactionManager));
    }

    TikTokPurchaseListener(TikTokProperties properties, BillingProperties billing, EventOrderRepository orders,
                           OrderAdMatchRepository matches, TikTokEventsClient client, TransactionOperations transactions) {
        this.properties = properties;
        this.billing = billing;
        this.orders = orders;
        this.matches = matches;
        this.client = client;
        this.transactions = transactions;
    }

    @Async(AsyncConfig.ASYNC_EXECUTOR)
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onOrderPaid(OrderPaidEvent event) {
        if (!properties.isEnabled()) return;
        try {
            Optional<TikTokPurchasePayload.Purchase> purchase = transactions.execute(tx -> takePurchase(event));
            if (purchase == null || purchase.isEmpty()) return;
            boolean sent = client.send(TikTokPurchasePayload.build(properties.getPixelId(), billing.getAppBaseUrl(), purchase.get()));
            if (sent) log.info("TikTok Purchase sent for order {}", event.orderId());
        } catch (RuntimeException e) {
            log.warn("TikTok Purchase for order {} not sent: {}", event.orderId(), e.toString());
        }
    }

    /** The purchase to send, with its match row deleted; empty when there is nothing to send. */
    private Optional<TikTokPurchasePayload.Purchase> takePurchase(OrderPaidEvent event) {
        Optional<OrderAdMatch> found = matches.findById(event.orderId());
        if (found.isEmpty()) return Optional.empty();
        OrderAdMatch match = found.get();
        matches.delete(match);

        Optional<EventOrder> order = orders.findById(event.orderId());
        if (order.isEmpty() || order.get().getEvent() == null || order.get().getPaidAt() == null) return Optional.empty();
        EventOrder paid = order.get();
        User buyer = paid.getBuyer();
        return Optional.of(new TikTokPurchasePayload.Purchase(
                paid.getId(), paid.getEvent().getId(), paid.getKind(), paid.getAmountMinor(), paid.getCurrency(),
                paid.getPaidAt(), buyer == null ? null : buyer.getEmail(), buyer == null ? null : buyer.getId(),
                match.getTtp(), match.getTtclid(), match.getIp(), match.getUserAgent()));
    }
}
```

- [ ] **Step 4: Run the test to make sure it passes**

Run: `./gradlew test --tests "event_social_media.service.tiktok.TikTokPurchaseListenerTest"`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/service/tiktok/TikTokPurchaseListener.java src/test/java/event_social_media/service/tiktok/TikTokPurchaseListenerTest.java
git commit -m "KAN-331: send TikTok Purchase when an order is paid

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Nightly cleanup of unpaid rows

**Files:**
- Create: `src/main/java/event_social_media/service/tiktok/OrderAdMatchCleanupJob.java`
- Test: `src/test/java/event_social_media/service/tiktok/OrderAdMatchCleanupJobTest.java`

- [ ] **Step 1: Write the failing test**

```java
package event_social_media.service.tiktok;

import event_social_media.repository.billing.OrderAdMatchRepository;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class OrderAdMatchCleanupJobTest {

    @Test
    void deletesRowsOlderThanSevenDays() {
        OrderAdMatchRepository matches = mock(OrderAdMatchRepository.class);
        OrderAdMatchCleanupJob job = new OrderAdMatchCleanupJob(matches);
        Instant now = Instant.parse("2026-12-14T03:40:00Z");
        job.setClock(Clock.fixed(now, ZoneOffset.UTC));
        OffsetDateTime cutoff = OffsetDateTime.ofInstant(now, ZoneOffset.UTC).minusDays(7);
        when(matches.deleteCreatedBefore(cutoff)).thenReturn(3);

        assertThat(job.run()).isEqualTo(3);
        verify(matches).deleteCreatedBefore(cutoff);
    }
}
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `./gradlew test --tests "event_social_media.service.tiktok.OrderAdMatchCleanupJobTest"`
Expected: compilation failure.

- [ ] **Step 3: Write the job**

```java
package event_social_media.service.tiktok;

import event_social_media.repository.billing.OrderAdMatchRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;

/**
 * Deletes TikTok match rows older than 7 days (KAN-331): those belong to checkouts that were never
 * paid, since a paid order's row is deleted when its Purchase is sent.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class OrderAdMatchCleanupJob {

    static final int KEEP_DAYS = 7;

    private final OrderAdMatchRepository matches;

    @Setter(AccessLevel.PACKAGE)
    private Clock clock = Clock.systemUTC();

    // run() is called on this, which skips the proxy and its @Transactional, so the transaction opens here.
    @Transactional
    @Scheduled(cron = "${app.tiktok.cleanup.cron:0 40 3 * * *}", zone = "UTC")
    public void runScheduled() {
        log.info("TikTok match cleanup deleted {} row(s)", run());
    }

    /** @return how many rows were deleted */
    @Transactional
    public int run() {
        return matches.deleteCreatedBefore(OffsetDateTime.now(clock.withZone(ZoneOffset.UTC)).minusDays(KEEP_DAYS));
    }
}
```

- [ ] **Step 4: Run the test to make sure it passes**

Run: `./gradlew test --tests "event_social_media.service.tiktok.OrderAdMatchCleanupJobTest"`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/service/tiktok/OrderAdMatchCleanupJob.java src/test/java/event_social_media/service/tiktok/OrderAdMatchCleanupJobTest.java
git commit -m "KAN-331: delete TikTok match rows of unpaid orders after 7 days

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: `newAccount` on sign-in responses

**Files:**
- Modify: `src/main/java/event_social_media/dto/auth/AuthResponseDto.java`
- Modify: `src/main/java/event_social_media/controller/auth/AuthController.java` (`register`, around line 142)
- Modify: `src/main/java/event_social_media/service/auth/OAuthService.java` (`login`, `resolveOrCreateUser`)
- Test: `src/test/java/event_social_media/service/auth/OAuthServiceTest.java` (add 2 tests)
- Test: `src/test/java/event_social_media/controller/auth/AuthControllerNewAccountTest.java`

- [ ] **Step 1: Write the failing OAuth tests**

Add to `OAuthServiceTest`. The class already has `request(...)`, `bareRequest(...)`, `fixtures`, `userRepository` and the `oidcIdTokenVerifier` mock.

```java
    @Test
    void login_thatCreatesTheAccount_saysSo() {
        Mockito.when(oidcIdTokenVerifier.verify(eq(OAuthProvider.GOOGLE), eq("token-new-flag")))
                .thenReturn(new OidcClaims("sub-new-flag", "newflag@example.com", true, "New Flag", null, null, null));

        AuthResponseDto response = oAuthService.login(OAuthProvider.GOOGLE, request("token-new-flag"), null, null);

        assertTrue(response.isNewAccount());
    }

    @Test
    void login_toAnExistingOrLinkedAccount_isNotNew() {
        User existing = fixtures.newUser();
        existing.setEmail("oldflag@example.com");
        userRepository.save(existing);
        Mockito.when(oidcIdTokenVerifier.verify(eq(OAuthProvider.GOOGLE), eq("token-old-flag")))
                .thenReturn(new OidcClaims("sub-old-flag", "oldflag@example.com", true, "Old Flag", null, null, null));

        AuthResponseDto linked = oAuthService.login(OAuthProvider.GOOGLE, bareRequest("token-old-flag"), null, null);
        AuthResponseDto again = oAuthService.login(OAuthProvider.GOOGLE, bareRequest("token-old-flag"), null, null);

        assertFalse(linked.isNewAccount());
        assertFalse(again.isNewAccount());
    }
```

Add `import static org.junit.jupiter.api.Assertions.assertFalse;` if the class doesn't have it.

- [ ] **Step 2: Write the failing register test**

```java
package event_social_media.controller.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.Random;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AuthControllerNewAccountTest {

    private static final Random RANDOM = new Random();

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    @Test
    void register_saysTheAccountIsNew() throws Exception {
        // Its own client address, so the per-IP sign-up limit other classes use up never applies.
        String address = "10.43." + RANDOM.nextInt(256) + "." + RANDOM.nextInt(256);
        Map<String, Object> body = Map.of(
                "email", "new-" + UUID.randomUUID() + "@example.com", "password", "password123",
                "firstName", "New", "lastName", "Account",
                "acceptedGuidelinesVersion", "2026-09-30", "acceptedTermsVersion", "2026-11-30", "adultConfirmed", true);

        mockMvc.perform(post("/api/auth/register")
                        .with(request -> {
                            request.setRemoteAddr(address);
                            return request;
                        })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.newAccount").value(true));
    }
}
```

The guidelines and terms versions are the ones `AuthControllerSignupSourceTest` uses. If that test has moved on to newer versions by the time you run this, copy its values.

- [ ] **Step 3: Run them to make sure they fail**

Run: `./gradlew test --tests "event_social_media.service.auth.OAuthServiceTest" --tests "event_social_media.controller.auth.AuthControllerNewAccountTest"`
Expected: compilation failure, `isNewAccount()` not found.

- [ ] **Step 4: Add the field**

In `AuthResponseDto`, after `createdAt`:

```java
    /**
     * True only when this request created the account: a registration, or an OAuth sign-in with no
     * account yet. The browser reports a sign-up to the ad pixels on it (KAN-331). False on refresh.
     */
    private boolean newAccount;
```

`@Builder` leaves it false unless set, so `issueTokens`, refresh and guest sessions need no change.

- [ ] **Step 5: Set it on register**

In `AuthController.register`, after `AuthResponseDto response = authService.register(dto);`:

```java
        response.setNewAccount(true);
```

- [ ] **Step 6: Set it on OAuth**

In `OAuthService`, add `import java.util.concurrent.atomic.AtomicBoolean;`. Change `login` and `resolveOrCreateUser`:

```java
    public AuthResponseDto login(OAuthProvider provider, OAuthLoginRequestDto dto, String ipAddress, String userAgent) {
        OidcClaims claims = oidcIdTokenVerifier.verify(provider, dto.getIdToken());

        return new TransactionTemplate(transactionManager).execute(tx -> {
            AtomicBoolean created = new AtomicBoolean(false);
            User user = identityRepository.findByProviderAndProviderSubject(provider, claims.sub())
                    .map(UserOAuthIdentity::getUser)
                    .orElseGet(() -> resolveOrCreateUser(provider, claims, dto, created));

            if (user.getStatus() != AccountStatus.ACTIVE) {
                throw new AccountNotActiveException(user.getStatus().name());
            }

            AuthResponseDto response = authService.issueTokens(user, ipAddress, userAgent);
            response.setNewAccount(created.get());
            return response;
        });
    }

    private User resolveOrCreateUser(OAuthProvider provider, OidcClaims claims, OAuthLoginRequestDto dto,
                                     AtomicBoolean created) {
        // ... the two existing checks, unchanged ...

        User user = userRepository.findByEmail(claims.email())
                .map(existing -> linkAndVerify(existing, claims))
                .orElseGet(() -> {
                    created.set(true);
                    return createNewUser(claims, dto);
                });

        linkIdentity(user, provider, claims);
        return user;
    }
```

Keep the two `if` checks at the top of `resolveOrCreateUser` exactly as they are.

- [ ] **Step 7: Run the tests to make sure they pass**

Run: `./gradlew test --tests "event_social_media.service.auth.*" --tests "event_social_media.controller.auth.*"`
Expected: PASS, the existing auth tests included.

- [ ] **Step 8: Commit**

```bash
git add src/main/java/event_social_media/dto/auth/AuthResponseDto.java src/main/java/event_social_media/controller/auth/AuthController.java src/main/java/event_social_media/service/auth/OAuthService.java src/test/java/event_social_media/service/auth/OAuthServiceTest.java src/test/java/event_social_media/controller/auth/AuthControllerNewAccountTest.java
git commit -m "KAN-331: sign-in responses say when the account is new

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 10: Full check and PR

- [ ] **Step 1: Run every test**

Run in the background, since it takes several minutes: `./gradlew test`
Expected: BUILD SUCCESSFUL. A failure in a test this plan didn't touch: bring the branch up to date with `origin/staging` and rerun before investigating.

- [ ] **Step 2: Bring the branch up to date and push**

```bash
git fetch origin staging
git merge origin/staging
./gradlew test
git push -u origin claude/kan-331-tiktok-events-api
```

- [ ] **Step 3: Open the PR into `staging`**

Title: `KAN-331: TikTok Events API purchases`. Body: what it adds, the new env vars (Railway Prod only, set by the owner), the one change from the spec (match saved by the controller), and the storywall PR that depends on it. Name no other Jira key. End with the Claude Code line.

---

## Self-review notes

- Spec Part 2 coverage: config (Task 1), checkout input (Tasks 3–4), storage (Task 2), sending (Tasks 5–7), cleanup (Task 8), new-account flag (Task 9). Error handling: the recorder and listener never throw, and the client never throws.
- Names used across tasks: `OrderAdMatchRecorder.record(UUID, AdTrackingDto, HttpServletRequest)`, `TikTokPurchasePayload.build(String, String, Purchase)`, `TikTokEventsClient.send(Map) → boolean`, `OrderAdMatchRepository.deleteCreatedBefore(OffsetDateTime) → int`.
- Task 4 step 3 copies its sign-in and event setup from `ExtensionCheckoutControllerTest`.
