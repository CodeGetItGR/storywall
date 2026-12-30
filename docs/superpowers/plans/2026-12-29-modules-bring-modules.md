# Modules that bring other modules Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A plan with the invitation always has Schedule and RSVP, and a plan with Posts always has Gallery and Schedule, whatever the admin ticked.

**Architecture:** One backend class, `IncludedModules`, holds the rule. It is applied where a plan's modules are stored and where an event's own unlocks are read, so every gate, plan card and report sees the full set. A migration brings existing plans and events up to it. The admin's forms show the same rule as a locked switch, from one small frontend helper.

**Tech Stack:** Spring Boot, JPA, Flyway, JUnit (guestwall-be); Next.js App Router, TanStack Query, next-intl, Vitest, Storybook (storywall).

**Spec:** [2026-12-29-invitation-brings-its-modules-design.md](../specs/2026-12-29-invitation-brings-its-modules-design.md)

**The set, in building order:** this plan, then [backend](2026-12-29-no-broken-plan-backend.md),
[host screens](2026-12-29-no-broken-plan-host.md) and [admin](2026-12-29-no-broken-plan-admin.md), then
[check and release](2026-12-29-plan-rules-check-and-release.md).

## Rules for the backend tasks (A)

- Not merged before the December release is live. Push only when the owner says so.
- Test first: write it, see it fail, write the code, see it pass, commit by file name.
- Work only in the worktree named below. The main checkout is shared with other sessions.
- Never edit a migration that exists. Number clashes (migration, error code) are checked again before the merge.
- One Gradle run at a time.

## Rules for the frontend tasks (D)

- Not merged before the December release is live. Push only when the owner says so.
- Test first: write it, see it fail, write the code, see it pass, commit by file name. Never `git add -A`, never a bare `git stash`.
- Only the approved words, in both languages. Everything else reuses a key that exists.
- No plain logic in components: it goes to a hook or `lib/`. A JSX comment above every section. Class lists with `cn()`.
- Never `npm run dev` here. The dev server is `npx next dev --webpack -p <port>`; `git checkout -- AGENTS.md` after it.

---

## Part 1, backend: a module brings what it needs (tasks A1 to A10)

Repo: guestwall-be, worktree `C:/Users/User/IdeaProjects/esm-plan-rules`. Every command runs there.
`J` = `src/main/java/event_social_media`, `T` = `src/test/java/event_social_media`.

- The worktree doesn't exist yet. If nobody made it:
  `git -C C:/Users/User/IdeaProjects/event_social_media fetch origin` and
  `git -C C:/Users/User/IdeaProjects/event_social_media worktree add C:/Users/User/IdeaProjects/esm-plan-rules -b claude/plan-rules origin/staging`.
- Line numbers are those of `origin/staging` a1d763ac. An earlier task moves some of them, so match on the quoted lines.
- The rule: Posts brings Gallery and Schedule. Save my date (the invitation) brings Schedule and RSVP.
- Order: A1, A2, A3, A4, A5, A6, A7, A8, A9, A10. Every task leaves the tests green.
  A2 to A7 need A1. A5, A6 and A7 also need A4. A8 needs the test helper made in A2. A9 needs only A1's list. A10 is last.
- Commit locally after each task. Never push without the owner's word.
- The check by hand and the release are tasks G1 to G4 in
  [plan-rules-check-and-release](2026-12-29-plan-rules-check-and-release.md).
- Most tests run on H2. Two files need Docker (`ModuleUsagePostgresTest` in A7, `IncludedModulesMigrationTest` in A9)
  and skip themselves without it. Set `DOCKER_HOST` as their commands show, and check that they didn't skip.

### Places checked

Every reader of a plan's modules, an add-on's module or an admin's grant.

| Place | Change | Why |
|---|---|---|
| `PlanTierService.setModules` (both), 563-628 | A2 | Stores the rule's result; the audit entry and the events follow what really changed. |
| `PlanTierService.create`, 112-154 | no | Seeds every supported module that isn't opt-in. Gallery, Schedule and RSVP aren't opt-in (A1 has a test for it). |
| `PlanTierService.cloneModuleKeys`, 698-712 | A3 | A copy gets the rule too, and doesn't keep Schedule and RSVP without the invitation. |
| `PlanTierService`, upgrade check, 448-449 | no | Compares stored plans, which already hold the rule's result. |
| `ModuleUnlocks.keysFor`, 21-23 | A4 | The one place the module gates read unlocks from. |
| `EventModuleGrantRepository.findUnlockedModuleKeysByEventId`, 26-32 | no | Stays the raw list. `keysFor` adds to it, and A6 needs it raw. |
| `EventAddonRepository.findGrantedModuleKeysByEventId`, 36-40 | no | Raw list. Its only caller is `AdminEventService.detail`, changed in A4. |
| `AdminEventService.detail`, 125-126 | A4 | Shows where a brought module comes from. Grant and revoke call `syncToPlan`, which reads `keysFor`. |
| `AdminEventService.setConfigOverride`, 309-313 | no | Reads `keysFor`: a brought module counts as covered, so an override makes no grant of its own. |
| `EventModuleSyncService.syncToPlan`, 50-75 | no | Reads `keysFor`. |
| `EventModuleSyncService.syncPlanModules`, 98-100, and `findSwitchedOnByPlanAlone` | A5 | A module the plan loses stays on for an event whose own unlock brings it. |
| `QrLinkRepository`, 70-84, and `GuestJoinPolicy:41` | no | Ask for `posts` or `save_my_date`. Nothing brings those. |
| `EventModuleGates:86-91`, `ModuleAvailabilityService:265, 398` | no | Read `keysFor`. |
| `EventAddonService.unlockRefusal`, 188-218 | no | Line 207 reads `keysFor`, so RSVP is refused once the invitation is held. |
| `EventAddonService.activationAddons`, 117-138, and `dropUnchargedUnlocks`, 146-154 | A6 | A draft holding the invitation and RSVP pays only for the invitation. |
| `EventAddonService`: `reconcileActivationAddons` 412-445, `grantModuleUnlocks` 380-394, `revokeModuleUnlocks` 456-471, `deactivate` 530-553 | no | Work on rows by service, then call `syncToPlan`. |
| `EventBillingQueryService.freeOnDraft`, 103-108 | A6 | The draft's billing must not list a price that isn't charged. |
| `CheckoutService.requireModuleUnlocks`, 692-721 | A6 | The invitation and RSVP in one checkout are two add-ons for one module. |
| `CheckoutService:965` | no | Names the modules of the stored plan. |
| `BillingService.moduleUnlocksApply` 657-677, `paidAddonsCanBeGrantedBack` 405-433 | no | An RSVP order that settles after the invitation is refunded, through `keysFor`. |
| `PaidServiceCatalogService`, 197-219 | no | Reads the stored plan's modules. `opensOn` asks for `posts`. |
| `ModuleUsageRepository.SCOPE`, 48-53 | A7 | Own SQL for "module on". Without the rule the admin's usage numbers leave these events out. |
| `ShownEventFields`, 34-64 | A8 | The feed's Schedule block needs the sessions. |
| `EventTypeModuleService:80-81`, `EventCapabilities:34-97`, `EventService:245, 254, 448`, `GiftHandoverService:406`, `PartnerVendorOfferService:133`, `PlanTierModuleConfigService` | no | Read the stored plan or the gates. |
| `EventSessionService:296, 301`, `InvitationEventLink:59` (KAN-328) | no | The spec keeps them. |
| `PlanCatalogBootstrap:103-113` | no | Seeds plans with every supported module that isn't opt-in, except Quiz & Polls. |
| `DevDataSeeder:95, 323-325`, `LoadTestDataSeeder:115, 256-258` | no | Use the bootstrap's plans and switch every module row on. |

---

### Task A1: IncludedModules

**Files:**
- Create: `J/service/platform/IncludedModules.java`
- Test: `T/service/platform/IncludedModulesTest.java`

- [ ] **Step 1: Write the failing test**

```java
package event_social_media.service.platform;

import event_social_media.model.event.ModuleKey;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class IncludedModulesTest {

    @Test
    void postsBringTheGalleryAndTheSchedule() {
        assertThat(IncludedModules.with(List.of("posts"))).containsExactly("posts", "gallery", "schedule");
    }

    @Test
    void theInvitationBringsTheScheduleAndRsvp() {
        assertThat(IncludedModules.with(List.of("save_my_date"))).containsExactly("save_my_date", "schedule", "rsvp");
    }

    @Test
    void theKeysKeepTheirOrder_andWhatTheyBringComesAfter() {
        assertThat(IncludedModules.with(List.of("save_my_date", "wishbook", "posts")))
                .containsExactly("save_my_date", "wishbook", "posts", "gallery", "schedule", "rsvp");
        assertThat(IncludedModules.with(List.of("schedule", "posts"))).containsExactly("schedule", "posts", "gallery");
    }

    @Test
    void otherModulesBringNothing() {
        assertThat(IncludedModules.with(List.of("wishbook", "gallery", "schedule", "rsvp")))
                .containsExactly("wishbook", "gallery", "schedule", "rsvp");
        assertThat(IncludedModules.with(List.of())).isEmpty();
    }

    @Test
    void bringersOf_namesPostsFirst() {
        assertThat(IncludedModules.bringersOf("schedule")).containsExactly("posts", "save_my_date");
        assertThat(IncludedModules.bringersOf("rsvp")).containsExactly("save_my_date");
        assertThat(IncludedModules.bringersOf("gallery")).containsExactly("posts");
        assertThat(IncludedModules.bringersOf("posts")).isEmpty();
    }

    @Test
    void onPlan_leavesOutABroughtModuleTheTypeDoesNotSupport_butKeepsOneAskedFor() {
        assertThat(IncludedModules.onPlan(Set.of(), Set.of("posts"), Set.of("gallery")))
                .containsExactlyInAnyOrder("posts", "schedule");
        assertThat(IncludedModules.onPlan(Set.of(), Set.of("posts", "gallery"), Set.of("gallery")))
                .containsExactlyInAnyOrder("posts", "gallery", "schedule");
    }

    @Test
    void onPlan_theLastOfPostsAndTheInvitationTakesScheduleAndRsvpAlong_notTheGallery() {
        assertThat(IncludedModules.onPlan(Set.of("posts", "save_my_date"),
                Set.of("gallery", "schedule", "rsvp", "wishbook"), Set.of()))
                .containsExactlyInAnyOrder("gallery", "wishbook");
    }

    @Test
    void onPlan_whileOneOfThemStays_nothingLeaves() {
        assertThat(IncludedModules.onPlan(Set.of("posts", "save_my_date"), Set.of("save_my_date", "gallery"), Set.of()))
                .containsExactlyInAnyOrder("save_my_date", "gallery", "schedule", "rsvp");
        assertThat(IncludedModules.onPlan(Set.of("posts", "save_my_date"), Set.of("posts", "rsvp"), Set.of()))
                .containsExactlyInAnyOrder("posts", "gallery", "schedule", "rsvp");
    }

    @Test
    void onPlan_aPlanThatHadNeitherKeepsItsSchedule() {
        assertThat(IncludedModules.onPlan(Set.of("schedule", "wishbook"), Set.of("schedule"), Set.of()))
                .containsExactly("schedule");
    }

    /** A new plan starts with every supported module that isn't opt-in, so it never lacks a brought one. */
    @Test
    void whatIsBroughtIsNeverOptIn() {
        assertThat(IncludedModules.with(List.of("posts", "save_my_date")).stream()
                .filter(key -> !IncludedModules.bringersOf(key).isEmpty()))
                .containsExactlyInAnyOrder("gallery", "schedule", "rsvp")
                .noneMatch(ModuleKey::isOptInPerPlan);
    }
}
```

- [ ] **Step 2: Run it, see it fail**

`./gradlew test --tests "event_social_media.service.platform.IncludedModulesTest"`

Expected: compilation fails, `cannot find symbol ... IncludedModules`.

- [ ] **Step 3: Write the code**

`J/service/platform/IncludedModules.java`:

```java
package event_social_media.service.platform;

import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static event_social_media.model.event.ModuleKey.GALLERY;
import static event_social_media.model.event.ModuleKey.POSTS;
import static event_social_media.model.event.ModuleKey.RSVP;
import static event_social_media.model.event.ModuleKey.SAVE_MY_DATE;
import static event_social_media.model.event.ModuleKey.SCHEDULE;

/**
 * The modules another module brings with it (owner, 2026-12-29): posts the gallery and the schedule, the
 * invitation the schedule and RSVP. It holds for a plan, an add-on and an admin's grant alike.
 *
 * <p>SQL can't call this: {@code ModuleUsageRepository} and {@code V244} name the same pairs.
 */
public final class IncludedModules {

    /** Posts first. Nothing brought brings anything itself, so one pass is enough. */
    private static final List<Map.Entry<String, List<String>>> BROUGHT = List.of(
            Map.entry(POSTS.getKey(), List.of(GALLERY.getKey(), SCHEDULE.getKey())),
            Map.entry(SAVE_MY_DATE.getKey(), List.of(SCHEDULE.getKey(), RSVP.getKey())));

    private IncludedModules() {
    }

    /** The same keys in their order, then what they bring. */
    public static Set<String> with(Collection<String> moduleKeys) {
        Set<String> keys = new LinkedHashSet<>(moduleKeys);
        for (Map.Entry<String, List<String>> rule : BROUGHT) {
            if (keys.contains(rule.getKey())) {
                keys.addAll(rule.getValue());
            }
        }
        return keys;
    }

    /** The modules that bring this one, posts first; empty when none does. */
    public static Set<String> bringersOf(String moduleKey) {
        Set<String> bringers = new LinkedHashSet<>();
        for (Map.Entry<String, List<String>> rule : BROUGHT) {
            if (rule.getValue().contains(moduleKey)) {
                bringers.add(rule.getKey());
            }
        }
        return bringers;
    }

    /**
     * What a plan stores when {@code requested} is saved over {@code before}: the request with what it brings,
     * without a brought module the event type doesn't support. When the last of posts and the invitation goes, the
     * schedule and RSVP go with it. The gallery stays: it works on its own.
     */
    public static Set<String> onPlan(Set<String> before, Set<String> requested, Set<String> unsupported) {
        Set<String> keys = with(requested);
        keys.removeIf(key -> unsupported.contains(key) && !requested.contains(key));
        if (hasBringer(before) && !hasBringer(keys)) {
            keys.removeAll(Set.of(SCHEDULE.getKey(), RSVP.getKey()));
        }
        return keys;
    }

    private static boolean hasBringer(Set<String> moduleKeys) {
        return BROUGHT.stream().anyMatch(rule -> moduleKeys.contains(rule.getKey()));
    }
}
```

- [ ] **Step 4: Run it, see it pass**

`./gradlew test --tests "event_social_media.service.platform.IncludedModulesTest"`

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/service/platform/IncludedModules.java src/test/java/event_social_media/service/platform/IncludedModulesTest.java
git commit -m "Name the modules that posts and the invitation bring

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task A2: a saved plan holds what its modules bring

Needs A1.

**Files:**
- Modify: `J/service/platform/PlanTierService.java:569, 572, 612-617, 625-626`
- Test: `T/service/platform/PlanTierModulesTest.java`, `T/controller/audit/AdminAuditTrailTest.java`,
  `T/controller/event/PublicFeedControllerTest.java`
- Tests whose expectation changes: `T/service/platform/PlanTierModulesTest.java:89, 96`,
  `T/service/platform/ModuleUnlockAvailabilityTest.java:175`, `T/service/event/EventSessionSaveMyDateTest.java:62, 76`,
  `T/controller/audit/AdminAuditTrailTest.java:101`, `T/controller/billing/DraftAddonOpenCheckoutTest.java`,
  `T/service/billing/ModuleUnlockCheckoutServiceTest.java`

- [ ] **Step 1: Write the failing tests**

`T/service/platform/PlanTierModulesTest.java`. Add the imports next to the other `event_social_media` ones:

```java
import event_social_media.model.platform.ModuleApplicability;
import event_social_media.model.platform.PlatformEventTypeModule;
import event_social_media.repository.platform.PlatformEventTypeModuleRepository;
```

Add before the closing brace (line 207):

```java

    // ---- what a module brings with it ------------------------------------------

    @Autowired
    private PlatformEventTypeModuleRepository platformEventTypeModuleRepository;

    private Set<String> saved(String... moduleKeys) {
        planTierService.setModules(eventPlanId(), Set.of(moduleKeys));
        return planTierRepository.findById(eventPlanId()).orElseThrow().getModuleKeys();
    }

    @Test
    void setModules_addsWhatTheInvitationBrings_andKeepsItWhenLeftOut() {
        Set<String> whole = Set.of("save_my_date", "schedule", "rsvp");
        assertEquals(whole, saved("save_my_date"));
        assertEquals(whole, saved("save_my_date", "schedule"), "RSVP stays while the invitation does");
    }

    @Test
    void setModules_takingTheLastOfPostsAndTheInvitation_takesScheduleAndRsvpToo_butNotTheGallery() {
        saved("posts", "save_my_date");
        assertEquals(Set.of("gallery", "wishbook"), saved("gallery", "schedule", "rsvp", "wishbook"));
    }

    @Test
    void setModules_takingOneOfThem_leavesWhatItBrought() {
        saved("posts", "save_my_date");
        assertEquals(Set.of("save_my_date", "gallery", "schedule", "rsvp"), saved("save_my_date", "gallery"));
        saved("posts", "save_my_date");
        assertEquals(Set.of("posts", "gallery", "schedule", "rsvp"), saved("posts", "gallery", "schedule", "rsvp"));
    }

    @Test
    void setModules_doesNotAddABroughtModuleTheEventTypeDoesNotSupport() {
        PlatformEventTypeModule schedule = platformEventTypeModuleRepository
                .findByEventTypeKeyAndModuleKey("WEDDING", "schedule").orElseThrow();
        schedule.setApplicability(ModuleApplicability.UNSUPPORTED);
        platformEventTypeModuleRepository.saveAndFlush(schedule);

        assertEquals(Set.of("wishbook"), saved("wishbook"));
        assertEquals(Set.of("save_my_date", "rsvp"), saved("save_my_date"));
    }

    @Test
    void setModules_switchesWhatAModuleBringsOnForThePlansEvents() {
        Event live = liveEvent();
        UUID planId = live.getPlanTier().getId();
        planTierService.setModules(planId, Set.of("wishbook"));
        assertFalse(row(live, "rsvp").getIsEnabled());

        planTierService.setModules(planId, Set.of("save_my_date"));

        assertTrue(moduleAvailabilityService.isAvailable(live.getId(), "schedule"));
        assertTrue(moduleAvailabilityService.isAvailable(live.getId(), "rsvp"));
    }
```

`T/controller/audit/AdminAuditTrailTest.java`, after line 112:

```java

    @Test
    void whatAModuleBringsIsLoggedAsAddedToo_andLeavingItOutAgainLogsNothing() throws Exception {
        PlanTier plan = basic();
        plan.getModuleKeys().removeAll(Set.of("rsvp", "schedule"));
        planTierRepository.saveAndFlush(plan);
        Set<String> keys = new LinkedHashSet<>(plan.getModuleKeys());
        keys.add("save_my_date");
        String body = objectMapper.writeValueAsString(Map.of("moduleKeys", keys));

        for (int save = 0; save < 2; save++) {
            mockMvc.perform(put("/api/admin/plan-tiers/{id}/modules", plan.getId())
                            .with(authentication(auth)).contentType(MediaType.APPLICATION_JSON).content(body))
                    .andExpect(status().isOk());
        }

        assertThat(audit(plan.getId(), AdminAuditAction.PLAN_MODULES_CHANGED)).singleElement()
                .satisfies(row -> assertThat(row.getDetails())
                        .containsEntry("added", List.of("rsvp", "save_my_date", "schedule"))
                        .containsEntry("removed", List.of()));
    }
```

`T/controller/event/PublicFeedControllerTest.java`, the reply test the spec asks for. New imports:

```java
import event_social_media.dto.platform.PlanTierRequestDto;
import event_social_media.model.event.EventSession;
import event_social_media.model.platform.PlanScope;
import event_social_media.model.platform.PlanTier;
import event_social_media.repository.event.EventSessionRepository;
import event_social_media.repository.platform.PlanTierRepository;
import event_social_media.service.platform.PlanTierService;
```

and `import java.util.Set;` and `import java.util.UUID;` after `import java.util.Map;`. After line 63 (`imageRepository`):

```java
    @Autowired private PlanTierService planTierService;
    @Autowired private PlanTierRepository planTierRepository;
    @Autowired private EventSessionRepository eventSessionRepository;
```

After line 67 (`private Event event;`):

```java
    private UUID ownPlanId;
```

In `cleanUp()`, after line 82. This class commits what it writes and every test class shares the database, and
`SaveMyDateModuleSeedingTest` checks that no plan lists `save_my_date`, so the plan has to go:

```java
        if (ownPlanId != null) {
            putOnPlan(event.getPlanTier().getId(), event.getCoverageOption().getId());
            for (String table : List.of("plan_coverage_options", "plan_tier_module_configs", "plan_tier_modules")) {
                jdbc.update("delete from " + table + " where plan_tier_id = ?", ownPlanId);
            }
            jdbc.update("delete from plan_tiers where id = ?", ownPlanId);
        }
```

After `cleanUp()` (line 83):

```java

    private void putOnPlan(UUID planId, UUID coverageOptionId) {
        jdbc.update("update events set plan_tier_id = ?, coverage_option_id = ? where id = ?",
                planId, coverageOptionId, event.getId());
        eventModuleGates.evictOnWrite(event.getId());
    }

    /** A plan of its own for the event, saved in the admin with only the invitation picked. */
    private void putOnAPlanSavedWithOnlyTheInvitation() {
        PlanTierRequestDto dto = new PlanTierRequestDto();
        dto.setCode("LITE-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        dto.setScope(PlanScope.EVENT);
        dto.setName("Invitation test plan");
        dto.setSortOrder(999);
        dto.setIsDefault(false);
        dto.setIsAssignable(true);
        dto.setIsPublic(false);
        dto.setEventTypeKey("WEDDING");
        ownPlanId = planTierService.create(dto).getId();
        planTierService.setModules(ownPlanId, Set.of("save_my_date"));
        PlanTier plan = planTierRepository.findById(ownPlanId).orElseThrow();
        putOnPlan(ownPlanId, fixtures.addInitialOption(plan, 12, 0L).getId());
    }

    /** A session that asks guests for their own answer. */
    private EventSession newSession(String title) {
        EventSession session = new EventSession();
        session.setEvent(event);
        session.setTitle(title);
        session.setDisplayOrder(0);
        session.setStartAt(event.getStartAt());
        session.setRsvpEnabled(true);
        return eventSessionRepository.save(session);
    }
```

After `aGuestsRsvp_landsOnTheEvent()`:

```java

    /** The whole path the rule is for: a plan saved with the invitation alone takes replies and session answers. */
    @Test
    void anInvitationOnlyPlan_takesASignedOutGuestsReply_withItsSessionAnswers() throws Exception {
        putOnAPlanSavedWithOnlyTheInvitation();
        UUID sessionId = newSession("Ceremony").getId();
        String token = joinToken();

        mockMvc.perform(guest(get("/api/public/feed/" + token))).andExpect(status().isOk())
                .andExpect(jsonPath("$.rsvpOpen").value(true))
                .andExpect(jsonPath("$.event.rsvp.sessions[0].id").value(sessionId.toString()));

        Map<String, Object> answered = new HashMap<>(reply());
        answered.put("sessionAnswers", List.of(Map.of("sessionId", sessionId, "attending", true)));
        mockMvc.perform(guest(post("/api/public/feed/" + token + "/rsvp")).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(answered)))
                .andExpect(status().isNoContent());

        assertThat(rsvpCount()).isEqualTo(1L);
        assertThat(jdbc.queryForObject("select count(*) from rsvp_session_responses where event_session_id = ? "
                + "and is_attending = true", Long.class, sessionId)).isEqualTo(1L);
    }
```

- [ ] **Step 2: Run them, see them fail**

`./gradlew test --tests "event_social_media.service.platform.PlanTierModulesTest" --tests "event_social_media.controller.audit.AdminAuditTrailTest" --tests "event_social_media.controller.event.PublicFeedControllerTest"`

Expected: the five new `setModules_*` tests fail (for example `expected: <[save_my_date, schedule, rsvp]> but was: <[save_my_date]>`),
the audit test finds `added` = `[save_my_date]`, and the reply test fails at `$.rsvpOpen` (`expected:<true> but was:<false>`).

- [ ] **Step 3: Write the code**

`J/service/platform/PlanTierService.java`, the audited overload, line 569 and line 572:

```java
        Set<String> added = new TreeSet<>(moduleKeys);
```
→
```java
        // What was stored, not what was asked for: a module brings others.
        Set<String> added = new TreeSet<>(saved.getModuleKeys());
```

```java
        removed.removeAll(moduleKeys);
        if (!added.isEmpty() || !removed.isEmpty()) {
```
→
```java
        removed.removeAll(saved.getModuleKeys());
        if (!added.isEmpty() || !removed.isEmpty()) {
```

The plain overload, lines 612-617:

```java
        Set<String> added = new TreeSet<>(moduleKeys);
        added.removeAll(plan.getModuleKeys());
        Set<String> removed = new TreeSet<>(plan.getModuleKeys());
        removed.removeAll(moduleKeys);

        plan.setModuleKeys(new LinkedHashSet<>(moduleKeys));
```
→
```java
        Set<String> stored = IncludedModules.onPlan(plan.getModuleKeys(), moduleKeys, unsupported);
        Set<String> added = new TreeSet<>(stored);
        added.removeAll(plan.getModuleKeys());
        Set<String> removed = new TreeSet<>(plan.getModuleKeys());
        removed.removeAll(stored);

        plan.setModuleKeys(stored);
```

Lines 625-626:

```java
        log.info("Plan catalog: plan {}/{} now includes modules {}",
                saved.getCode(), saved.getScope(), moduleKeys);
```
→
```java
        log.info("Plan catalog: plan {}/{} now includes modules {}",
                saved.getCode(), saved.getScope(), stored);
```

`IncludedModules` is in the same package. `LinkedHashSet` stays imported: `create` and `cloneModuleKeys` use it.

Existing tests whose expectation changes. The spec asks for each: a plan with Posts always has Gallery and Schedule,
so a test can no longer save one without them.

`T/service/platform/PlanTierModulesTest.java:89`

```java
        assertEquals(Set.of("posts", "theme"), planTierRepository.findById(id).orElseThrow().getModuleKeys());
```
→
```java
        assertEquals(Set.of("posts", "theme", "gallery", "schedule"),
                planTierRepository.findById(id).orElseThrow().getModuleKeys());
```

`T/service/platform/PlanTierModulesTest.java:96`

```java
        assertEquals(Set.of("posts", "gallery"), plan.getModuleKeys());
```
→
```java
        assertEquals(Set.of("posts", "gallery", "schedule"), plan.getModuleKeys());
```

`T/service/platform/ModuleUnlockAvailabilityTest.java:175` (the plan there is saved as `{posts}`, which now has the
gallery; RSVP is a module neither the plan nor the Stories add-on covers):

```java
        assertFalse(moduleAvailabilityService.isAvailable(event.getId(), "gallery"),
```
→
```java
        assertFalse(moduleAvailabilityService.isAvailable(event.getId(), "rsvp"),
```

`T/service/event/EventSessionSaveMyDateTest.java:76` (an event without Schedule and without the invitation can't have Posts):

```java
        planTierService.setModules(event.getPlanTier().getId(), Set.of("posts"));
```
→
```java
        planTierService.setModules(event.getPlanTier().getId(), Set.of("wishbook"));
```

`T/service/event/EventSessionSaveMyDateTest.java:62`. The test stays green as it is, but would no longer show that the
KAN-328 check works alone. Add after line 62:

```java
        // Without the schedule the invitation brings, so that Save my date alone is what lets the host in.
        event.getPlanTier().getModuleKeys().remove("schedule");
```

`T/controller/audit/AdminAuditTrailTest.java:101` (the first key is Posts; taking it off takes Schedule and RSVP too):

```java
        String removed = keys.stream().filter(k -> !k.equals("gallery")).findFirst().orElseThrow();
```
→
```java
        String removed = "wishbook";
```

`T/controller/billing/DraftAddonOpenCheckoutTest.java` (lines 61, 72, 75, 100, 104, 119) and
`T/service/billing/ModuleUnlockCheckoutServiceTest.java` (lines 90, 97, 99, 106, 114, 124, 134, 175, 176, 218, 219, 221,
256, 259, 261, 343, 350, 356, 393, 399, 402, 437, 442, 443, 489) sell a gallery add-on to an event with Posts. That can't
happen any more, so the second add-on becomes the wishbook. Every "gallery" in both files is that add-on; the
assertions stay as they are:

```bash
sed -i 's/gallery/wishbook/g' src/test/java/event_social_media/controller/billing/DraftAddonOpenCheckoutTest.java src/test/java/event_social_media/service/billing/ModuleUnlockCheckoutServiceTest.java
git diff --stat
```

- [ ] **Step 4: Run them, see them pass**

```bash
./gradlew test --tests "event_social_media.service.platform.*" --tests "event_social_media.service.event.*" --tests "event_social_media.service.billing.*" --tests "event_social_media.controller.audit.*" --tests "event_social_media.controller.billing.*" --tests "event_social_media.controller.event.*" --tests "event_social_media.service.invitation.*"
```

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/service/platform/PlanTierService.java src/test/java/event_social_media/service/platform/PlanTierModulesTest.java src/test/java/event_social_media/service/platform/ModuleUnlockAvailabilityTest.java src/test/java/event_social_media/service/event/EventSessionSaveMyDateTest.java src/test/java/event_social_media/controller/audit/AdminAuditTrailTest.java src/test/java/event_social_media/controller/billing/DraftAddonOpenCheckoutTest.java src/test/java/event_social_media/service/billing/ModuleUnlockCheckoutServiceTest.java src/test/java/event_social_media/controller/event/PublicFeedControllerTest.java
git commit -m "Save a plan with what its modules bring

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task A3: a copied plan holds what its modules bring

Needs A1 and A2.

**Files:**
- Modify: `J/service/platform/PlanTierService.java:698-712`
- Test: `T/service/platform/PlanTierDuplicateTest.java`

- [ ] **Step 1: Write the failing test**

Add `import java.util.LinkedHashSet;` before `import java.util.List;` and `import java.util.Set;` after
`import java.util.Map;`. After line 108:

```java

    /** The source was stored before the rule, with the invitation alone. */
    @Test
    void duplicating_givesTheCopyWhatItsModulesBring() {
        PlanTier source = weddingBasic();
        source.setModuleKeys(new LinkedHashSet<>(Set.of("save_my_date")));
        planTierRepository.saveAndFlush(source);

        PlanTierResponseDto clone = planTierService.duplicate(source.getId(), oneCloneTo("BAPTISM")).get(0);

        assertThat(clone.getModuleKeys()).contains("save_my_date", "schedule", "rsvp");
    }

    @Test
    void duplicating_toATypeWithoutTheInvitation_leavesWhatItBroughtBehind() {
        PlanTier source = weddingBasic();
        planTierService.setModules(source.getId(), Set.of("save_my_date"));

        PlanTierResponseDto clone = planTierService.duplicate(source.getId(), oneCloneTo("SOCIAL_EVENT")).get(0);

        assertThat(clone.getModuleKeys()).doesNotContain("save_my_date", "schedule", "rsvp");
    }

    @Test
    void duplicating_toATypeWithoutTheInvitation_keepsScheduleAndRsvpBesidePosts() {
        PlanTier source = weddingBasic();
        planTierService.setModules(source.getId(), Set.of("posts", "save_my_date"));

        PlanTierResponseDto clone = planTierService.duplicate(source.getId(), oneCloneTo("SOCIAL_EVENT")).get(0);

        assertThat(clone.getModuleKeys()).contains("posts", "gallery", "schedule", "rsvp").doesNotContain("save_my_date");
    }
```

- [ ] **Step 2: Run it, see it fail**

`./gradlew test --tests "event_social_media.service.platform.PlanTierDuplicateTest"`

Expected: the first two fail (`schedule` missing from the BAPTISM copy; `schedule` and `rsvp` found in the SOCIAL_EVENT
copy). The third passes already and guards the change.

- [ ] **Step 3: Write the code**

`J/service/platform/PlanTierService.java`, the javadoc at 698-699 and the last line of `cloneModuleKeys`, 711:

```java
    /** The source's modules minus what the target type does not support, plus what the target supports
     * and the source's type did not (theme on a WEDDING plan cloned to BAPTISM). */
```
→
```java
    /** The source's modules minus what the target type does not support, plus what the target supports
     * and the source's type did not (theme on a WEDDING plan cloned to BAPTISM), with what they bring.
     * An invitation plan copied to a type without the invitation leaves its schedule and RSVP behind. */
```

```java
        return keys;
```
→
```java
        return IncludedModules.onPlan(source.getModuleKeys(), keys, targetUnsupported);
```

Opt-in modules don't change: a copy still gains none on its own. Settings rows are made for every supported module
(`seedDuplicateModuleConfigs`), so a brought module has its row.

- [ ] **Step 4: Run it, see it pass**

`./gradlew test --tests "event_social_media.service.platform.PlanTierDuplicateTest"`

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/service/platform/PlanTierService.java src/test/java/event_social_media/service/platform/PlanTierDuplicateTest.java
git commit -m "Copy a plan with what its modules bring

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task A4: an add-on or a grant opens what its module brings

Needs A1 and A2.

**Files:**
- Modify: `J/service/platform/ModuleUnlocks.java:10-23`, `J/service/event/AdminEventService.java:37, 125-126`
- Test: `T/service/billing/EventAddonServiceTest.java`, `T/service/platform/ModuleUnlockAvailabilityTest.java`

- [ ] **Step 1: Write the failing tests**

`T/service/billing/EventAddonServiceTest.java`. New imports:

```java
import event_social_media.dto.event.admin.AdminEventDetailDto;
import event_social_media.service.event.AdminEventService;
```

Before the closing brace (line 350):

```java

    // ---- what the invitation brings --------------------------------------------

    @Autowired
    private AdminEventService adminEventService;

    /** Posts bring the schedule too, so it is taken out of the stored plan: here only the invitation can open it. */
    @Test
    void theInvitationAddonSwitchesTheScheduleAndRsvpOn_andTakingItOffSwitchesThemOff() {
        Event event = draftOn("posts");
        event.getPlanTier().getModuleKeys().remove("schedule");
        String code = fixtures.newModuleUnlock("save_my_date", 900).getCode();

        eventAddonService.activate(event.getId(), code);
        List<AdminEventDetailDto.Module> opened = adminEventService.detail(event.getId()).modules();
        for (String brought : List.of("schedule", "rsvp")) {
            assertTrue(opened.contains(new AdminEventDetailDto.Module(brought, true,
                    AdminEventDetailDto.ModuleSource.ADDON)), brought);
        }

        eventAddonService.deactivate(event.getId(), code, UUID.randomUUID());
        List<AdminEventDetailDto.Module> closed = adminEventService.detail(event.getId()).modules();
        for (String brought : List.of("schedule", "rsvp")) {
            assertTrue(closed.contains(new AdminEventDetailDto.Module(brought, false,
                    AdminEventDetailDto.ModuleSource.NONE)), brought);
        }
    }
```

`T/service/platform/ModuleUnlockAvailabilityTest.java`. New imports, plus `import java.util.List;` before `import java.util.Set;`:

```java
import event_social_media.dto.event.admin.AdminEventDetailDto;
import event_social_media.service.audit.AdminActor;
import event_social_media.service.event.AdminEventService;
```

After line 177:

```java

    @Autowired
    private AdminEventService adminEventService;

    @Test
    void anAdminsInvitationGrantOpensTheScheduleAndRsvp_andTakingItBackClosesThem() {
        planTierService.setModules(event.getPlanTier().getId(), Set.of("wishbook"));
        goLive();
        AdminActor admin = new AdminActor(fixtures.newAdmin().getId(), "203.0.113.7");

        AdminEventDetailDto granted = adminEventService.grantModule(event.getId(), "save_my_date", "Test", admin);
        for (String brought : List.of("schedule", "rsvp")) {
            assertTrue(moduleAvailabilityService.isAvailable(event.getId(), brought), brought);
            assertTrue(granted.modules().contains(new AdminEventDetailDto.Module(brought, true,
                    AdminEventDetailDto.ModuleSource.ADMIN_GRANT)), brought);
        }

        adminEventService.revokeModule(event.getId(), "save_my_date", admin);
        for (String brought : List.of("schedule", "rsvp")) {
            assertFalse(moduleAvailabilityService.isAvailable(event.getId(), brought), brought);
        }
    }
```

- [ ] **Step 2: Run them, see them fail**

`./gradlew test --tests "event_social_media.service.billing.EventAddonServiceTest" --tests "event_social_media.service.platform.ModuleUnlockAvailabilityTest"`

Expected: both new tests fail at their first `assertTrue` (`expected: <true> but was: <false>`).

- [ ] **Step 3: Write the code**

`J/service/platform/ModuleUnlocks.java`, lines 10-14 and 21-23:

```java
/**
 * The modules an event holds outside its plan: those a {@code MODULE_UNLOCK} add-on grants, and
 * those an admin granted for free ({@code EventModuleGrant}). Every module gate reads both through
 * here, so neither source can be forgotten by one of them.
 */
```
→
```java
/**
 * The modules an event holds outside its plan: those a {@code MODULE_UNLOCK} add-on grants, those an
 * admin granted for free ({@code EventModuleGrant}), and what either brings ({@link IncludedModules}).
 * Every module gate reads them through here, so no source can be forgotten by one of them.
 */
```

```java
        return eventModuleGrantRepository.findUnlockedModuleKeysByEventId(eventId);
```
→
```java
        return IncludedModules.with(eventModuleGrantRepository.findUnlockedModuleKeysByEventId(eventId));
```

`J/service/event/AdminEventService.java`: add `import event_social_media.service.platform.IncludedModules;` after line 37
(`EventUsage`). Lines 125-126:

```java
        Set<String> addonKeys = eventAddonRepository.findGrantedModuleKeysByEventId(eventId);
        Set<String> grantKeys = grants.stream().map(EventModuleGrant::getModuleKey).collect(Collectors.toSet());
```
→
```java
        Set<String> addonKeys = IncludedModules.with(eventAddonRepository.findGrantedModuleKeysByEventId(eventId));
        Set<String> grantKeys = IncludedModules.with(grants.stream().map(EventModuleGrant::getModuleKey).toList());
```

`Collectors` is still used at line 104. The admin page shows its Revoke button only for a key in `moduleGrants[]`, so a
brought module shows its source and no button.

- [ ] **Step 4: Run them, see them pass**

```bash
./gradlew test --tests "event_social_media.service.platform.*" --tests "event_social_media.service.event.*" --tests "event_social_media.service.billing.*" --tests "event_social_media.controller.event.*"
```

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/service/platform/ModuleUnlocks.java src/main/java/event_social_media/service/event/AdminEventService.java src/test/java/event_social_media/service/billing/EventAddonServiceTest.java src/test/java/event_social_media/service/platform/ModuleUnlockAvailabilityTest.java
git commit -m "Open what an unlocked or granted module brings

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task A5: a plan losing a module leaves it to events whose own unlock brings it

Needs A1, A2 and A4.

**Files:**
- Modify: `J/repository/event/EventModuleRepository.java:7, 25-31`, `J/service/event/EventModuleSyncService.java:11, 19, 98-100`
- Test: `T/service/platform/PlanTierModulesTest.java:194-200` and one new test

- [ ] **Step 1: Write the failing test**

`T/service/platform/PlanTierModulesTest.java`. The grant built in lines 194-200 is needed twice, so it moves to a helper.
Lines 194-200:

```java
        EventModuleGrant grant = new EventModuleGrant();
        grant.setEvent(granted);
        grant.setModuleKey("save_my_date");
        grant.setReason("Test");
        grant.setGrantedByUserId(fixtures.newAdmin().getId());
        grant.setGrantedAt(OffsetDateTime.now());
        eventModuleGrantRepository.saveAndFlush(grant);
```
→
```java
        grantInvitation(granted);
```

After that test (line 206 before this edit):

```java

    @Test
    void setModules_leavesOnWhatAnEventsOwnInvitationBrings() {
        Event planOnly = liveEvent();
        Event granted = liveEvent();
        UUID planId = planOnly.getPlanTier().getId();
        planTierService.setModules(planId, Set.of("posts", "save_my_date"));
        grantInvitation(granted);

        planTierService.setModules(planId, Set.of("posts"));

        assertFalse(row(planOnly, "rsvp").getIsEnabled());
        assertTrue(row(granted, "rsvp").getIsEnabled());
    }

    private void grantInvitation(Event event) {
        EventModuleGrant grant = new EventModuleGrant();
        grant.setEvent(event);
        grant.setModuleKey("save_my_date");
        grant.setReason("Test");
        grant.setGrantedByUserId(fixtures.newAdmin().getId());
        grant.setGrantedAt(OffsetDateTime.now());
        eventModuleGrantRepository.saveAndFlush(grant);
    }
```

- [ ] **Step 2: Run it, see it fail**

`./gradlew test --tests "event_social_media.service.platform.PlanTierModulesTest"`

Expected: `setModules_leavesOnWhatAnEventsOwnInvitationBrings` fails on its last line (`expected: <true> but was: <false>`).

- [ ] **Step 3: Write the code**

`J/repository/event/EventModuleRepository.java`: add `import java.util.Collection;` before line 7 (`java.util.List`).
Lines 25-31:

```java
    /** The plan's events whose row for this module is on, with no unlock or grant of their own keeping it. */
    @Query("select m from EventModule m where m.event.planTier.id = :planTierId and m.moduleKey = :moduleKey "
            + "and m.isEnabled = true "
            + "and not exists (select a.id from EventAddon a where a.event = m.event "
            + "                and a.paidService.grantsModuleKey = :moduleKey) "
            + "and not exists (select g.id from EventModuleGrant g where g.event = m.event and g.moduleKey = :moduleKey)")
    List<EventModule> findSwitchedOnByPlanAlone(@Param("planTierId") UUID planTierId, @Param("moduleKey") String moduleKey);
```
→
```java
    /**
     * The plan's events whose row for this module is on, with no unlock or grant of their own keeping it.
     *
     * @param openedBy the module itself and the ones that bring it: an unlock or grant of any of them keeps it
     */
    @Query("select m from EventModule m where m.event.planTier.id = :planTierId and m.moduleKey = :moduleKey "
            + "and m.isEnabled = true "
            + "and not exists (select a.id from EventAddon a where a.event = m.event "
            + "                and a.paidService.grantsModuleKey in :openedBy) "
            + "and not exists (select g.id from EventModuleGrant g where g.event = m.event and g.moduleKey in :openedBy)")
    List<EventModule> findSwitchedOnByPlanAlone(@Param("planTierId") UUID planTierId, @Param("moduleKey") String moduleKey,
                                                @Param("openedBy") Collection<String> openedBy);
```

`J/service/event/EventModuleSyncService.java`: add `import event_social_media.service.platform.IncludedModules;` after
line 11 (`EventModuleConfigResolver`) and `import java.util.HashSet;` before line 19 (`java.util.List`). Lines 98-100:

```java
        for (String key : removed) {
            eventModuleRepository.findSwitchedOnByPlanAlone(plan.getId(), key).forEach(module -> module.setIsEnabled(false));
        }
```
→
```java
        for (String key : removed) {
            Set<String> openedBy = new HashSet<>(IncludedModules.bringersOf(key));
            openedBy.add(key);
            eventModuleRepository.findSwitchedOnByPlanAlone(plan.getId(), key, openedBy)
                    .forEach(module -> module.setIsEnabled(false));
        }
```

- [ ] **Step 4: Run it, see it pass**

`./gradlew test --tests "event_social_media.service.platform.*" --tests "event_social_media.service.event.*"`

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/repository/event/EventModuleRepository.java src/main/java/event_social_media/service/event/EventModuleSyncService.java src/test/java/event_social_media/service/platform/PlanTierModulesTest.java
git commit -m "Keep a brought module on for events with their own unlock

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task A6: never charge for a module that comes with another one

Needs A1, A2 and A4. An RSVP add-on asked for once the invitation is held is already refused after A4
(`unlockRefusal` reads `keysFor`); this task tests it and closes the two other ways: both in one checkout, and both on a draft.

**Files:**
- Modify: `J/service/platform/ModuleUnlocks.java`, `J/service/billing/EventAddonService.java:118-125, 140-151`,
  `J/service/billing/EventBillingQueryService.java:18, 23, 40, 75-85, 103-108`,
  `J/service/billing/CheckoutService.java:48, 719-720`, `J/service/billing/BillingService.java:373`
- Test: `T/service/billing/ModuleUnlockCheckoutServiceTest.java`, `T/service/billing/EventAddonServiceTest.java`,
  `T/service/billing/OrderSettlementTest.java`

- [ ] **Step 1: Write the failing tests**

`T/service/billing/ModuleUnlockCheckoutServiceTest.java`, after `twoAddonsForOneModuleAreRefused()` (line 159):

```java

    /** The invitation brings RSVP, so an RSVP add-on beside it would be paid for nothing. */
    @Test
    void anRsvpAddonBesideTheInvitationIsRefused_inEitherOrder_andInTheQuote() {
        withoutInPlan(event, "rsvp");
        String invitation = fixtures.newModuleUnlock("save_my_date", 900).getCode();
        String rsvp = fixtures.newModuleUnlock("rsvp", 500).getCode();

        assertCode(() -> start(invitation, rsvp), ErrorCode.CHECKOUT_QUOTE_INVALID);
        assertCode(() -> start(rsvp, invitation), ErrorCode.CHECKOUT_QUOTE_INVALID);
        assertCode(() -> checkoutService.quote(event.getId(), host.getId(),
                new QuoteRequestDto(OrderKind.MODULE_UNLOCK, null, List.of(rsvp, invitation))),
                ErrorCode.CHECKOUT_QUOTE_INVALID);
    }

    @Test
    void anRsvpAddonAfterTheInvitationIsRefused() {
        withoutInPlan(event, "rsvp");
        settle(start(fixtures.newModuleUnlock("save_my_date", 900).getCode()));

        assertTrue(moduleAvailabilityService.isAvailable(event.getId(), "rsvp"));
        String rsvp = fixtures.newModuleUnlock("rsvp", 500).getCode();
        assertCode(() -> start(rsvp), ErrorCode.ADDON_ALREADY_ACTIVE);
    }

    @Test
    void anRsvpAddonBoughtBeforeTheInvitationStays() {
        withoutInPlan(event, "rsvp");
        String rsvp = fixtures.newModuleUnlock("rsvp", 500).getCode();
        String invitation = fixtures.newModuleUnlock("save_my_date", 900).getCode();

        settle(start(rsvp));
        settle(start(invitation));

        assertTrue(eventAddonService.hasEntitlement(event.getId(), rsvp));
        assertTrue(eventAddonService.hasEntitlement(event.getId(), invitation));
    }
```

`T/service/billing/EventAddonServiceTest.java`, before the closing brace:

```java

    /** Both picked on the draft, RSVP first: the invitation brings RSVP, so only the invitation is paid for. */
    @Test
    void anRsvpAddonBesideTheInvitationIsNeitherChargedNorListed() {
        Event event = draftOn("posts");
        eventAddonService.activate(event.getId(), fixtures.newModuleUnlock("rsvp", 500).getCode());
        eventAddonService.activate(event.getId(), fixtures.newModuleUnlock("save_my_date", 900).getCode());

        assertEquals(900L, activationTotal(event, "EUR"));
        assertEquals(1, eventBillingQueryService.forEvent(event.getId()).addons().size());
    }
```

`T/service/billing/OrderSettlementTest.java`, after `activatingKeepsOnlyTheAddonsItCharged()` (line 101):

```java

    /** The invitation brings RSVP: the RSVP add-on beside it isn't charged, so it isn't kept as something bought. */
    @Test
    void activatingDropsAnRsvpAddonPickedBesideTheInvitation() {
        User host = fixtures.newUser();
        Event event = dated(fixtures.newDraftEventHostedBy(host));
        planTierService.setModules(event.getPlanTier().getId(), Set.of("posts"));
        String rsvp = fixtures.newModuleUnlock("rsvp", 500).getCode();
        String invitation = fixtures.newModuleUnlock("save_my_date", 900).getCode();
        eventAddonService.activate(event.getId(), rsvp);
        eventAddonService.activate(event.getId(), invitation);

        UUID orderId = checkoutService.startActivation(event.getId(), host.getId(), null, CheckoutConsent.given("2026-10-12")).orderId();
        billingService.settlePayment(paidEvent(orderId, "pi_brought"));

        assertFalse(eventAddonService.hasEntitlement(event.getId(), rsvp));
        assertTrue(eventAddonService.hasEntitlement(event.getId(), invitation));
    }
```

- [ ] **Step 2: Run them, see them fail**

`./gradlew test --tests "event_social_media.service.billing.ModuleUnlockCheckoutServiceTest" --tests "event_social_media.service.billing.EventAddonServiceTest" --tests "event_social_media.service.billing.OrderSettlementTest"`

Expected failures: `anRsvpAddonBesideTheInvitationIsRefused_inEitherOrder_andInTheQuote` (`Expected ... ApiException to be thrown, but nothing was thrown`),
`anRsvpAddonBesideTheInvitationIsNeitherChargedNorListed` (`expected: <900> but was: <1400>`) and
`activatingDropsAnRsvpAddonPickedBesideTheInvitation` (`expected: <false> but was: <true>`). The other two pass already
and guard A4.

- [ ] **Step 3: Write the code**

`J/service/platform/ModuleUnlocks.java`: add `import event_social_media.model.event.Event;` before line 3 and
`import java.util.HashSet;` before `import java.util.Set;`. After `keysFor`:

```java

    /**
     * The modules that come with something else the event holds: its plan's, and what its unlocks and grants
     * bring. An add-on for one of these buys nothing, so a draft isn't charged for it.
     */
    public Set<String> includedFor(Event event) {
        Set<String> included = new HashSet<>(event.getPlanTier().getModuleKeys());
        for (String held : eventModuleGrantRepository.findUnlockedModuleKeysByEventId(event.getId())) {
            Set<String> brought = IncludedModules.with(Set.of(held));
            brought.remove(held);
            included.addAll(brought);
        }
        return included;
    }
```

`J/service/billing/EventAddonService.java`, lines 118-125:

```java
        // An unlock added to the draft before its plan gained the module costs nothing: the plan pays for it.
        Set<String> includedInPlan = eventRepository.findById(eventId).map(Event::getPlanTier)
                .map(plan -> Set.copyOf(plan.getModuleKeys())).orElse(Set.of());
        List<PaidService> addons = findActive(eventId).stream()
                .map(EventAddon::getPaidService)
                .filter(service -> service.getKind() != PaidServiceKind.STORAGE_PACK)
                .filter(service -> service.getGrantsModuleKey() == null
                        || !includedInPlan.contains(service.getGrantsModuleKey()))
```
→
```java
        // An unlock added to the draft before its plan, or another add-on, came to include the module costs nothing.
        Set<String> included = eventRepository.findById(eventId).map(moduleUnlocks::includedFor).orElse(Set.of());
        List<PaidService> addons = findActive(eventId).stream()
                .map(EventAddon::getPaidService)
                .filter(service -> service.getKind() != PaidServiceKind.STORAGE_PACK)
                .filter(service -> service.getGrantsModuleKey() == null
                        || !included.contains(service.getGrantsModuleKey()))
```

Lines 140-151:

```java
    /**
     * Drops the draft's unlocks its activation did not charge for because the plan had come to include their
     * module. Left in place, one would pass for an add-on the host bought: listed with a price, and kept if the
     * plan ever loses the module.
     */
    @Transactional
    public void dropUnchargedUnlocks(Event event, Collection<String> chargedCodes) {
        Set<String> inPlan = event.getPlanTier().getModuleKeys();
        List<EventAddon> uncharged = eventAddonRepository.findByEvent_Id(event.getId()).stream()
                .filter(addon -> addon.getPaidService().getKind() == PaidServiceKind.MODULE_UNLOCK)
                .filter(addon -> inPlan.contains(addon.getPaidService().getGrantsModuleKey()))
```
→
```java
    /**
     * Drops the draft's unlocks its activation did not charge for because the plan, or another add-on, had come to
     * include their module. Left in place, one would pass for an add-on the host bought: listed with a price, and
     * kept if the plan ever loses the module.
     */
    @Transactional
    public void dropUnchargedUnlocks(Event event, Collection<String> chargedCodes) {
        Set<String> included = moduleUnlocks.includedFor(event);
        List<EventAddon> uncharged = eventAddonRepository.findByEvent_Id(event.getId()).stream()
                .filter(addon -> addon.getPaidService().getKind() == PaidServiceKind.MODULE_UNLOCK)
                .filter(addon -> included.contains(addon.getPaidService().getGrantsModuleKey()))
```

`J/service/billing/BillingService.java:373`:

```java
            // First the unlocks the plan came to include, which were left out of the price on purpose.
```
→
```java
            // First the unlocks the plan or another add-on came to include, left out of the price on purpose.
```

`J/service/billing/EventBillingQueryService.java`: add
`import event_social_media.service.platform.ModuleUnlocks;` after line 18 (`WithdrawalWindow`),
`import java.util.Set;` after line 23 (`java.util.List`), and after line 40:

```java
    private final ModuleUnlocks moduleUnlocks;
```

Before line 75 (`return new EventBillingResponseDto(`):

```java
        // A draft's unlock for a module that comes with something else it holds: not charged, so not listed with a price.
        Set<String> freeOnDraft = event.getStatus() == EventStatus.DRAFT ? moduleUnlocks.includedFor(event) : Set.of();

```

Line 83:

```java
                        .filter(a -> !freeOnDraft(event, a))
```
→
```java
                        .filter(a -> a.getPaidService().getGrantsModuleKey() == null
                                || !freeOnDraft.contains(a.getPaidService().getGrantsModuleKey()))
```

Delete lines 103-109, the method it replaces:

```java
    /** A draft's unlock for a module its plan has come to include: not charged, so not listed with a price. */
    private static boolean freeOnDraft(Event event, EventAddon addon) {
        String moduleKey = addon.getPaidService().getGrantsModuleKey();
        return event.getStatus() == EventStatus.DRAFT && moduleKey != null
                && event.getPlanTier().getModuleKeys().contains(moduleKey);
    }

```

`J/service/billing/CheckoutService.java`: add `import event_social_media.service.platform.IncludedModules;` before
line 48 (`ModuleAvailabilityService`). Lines 718-721:

```java
            services.add(service);
        }
        return services;
    }
```
→
```java
            services.add(service);
        }
        // After the loop, so the order asked in doesn't matter: the invitation brings RSVP, so both unlock it.
        for (PaidService service : services) {
            if (IncludedModules.bringersOf(service.getGrantsModuleKey()).stream().anyMatch(moduleKeys::contains)) {
                throw new BadRequestException(ErrorCode.CHECKOUT_QUOTE_INVALID,
                        "Two add-ons unlock the " + service.getGrantsModuleKey() + " module");
            }
        }
        return services;
    }
```

The checkout and the quote both call `requireModuleUnlocks`, so both refuse.

- [ ] **Step 4: Run them, see them pass**

`./gradlew test --tests "event_social_media.service.billing.*" --tests "event_social_media.controller.billing.*"`

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/service/platform/ModuleUnlocks.java src/main/java/event_social_media/service/billing/EventAddonService.java src/main/java/event_social_media/service/billing/EventBillingQueryService.java src/main/java/event_social_media/service/billing/CheckoutService.java src/main/java/event_social_media/service/billing/BillingService.java src/test/java/event_social_media/service/billing/ModuleUnlockCheckoutServiceTest.java src/test/java/event_social_media/service/billing/EventAddonServiceTest.java src/test/java/event_social_media/service/billing/OrderSettlementTest.java
git commit -m "Never charge for a module the invitation brings

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task A7: the admin's module usage counts brought modules

Needs A1 and A4. The query has its own SQL for "module on", which must say what the gates say.

**Files:**
- Modify: `J/repository/platform/ModuleUsageRepository.java:24-26, 33-55`
- Test: `T/service/platform/ModuleUsagePostgresTest.java`

- [ ] **Step 1: Write the failing test**

Before `usage_hidesEveryNumberWhenTooFewEventsMatch()` (line 230):

```java
    /** The plan has no RSVP; each event's invitation grant brings it, as every module gate has it. */
    @Test
    void usage_countsAModuleThatAnotherOneBrings() {
        User host = fixtures.newUser();
        for (int i = 0; i < 5; i++) {
            Event event = fixtures.newEventHostedBy(host);
            fixtures.seedModules(event, eventModuleRepository);
            entityManager.flush();
            jdbcTemplate.update("delete from plan_tier_modules where plan_tier_id = ? and module_key = 'rsvp'",
                    event.getPlanTier().getId());
            jdbcTemplate.update("insert into event_module_grants (id, event_id, module_key, reason, granted_by_user_id,"
                            + " granted_at) values (?, ?, 'save_my_date', 'test', ?, now())",
                    UUID.randomUUID(), event.getId(), host.getId());
            jdbcTemplate.update("update events set created_at = ? where id = ?", SINCE.plusDays(1), event.getId());
        }

        ModuleUsageResponseDto usage = moduleUsageService.usage(SINCE, UNTIL, null, null);

        assertEquals(5L, row(usage, "rsvp").getEventsWithModule());
    }

```

- [ ] **Step 2: Run it, see it fail**

`DOCKER_HOST=npipe:////./pipe/dockerDesktopLinuxEngine ./gradlew test --tests "event_social_media.service.platform.ModuleUsagePostgresTest"`

Expected: the new test fails with `expected: <5> but was: <null>` (fewer than five events have the module, so the number
is hidden). If the run says the tests were skipped, start Docker Desktop.

- [ ] **Step 3: Write the code**

Lines 24-26:

```java
 *   <li><b>module on</b>: what {@code ModuleAvailabilityService} gates on, without the suspension
 *       check: the platform has the module enabled, the event paid for it (its plan lists it, an
 *       add-on unlocks it, or an admin granted it) and the host has it switched on.</li>
```
→
```java
 *   <li><b>module on</b>: what {@code ModuleAvailabilityService} gates on, without the suspension
 *       check: the platform has the module enabled, the event paid for it (its plan lists it, or an
 *       add-on or an admin's grant opens it or a module that brings it) and the host has it switched on.
 *       {@code brought} holds {@code IncludedModules}' pairs.</li>
```

Lines 33-34:

```java
    String SCOPE = """
            with scope as (
```
→
```java
    String SCOPE = """
            with brought (bringer, module_key) as (
                values ('posts', 'gallery'), ('posts', 'schedule'), ('save_my_date', 'schedule'), ('save_my_date', 'rsvp')
            ),
            scope as (
```

Lines 50-53:

```java
                   or exists (select 1 from event_module_grants g
                              where g.event_id = s.id and g.module_key = em.module_key)
                   or exists (select 1 from event_addons a join paid_services ps on ps.id = a.paid_service_id
                              where a.event_id = s.id and ps.grants_module_key = em.module_key)
```
→
```java
                   or exists (select 1 from event_module_grants g
                              where g.event_id = s.id and (g.module_key = em.module_key
                                  or (g.module_key, em.module_key) in (select b.bringer, b.module_key from brought b)))
                   or exists (select 1 from event_addons a join paid_services ps on ps.id = a.paid_service_id
                              where a.event_id = s.id and (ps.grants_module_key = em.module_key
                                  or (ps.grants_module_key, em.module_key) in (select b.bringer, b.module_key from brought b)))
```

- [ ] **Step 4: Run it, see it pass**

```bash
DOCKER_HOST=npipe:////./pipe/dockerDesktopLinuxEngine ./gradlew test --tests "event_social_media.service.platform.ModuleUsagePostgresTest"
grep -o 'tests="[0-9]*" skipped="[0-9]*"' build/test-results/test/TEST-event_social_media.service.platform.ModuleUsagePostgresTest.xml
```

`skipped` must be 0.

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/repository/platform/ModuleUsageRepository.java src/test/java/event_social_media/service/platform/ModuleUsagePostgresTest.java
git commit -m "Count brought modules in the module usage

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task A8: the feed's Schedule block sends the sessions to a signed-out guest

Needs A2 (the `newSession` helper in `PublicFeedControllerTest`).

**Files:**
- Modify: `J/service/invitation/ShownEventFields.java:61`
- Test: `T/service/invitation/ShownEventFieldsTest.java`, `T/controller/event/PublicFeedControllerTest.java`

- [ ] **Step 1: Write the failing tests**

`T/service/invitation/ShownEventFieldsTest.java`: add `import event_social_media.service.event.FeedLayoutRules;` before
line 3. Before the closing brace (line 63):

```java

    private static Map<String, Object> moduleBlock(String module) {
        return Map.of("type", "feedModule", "visible", true, "data", Map.of("module", module));
    }

    @Test
    void theFeedsScheduleBlock_showsTheSessions() {
        ShownEventFields fields = ShownEventFields.of(doc(moduleBlock("schedule")));
        assertThat(fields.sessions()).isTrue();
        assertThat(fields.location()).isFalse();
    }

    @Test
    void anotherModulesBlock_orAHiddenScheduleBlock_showsNoSessions() {
        assertThat(ShownEventFields.of(doc(moduleBlock("playlist"))).sessions()).isFalse();
        assertThat(ShownEventFields.of(doc(shown("feedModule"))).sessions()).isFalse();
        assertThat(ShownEventFields.of(doc(Map.of("type", "feedModule", "visible", false,
                "data", Map.of("module", "schedule")))).sessions()).isFalse();
    }

    /** A module block can't be saved as members only; if one ever is, the public page drops it before this reads it. */
    @Test
    void aMembersOnlyScheduleBlock_showsNoSessions() {
        Map<String, Object> open = FeedLayoutRules.withoutMembersOnly(doc(Map.of("type", "feedModule", "visible", true,
                "membersOnly", true, "data", Map.of("module", "schedule"))));
        assertThat(ShownEventFields.of(open).sessions()).isFalse();
    }
```

`T/controller/event/PublicFeedControllerTest.java`: add `import static org.hamcrest.Matchers.hasItem;` after the
`contains` import. After `aModuleBlock_isSentAsSaved()`:

```java

    private void saveWithScheduleBlock(boolean visible) throws Exception {
        Map<String, Object> schedule = section("feedModule");
        schedule.put("id", "m-schedule");
        schedule.put("visible", visible);
        schedule.put("data", Map.of("module", "schedule"));
        saveAsHost(wallDocument(section("feedCover"), schedule));
    }

    @Test
    void theScheduleBlock_bringsTheSessions_onlyWhileItIsShown() throws Exception {
        adminEventService.grantModule(event.getId(), "save_my_date", "Testing feed",
                new AdminActor(fixtures.newAdmin().getId(), "203.0.113.7"));
        newSession("Ceremony");
        String token = joinToken();

        saveWithScheduleBlock(true);
        mockMvc.perform(guest(get("/api/public/feed/" + token))).andExpect(status().isOk())
                .andExpect(jsonPath("$.event.sessions[*].title").value(hasItem("Ceremony")));

        jdbc.update("delete from event_feed_layouts where event_id = ?", event.getId());
        saveWithScheduleBlock(false);
        mockMvc.perform(guest(get("/api/public/feed/" + token))).andExpect(status().isOk())
                .andExpect(jsonPath("$.event.sessions").doesNotExist());
    }
```

(`saveAsHost` always sends revision 0, so the first layout is deleted before the second save.)

- [ ] **Step 2: Run them, see them fail**

`./gradlew test --tests "event_social_media.service.invitation.ShownEventFieldsTest" --tests "event_social_media.controller.event.PublicFeedControllerTest"`

Expected: `theFeedsScheduleBlock_showsTheSessions` fails (`Expecting value to be true but was false`), and
`theScheduleBlock_bringsTheSessions_onlyWhileItIsShown` finds no title at `$.event.sessions[*].title`. The other two pass
already and guard the change.

- [ ] **Step 3: Write the code**

`J/service/invitation/ShownEventFields.java`, line 61:

```java
                case "feedRsvp" -> rsvpDeadline = true;
```
→
```java
                case "feedRsvp" -> rsvpDeadline = true;
                // A module's block on the feed: the schedule's lists the event's sessions.
                case "feedModule" -> sessions |= section.get("data") instanceof Map<?, ?> data
                        && "schedule".equals(data.get("module"));
```

Hidden sections are skipped at lines 27-29. `PublicFeedService.view` strips members-only sections before this runs.

- [ ] **Step 4: Run them, see them pass**

`./gradlew test --tests "event_social_media.service.invitation.*" --tests "event_social_media.controller.event.*"`

- [ ] **Step 5: Commit**

```bash
git add src/main/java/event_social_media/service/invitation/ShownEventFields.java src/test/java/event_social_media/service/invitation/ShownEventFieldsTest.java src/test/java/event_social_media/controller/event/PublicFeedControllerTest.java
git commit -m "Send the sessions the feed's schedule block shows

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task A9: the migration for plans and events that exist

Needs A1 (the same pairs). Check the number first: `ls src/main/resources/db/migration | sort -V | tail -2`. V243 is the
last one today. If another branch took V244, use the next free number in the file name, the SCHEMA constant and both
`migrateTo` numbers of the test, and in the javadoc of `IncludedModules`.

**Files:**
- Create: `src/main/resources/db/migration/V244__included_modules.sql`
- Test: `T/migration/IncludedModulesMigrationTest.java`

- [ ] **Step 1: Write the failing test**

```java
package event_social_media.migration;

import event_social_media.support.PostgresTestBase;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import javax.sql.DataSource;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * V244 gives existing plans what their modules bring, and switches it on for the events that hold posts or the
 * invitation through their plan, an add-on or an admin's grant.
 *
 * <p>Runs Flyway against a scratch schema, up to V243 then V244 alone.
 */
@SpringBootTest(properties = {
        "spring.flyway.enabled=true",
        "spring.jpa.hibernate.ddl-auto=validate",
        "app.seed.enabled=false"
})
class IncludedModulesMigrationTest extends PostgresTestBase {

    private static final String SCHEMA = "v244_included_modules";

    @Autowired
    private DataSource dataSource;
    @Autowired
    private JdbcTemplate jdbc;

    @AfterEach
    void dropTheScratchSchema() {
        jdbc.execute("drop schema if exists " + SCHEMA + " cascade");
    }

    @Test
    void plansAndTheEventsOnThemGetWhatTheirModulesBring() {
        migrateTo("243");
        jdbc.update("update " + SCHEMA + ".platform_event_type_modules set applicability = 'UNSUPPORTED' "
                + "where event_type_key = 'BIRTHDAY' and module_key = 'gallery'");
        UUID invitationPlan = insertPlan("V244_INVITATION", "WEDDING", "save_my_date");
        jdbc.update("insert into " + SCHEMA + ".plan_tier_module_configs (id, plan_tier_id, module_key, default_config) "
                + "values (gen_random_uuid(), ?, 'rsvp', '{\"fromPlan\": true}'::jsonb)", invitationPlan);
        UUID postsPlan = insertPlan("V244_POSTS", "BIRTHDAY", "posts");

        UUID onInvitation = insertEvent(invitationPlan, "WEDDING");
        insertModule(onInvitation, "schedule", "{\"kept\": 1}");
        UUID onPosts = insertEvent(postsPlan, "BIRTHDAY");

        migrateTo("244");

        assertThat(planModules(invitationPlan)).containsExactly("rsvp", "save_my_date", "schedule");
        assertThat(planModules(postsPlan)).as("no gallery: the type doesn't support it").containsExactly("posts", "schedule");
        assertThat(modules(onInvitation)).containsExactly("rsvp on {\"fromPlan\": true}", "schedule on {\"kept\": 1}");
        assertThat(modules(onPosts)).singleElement().asString().startsWith("schedule on ");
    }

    @Test
    void anEventsOwnInvitationSwitchesScheduleAndRsvpOn_andOtherEventsStayAsTheyAre() {
        migrateTo("243");
        UUID plan = insertPlan("V244_WISHBOOK", "WEDDING", "wishbook");
        UUID granted = insertEvent(plan, "WEDDING");
        jdbc.update("insert into " + SCHEMA + ".event_module_grants (id, event_id, module_key, reason, granted_by_user_id, "
                + "granted_at) values (gen_random_uuid(), ?, 'save_my_date', 'test', gen_random_uuid(), now())", granted);
        UUID bought = insertEvent(plan, "WEDDING");
        UUID service = UUID.randomUUID();
        jdbc.update("insert into " + SCHEMA + ".paid_services (id, code, kind, name, price_amount_minor, price_currency, "
                + "billing_period, grants_module_key) values (?, 'V244_UNLOCK', 'MODULE_UNLOCK', 'Invitation', 900, 'EUR', "
                + "'ONE_TIME', 'save_my_date')", service);
        jdbc.update("insert into " + SCHEMA + ".event_addons (event_id, paid_service_id) values (?, ?)", bought, service);
        UUID neither = insertEvent(plan, "WEDDING");
        insertModule(neither, "schedule", "{}");

        migrateTo("244");

        assertThat(planModules(plan)).containsExactly("wishbook");
        for (UUID event : List.of(granted, bought)) {
            assertThat(modules(event)).hasSize(2);
            assertThat(modules(event).get(0)).startsWith("rsvp on ");
            assertThat(modules(event).get(1)).startsWith("schedule on ");
        }
        assertThat(modules(neither)).containsExactly("schedule off {}");
    }

    @Test
    void runningItAgainChangesNothing() {
        migrateTo("243");
        UUID plan = insertPlan("V244_AGAIN", "WEDDING", "posts", "save_my_date");
        insertEvent(plan, "WEDDING");
        migrateTo("244");
        List<Map<String, Object>> plans = everyPlanModule();
        List<Map<String, Object>> events = everyEventModule();

        jdbc.update("delete from " + SCHEMA + ".flyway_schema_history where version = '244'");
        migrateTo("244");

        assertThat(everyPlanModule()).isEqualTo(plans);
        assertThat(everyEventModule()).isEqualTo(events);
    }

    private List<Map<String, Object>> everyPlanModule() {
        return jdbc.queryForList("select plan_tier_id, module_key from " + SCHEMA + ".plan_tier_modules order by 1, 2");
    }

    private List<Map<String, Object>> everyEventModule() {
        return jdbc.queryForList("select id, event_id, module_key, is_enabled, configuration::text as configuration from "
                + SCHEMA + ".event_modules order by id");
    }

    private List<String> planModules(UUID planId) {
        return jdbc.queryForList("select module_key from " + SCHEMA + ".plan_tier_modules where plan_tier_id = ? "
                + "order by module_key", String.class, planId);
    }

    /** Each of the event's rows as "key on|off configuration", in key order. */
    private List<String> modules(UUID eventId) {
        return jdbc.queryForList("select module_key || case when is_enabled then ' on ' else ' off ' end || configuration::text "
                + "from " + SCHEMA + ".event_modules where event_id = ? order by module_key", String.class, eventId);
    }

    private void migrateTo(String version) {
        Flyway.configure()
                .dataSource(dataSource)
                .schemas(SCHEMA)
                .locations("classpath:db/migration")
                .target(version)
                .load()
                .migrate();
    }

    private UUID insertPlan(String code, String eventTypeKey, String... moduleKeys) {
        UUID id = UUID.randomUUID();
        jdbc.update("insert into " + SCHEMA + ".plan_tiers (id, code, scope, name, sort_order, is_default, is_assignable, "
                + "is_public, event_type_key) values (?, ?, 'EVENT', ?, 99, false, true, true, ?)", id, code, code, eventTypeKey);
        jdbc.update("insert into " + SCHEMA + ".plan_coverage_options (id, plan_tier_id, kind, months, price_amount_minor) "
                + "values (gen_random_uuid(), ?, 'INITIAL', 12, 0)", id);
        for (String moduleKey : moduleKeys) {
            jdbc.update("insert into " + SCHEMA + ".plan_tier_modules (plan_tier_id, module_key) values (?, ?)", id, moduleKey);
        }
        return id;
    }

    private UUID insertEvent(UUID planId, String eventType) {
        UUID id = UUID.randomUUID();
        jdbc.update("insert into " + SCHEMA + ".events (id, title, event_type, start_at, end_at, timezone, status, "
                + "plan_tier_id, coverage_option_id, coverage_ends_at) select ?, 'V244 event', ?, now(), "
                + "now() + interval '1 day', 'UTC', 'ACTIVE', o.plan_tier_id, o.id, now() + interval '1 year' from "
                + SCHEMA + ".plan_coverage_options o where o.plan_tier_id = ?", id, eventType, planId);
        return id;
    }

    /** A row that is still off, as an event has for a module its plan didn't include. */
    private void insertModule(UUID eventId, String moduleKey, String configuration) {
        jdbc.update("insert into " + SCHEMA + ".event_modules (event_id, module_key, is_enabled, configuration) "
                + "values (?, ?, false, ?::jsonb)", eventId, moduleKey, configuration);
    }
}
```

- [ ] **Step 2: Run it, see it fail**

`DOCKER_HOST=npipe:////./pipe/dockerDesktopLinuxEngine ./gradlew test --tests "event_social_media.migration.IncludedModulesMigrationTest"`

Expected: all three fail, either because Flyway finds no migration with target 244 or because nothing was added
(`runningItAgainChangesNothing` may pass if Flyway only warns). If they were skipped, start Docker Desktop.

- [ ] **Step 3: Write the code**

`src/main/resources/db/migration/V244__included_modules.sql`:

```sql
-- =====================================================
-- POSTS AND THE INVITATION BRING THEIR MODULES
--
-- Posts brings the gallery and the schedule; Save my date brings the schedule and RSVP (owner,
-- 2026-12-29). From this release PlanTierService#setModules stores a plan with what its modules
-- bring, and ModuleUnlocks reads an add-on or an admin's grant the same way. This gives the plans
-- and events that already exist the same. The pairs are IncludedModules'.
--
-- A module the event type marks UNSUPPORTED is left out. Nothing is taken away, and running it
-- again changes nothing.
-- =====================================================

INSERT INTO plan_tier_modules (plan_tier_id, module_key)
SELECT DISTINCT pt.id, b.brought
FROM plan_tiers pt
JOIN plan_tier_modules m ON m.plan_tier_id = pt.id
JOIN (VALUES ('posts', 'gallery'), ('posts', 'schedule'),
             ('save_my_date', 'schedule'), ('save_my_date', 'rsvp')) AS b (bringer, brought) ON b.bringer = m.module_key
JOIN platform_event_type_modules t ON t.event_type_key = pt.event_type_key AND t.module_key = b.brought
WHERE pt.scope = 'EVENT'
  AND t.applicability <> 'UNSUPPORTED'
ON CONFLICT DO NOTHING;

-- Events that hold posts or the invitation through their plan, an add-on or an admin's grant. A row
-- that is off comes on and keeps its configuration, as EventModuleSyncService#syncPlanModules does;
-- a missing one is made with the plan's configuration for that module.
WITH held AS (
    SELECT e.id AS event_id, m.module_key FROM events e JOIN plan_tier_modules m ON m.plan_tier_id = e.plan_tier_id
    UNION
    SELECT g.event_id, g.module_key FROM event_module_grants g
    UNION
    SELECT a.event_id, ps.grants_module_key FROM event_addons a JOIN paid_services ps ON ps.id = a.paid_service_id
    WHERE ps.grants_module_key IS NOT NULL
), brought AS (
    SELECT DISTINCT h.event_id, b.brought AS module_key
    FROM held h
    JOIN (VALUES ('posts', 'gallery'), ('posts', 'schedule'),
                 ('save_my_date', 'schedule'), ('save_my_date', 'rsvp')) AS b (bringer, brought) ON b.bringer = h.module_key
)
INSERT INTO event_modules (id, event_id, module_key, is_enabled, configuration)
SELECT gen_random_uuid(), e.id, br.module_key, TRUE, COALESCE(c.default_config, t.default_config, '{}'::jsonb)
FROM brought br
JOIN events e ON e.id = br.event_id
JOIN platform_event_type_modules t ON t.event_type_key = e.event_type AND t.module_key = br.module_key
LEFT JOIN plan_tier_module_configs c ON c.plan_tier_id = e.plan_tier_id AND c.module_key = br.module_key
WHERE t.applicability <> 'UNSUPPORTED'
ON CONFLICT (event_id, module_key) DO UPDATE SET is_enabled = TRUE WHERE event_modules.is_enabled = FALSE;
```

A row it makes takes the plan's settings. An admin's own settings for that module on one event
(`event_module_config_overrides`) come in at the event's next sync, as `syncToPlan` applies them.

- [ ] **Step 4: Run it, see it pass**

```bash
DOCKER_HOST=npipe:////./pipe/dockerDesktopLinuxEngine ./gradlew test --tests "event_social_media.migration.*"
grep -o 'tests="[0-9]*" skipped="[0-9]*"' build/test-results/test/TEST-event_social_media.migration.IncludedModulesMigrationTest.xml
```

Expected: `tests="3" skipped="0"`, and the other migration tests stay green.

- [ ] **Step 5: Commit**

```bash
git add src/main/resources/db/migration/V244__included_modules.sql src/test/java/event_social_media/migration/IncludedModulesMigrationTest.java
git commit -m "Give existing plans and events what their modules bring

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

#### Query for the release (used by G2)

Which plans gain which modules from V244. It only reads.

```sql
SELECT pt.code, pt.name, pt.event_type_key, pt.is_public, string_agg(DISTINCT b.brought, ', ') AS gains
FROM plan_tiers pt
JOIN plan_tier_modules m ON m.plan_tier_id = pt.id
JOIN (VALUES ('posts', 'gallery'), ('posts', 'schedule'),
             ('save_my_date', 'schedule'), ('save_my_date', 'rsvp')) AS b (bringer, brought) ON b.bringer = m.module_key
JOIN platform_event_type_modules t ON t.event_type_key = pt.event_type_key AND t.module_key = b.brought
WHERE pt.scope = 'EVENT' AND t.applicability <> 'UNSUPPORTED'
  AND NOT EXISTS (SELECT 1 FROM plan_tier_modules x WHERE x.plan_tier_id = pt.id AND x.module_key = b.brought)
GROUP BY pt.id, pt.code, pt.name, pt.event_type_key, pt.is_public
ORDER BY pt.event_type_key, pt.code;
```

---

### Task A10: changelog, guides, whole suite

Needs A1 to A9.

The only thing to fill in: `<DATE>` = `<the date of the commit, YYYY-MM-DD>`. Step 2 ends with the command that writes it.

**Files:**
- Modify: `docs/CHANGELOG.md:8`, `docs/fe-guides/plan-owned-modules-fe-integration.md:32-33`,
  `docs/fe-guides/one-time-module-unlocks-fe-integration.md:239-242`,
  `docs/fe-guides/admin-event-management-fe-integration.md:64, 104-105`,
  `docs/fe-guides/admin-module-usage-fe-integration.md:74-76`, `docs/fe-guides/feed-layout-fe-integration.md:124`

- [ ] **Step 1: Write the changelog entry**

No test: these are documents. In `docs/CHANGELOG.md`, after line 8 (the blank line under `---`):

```markdown
## <DATE> — Posts and the invitation bring their modules

- **Rule:** `posts` brings `gallery` and `schedule`; `save_my_date` brings `schedule` and `rsvp`. It lives in
  `IncludedModules`. `ModuleUsageRepository` and `V244` repeat its pairs in SQL: change them together.
- **Plans:** `PUT /api/admin/plan-tiers/{id}/modules` and `/duplicate` store the plan with what its modules bring, except
  a module the event type doesn't support. Leaving one out changes nothing. Taking off the last of `posts` and
  `save_my_date` takes `schedule` and `rsvp` off too; `gallery` stays. The audit entry lists what really changed.
- **Add-ons and grants:** one for `save_my_date` or `posts` opens what it brings, and closes it when it is taken back. The
  admin's event page shows the brought module with that source.
- **Sales:** an `rsvp` add-on is refused once the invitation is held (`5038`) and in the same checkout (`3064`). On a draft
  holding both, only the invitation is charged. One bought earlier stays; nothing is refunded.
- **Public feed:** `event.sessions` is sent when a shown `feedModule` block of module `schedule` needs it. A signed-out
  guest used to see that block empty.
- **Migration:** `V244` adds the missing modules to existing plans and switches them on for their events and for events
  with their own add-on or grant.
- **Why:** a plan saved with the invitation alone looked complete and refused every reply.
- **Frontend:** nothing breaks. See `docs/fe-guides/plan-owned-modules-fe-integration.md`.

```

- [ ] **Step 2: Update the guides**

`docs/fe-guides/plan-owned-modules-fe-integration.md:32-33`

```markdown
A module is on when the plan includes it or an unlock covers it. Its `configuration` is the plan's
configuration for that module. Any value a host set earlier is overwritten on the next change.
```
→
```markdown
A module is on when the plan includes it or an unlock covers it. Its `configuration` is the plan's
configuration for that module. Any value a host set earlier is overwritten on the next change.

`posts` brings `gallery` and `schedule`; `save_my_date` brings `schedule` and `rsvp` (<DATE>). A saved plan
lists the brought modules in `moduleKeys`, even when the request left them out. An add-on or a grant for one of
the two opens them on the event.
```

`docs/fe-guides/one-time-module-unlocks-fe-integration.md:241-242`

```markdown
  unlock grants exactly what a monthly one grants; the cadence is a billing fact, not an
  entitlement fact.
```
→
```markdown
  unlock grants exactly what a monthly one grants; the cadence is a billing fact, not an
  entitlement fact. An unlock for `posts` or `save_my_date` also opens the modules it brings
  (`plan-owned-modules-fe-integration.md`), and an unlock for one of those is then refused.
```

`docs/fe-guides/admin-event-management-fe-integration.md:64`

```markdown
| `modules[].source` | `PLAN`, `ADDON` (a purchased unlock), `ADMIN_GRANT`, or `NONE`. When more than one applies, the first in that order is shown. |
```
→
```markdown
| `modules[].source` | `PLAN`, `ADDON` (a purchased unlock), `ADMIN_GRANT`, or `NONE`. When more than one applies, the first in that order is shown. A module that an unlocked or granted one brings has that one's source, and no entry of its own in `moduleGrants[]`. |
```

Lines 104-105:

```markdown
`DELETE /{eventId}/grants/modules/{moduleKey}` takes the grant back. The response is 404 if there is
no grant. The module stays on if the plan or a purchased unlock still covers it.
```
→
```markdown
`DELETE /{eventId}/grants/modules/{moduleKey}` takes the grant back. The response is 404 if there is
no grant. The module stays on if the plan or a purchased unlock still covers it. What the module brought
goes with it, unless something else covers that.
```

`docs/fe-guides/admin-module-usage-fe-integration.md:75`

```markdown
  platform has the module enabled, the event paid for it (plan, unlock add-on or admin grant) and
```
→
```markdown
  platform has the module enabled, the event paid for it (plan, unlock add-on or admin grant, of it
  or of a module that brings it) and
```

`docs/fe-guides/feed-layout-fe-integration.md:124`

```markdown
  `sessions` is `null` without the schedule module. The shape is the invitation page's `event`
```
→
```markdown
  `sessions` is `null` without the schedule module or Save my date, and unless a shown block uses it; a `feedModule`
  block of module `schedule` does. The shape is the invitation page's `event`
```

Then write the date in the two files that have `<DATE>`. The second command must print nothing:

```bash
sed -i "s/<DATE>/$(date +%F)/g" docs/CHANGELOG.md docs/fe-guides/plan-owned-modules-fe-integration.md
git grep -n "<DATE>"
```

- [ ] **Step 3: Run the whole suite**

```bash
DOCKER_HOST=npipe:////./pipe/dockerDesktopLinuxEngine ./gradlew test
```

Expected: `BUILD SUCCESSFUL`. A failure in a test that saves a plan with `posts` or `save_my_date` and expects exactly
those modules means the list in A2 missed it: change the expectation only when the rule is the reason, and say so in the commit.

- [ ] **Step 4: Commit**

```bash
git add docs/CHANGELOG.md docs/fe-guides/plan-owned-modules-fe-integration.md docs/fe-guides/one-time-module-unlocks-fe-integration.md docs/fe-guides/admin-event-management-fe-integration.md docs/fe-guides/admin-module-usage-fe-integration.md docs/fe-guides/feed-layout-fe-integration.md
git commit -m "Document the modules that posts and the invitation bring

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Left as today

- The invitation as an add-on is sold only to an event with Posts (`5040`, `PaidServiceCatalogService:212-219`). So
  "the invitation plus a Schedule add-on in one checkout" can't be asked for: Posts already bring the schedule.
- An RSVP add-on bought before the invitation stays, and nothing is refunded: the host had it on its own until then.
- A module an event type starts to support later (`EventTypeModuleService`) joins that type's plans when each is next
  saved: no module joins a plan by itself there.
- A public answer that sends the sessions sends them with Schedule or with Save my date (`InvitationEventLink:59`,
  KAN-328). So with Schedule off on the whole platform a saved Schedule block still brings them, though the page draws no
  such block: Save my date's own sections show the same sessions.

---

## Part 1, frontend: the admin half (tasks D1 to D5)

Repo: storywall, worktree `C:/Users/User/WebstormProjects/storywall/.claude/worktrees/practical-shtern-763af3`. Every command runs there.

- Line numbers are those of commit 5b54e58d. Earlier tasks move some of them, so match on the quoted lines.
- Order: D1 to D5. D2, D3 and D5 need D1. D4 needs D3. Nothing here needs the backend: this goes live first, the backend the same day.
- One new text, `AdminPage.plans.grid.cell.comesWith`. No other word changes.
- Until the backend is live, a plan can hold Posts without its Gallery or Schedule. The popover then shows the switch on and
  locked, and Save adds the module ("Included in plan: No → Yes" in the confirmation).

| Word | Means |
|---|---|
| the invitation | the module `save_my_date` |
| brings | module A on a plan puts module B on it too (`posts` → `gallery`, `schedule`; `save_my_date` → `schedule`, `rsvp`) |
| picked | what the admin ticked by hand, kept apart from what a tick brings |

---

### Task D1: The modules a module brings

**Files:**
- Create: `lib/includedModules.ts`
- Test: `lib/includedModules.test.ts`

- [ ] **Step 1: Write the failing test**

Create `lib/includedModules.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

import { bringerOf, withIncludedModules } from '@/lib/includedModules';

describe('withIncludedModules', () => {
    it.each([
        ['the invitation', ['save_my_date'], ['save_my_date', 'schedule', 'rsvp']],
        ['Posts', ['posts'], ['posts', 'gallery', 'schedule']],
        ['both', ['save_my_date', 'posts'], ['save_my_date', 'posts', 'schedule', 'rsvp', 'gallery']],
        ['any other module', ['gallery', 'wishbook'], ['gallery', 'wishbook']],
        ['nothing', [], []],
    ])('adds what %s brings, after the keys themselves', (_name, keys, expected) => {
        expect(withIncludedModules(keys)).toEqual(expected);
    });

    it('keeps the order of a module that was there already', () => {
        expect(withIncludedModules(['rsvp', 'save_my_date'])).toEqual(['rsvp', 'save_my_date', 'schedule']);
    });
});

describe('bringerOf', () => {
    it('names the module on the plan that brings it', () => {
        expect(bringerOf('gallery', ['posts', 'gallery'])).toBe('posts');
        expect(bringerOf('rsvp', ['save_my_date', 'rsvp'])).toBe('save_my_date');
    });

    it('names Posts when both bring the schedule', () => {
        expect(bringerOf('schedule', ['save_my_date', 'posts', 'schedule'])).toBe('posts');
        expect(bringerOf('schedule', ['save_my_date', 'schedule'])).toBe('save_my_date');
    });

    it('is null for a module nothing on the plan brings', () => {
        expect(bringerOf('schedule', ['schedule', 'gallery'])).toBeNull();
        expect(bringerOf('posts', ['posts', 'save_my_date'])).toBeNull();
    });
});
```

- [ ] **Step 2: Run it, see it fail**

Run: `npx vitest run lib/includedModules.test.ts`
Expected: the file fails to load, `Failed to resolve import "@/lib/includedModules"`.

- [ ] **Step 3: Write the code**

Create `lib/includedModules.ts`:

```ts
import type { ModuleKey } from '@/lib/api/types';

// The modules another module brings with it. Mirrors IncludedModules in guestwall-be, which adds them on every save.
// Posts first: where two bring the same module, Posts is the one named.
export const INCLUDED_MODULES: Partial<Record<ModuleKey, ModuleKey[]>> = {
    posts: ['gallery', 'schedule'],
    save_my_date: ['schedule', 'rsvp'],
};

// The same keys in the same order, then what they bring.
export function withIncludedModules(keys: ModuleKey[]): ModuleKey[] {
    return [...new Set([...keys, ...keys.flatMap((key) => INCLUDED_MODULES[key] ?? [])])];
}

// The module on the plan that brings this one, null when none does.
export function bringerOf(key: ModuleKey, planKeys: ModuleKey[]): ModuleKey | null {
    return Object.keys(INCLUDED_MODULES).find((bringer) => planKeys.includes(bringer) && INCLUDED_MODULES[bringer]?.includes(key)) ?? null;
}
```

- [ ] **Step 4: Run it, see it pass**

Run: `npx vitest run lib/includedModules.test.ts`
Expected: 9 tests pass.

- [ ] **Step 5: Commit**

```bash
git add lib/includedModules.ts lib/includedModules.test.ts
git commit -m "Name the modules a module brings with it" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task D2: The new plan form's ticks

Ticking Posts or the invitation ticks what it brings and locks it. Unticking it unlocks them and puts back what was ticked
before. The picks stay as the admin made them; what is ticked is worked out from them, so nothing has to be put back by hand.

**Files:**
- Modify: `hooks/usePlanCreateAssignments.ts:5-6, 27-28, 44-52`
- Modify: `components/admin/PlanCreateAssignments.tsx:12-28, 59-77`
- Modify: `components/admin/PlanCreateForm.tsx:638`
- Test: `hooks/usePlanCreateAssignments.test.tsx`, `components/admin/PlanCreateAssignments.test.tsx`

Needs D1.

- [ ] **Step 1: Write the failing tests**

In `hooks/usePlanCreateAssignments.test.tsx`, lines 25-37, replace

```tsx
const MODULES = [moduleItem('posts', 0), moduleItem('theme', 1), moduleItem('rsvp', 2)];

function checkbox(value: string) {
    return { currentTarget: { value } } as unknown as ChangeEvent<HTMLInputElement>;
}

let client: QueryClient;

function render(initialEventTypeKey: 'WEDDING' | null) {
    return renderHook(() => usePlanCreateAssignments([], MODULES, initialEventTypeKey), {
        wrapper: ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
    });
}
```

with

```tsx
const MODULES = [moduleItem('posts', 0), moduleItem('theme', 1), moduleItem('rsvp', 2)];
// Posts and the invitation, with everything they bring.
const BRINGING = ['posts', 'save_my_date', 'gallery', 'schedule', 'rsvp'].map(moduleItem);

function checkbox(value: string) {
    return { currentTarget: { value } } as unknown as ChangeEvent<HTMLInputElement>;
}

let client: QueryClient;

function render(initialEventTypeKey: 'WEDDING' | null, modules = MODULES) {
    return renderHook(() => usePlanCreateAssignments([], modules, initialEventTypeKey), {
        wrapper: ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
    });
}
```

In the same file, lines 68-74, replace

```tsx
    it('offers every module before an event type is picked', () => {
        const { result } = render(null);

        expect(result.current.orderedModules.map((item) => item.moduleKey)).toEqual(['posts', 'theme', 'rsvp']);
        expect(api.get).not.toHaveBeenCalled();
    });
});
```

with

```tsx
    it('offers every module before an event type is picked', () => {
        const { result } = render(null);

        expect(result.current.orderedModules.map((item) => item.moduleKey)).toEqual(['posts', 'theme', 'rsvp']);
        expect(api.get).not.toHaveBeenCalled();
    });

    it('ticks and locks what Posts and the invitation bring', () => {
        const { result } = render(null, BRINGING);

        act(() => result.current.handleModuleChange(checkbox('posts')));
        expect(result.current.moduleKeys).toEqual(['posts', 'gallery', 'schedule']);
        expect(result.current.lockedModuleKeys).toEqual(['gallery', 'schedule']);

        act(() => result.current.handleModuleChange(checkbox('save_my_date')));
        expect(result.current.moduleKeys).toEqual(['posts', 'save_my_date', 'gallery', 'schedule', 'rsvp']);
        expect(result.current.lockedModuleKeys).toEqual(['gallery', 'schedule', 'rsvp']);
    });

    it('puts back what was ticked before once Posts is unticked', () => {
        const { result } = render(null, BRINGING);

        act(() => result.current.handleModuleChange(checkbox('gallery')));
        act(() => result.current.handleModuleChange(checkbox('posts')));
        act(() => result.current.handleModuleChange(checkbox('posts')));

        expect(result.current.moduleKeys).toEqual(['gallery']);
        expect(result.current.lockedModuleKeys).toEqual([]);
    });

    it('does not bring a module the event type does not support', async () => {
        api.get.mockResolvedValue([matrixRow('schedule', 'UNSUPPORTED')]);

        const { result } = render('WEDDING', BRINGING);
        act(() => result.current.handleModuleChange(checkbox('posts')));

        await waitFor(() => expect(result.current.moduleKeys).toEqual(['posts', 'gallery']));
        expect(result.current.lockedModuleKeys).toEqual(['gallery']);
    });
});
```

No old expectation changes: `MODULES` has neither `gallery` nor `schedule`, so Posts brings nothing there.

Create `components/admin/PlanCreateAssignments.test.tsx`:

```tsx
import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PlanCreateAssignments } from '@/components/admin/PlanCreateAssignments';
import type { PlatformModuleResponseDto } from '@/lib/api/types';
import messages from '@/messages/en.json';

function moduleItem(moduleKey: string, name: string): PlatformModuleResponseDto {
    return { id: moduleKey, moduleKey, name, description: null, isEnabled: true, sortOrder: 0 };
}

afterEach(cleanup);

describe('PlanCreateAssignments', () => {
    it('locks a ticked module that another one brings', () => {
        render(
            <NextIntlClientProvider locale="en" messages={messages}>
                <PlanCreateAssignments
                    eventTypeKey="WEDDING"
                    moduleKeys={['posts', 'gallery']}
                    lockedModuleKeys={['gallery']}
                    eventTypes={[]}
                    modules={[moduleItem('posts', 'Posts'), moduleItem('gallery', 'Gallery'), moduleItem('wishbook', 'Wishbook')]}
                    onEventTypeSelectAction={vi.fn()}
                    onModuleChangeAction={vi.fn()}
                />
            </NextIntlClientProvider>,
        );

        const gallery = screen.getByRole('checkbox', { name: 'Gallery' });
        expect(gallery).toBeChecked();
        expect(gallery).toBeDisabled();
        expect(screen.getByRole('checkbox', { name: 'Posts' })).toBeEnabled();
        expect(screen.getByRole('checkbox', { name: 'Wishbook' })).toBeEnabled();
    });
});
```

- [ ] **Step 2: Run them, see them fail**

Run: `npx vitest run hooks/usePlanCreateAssignments.test.tsx components/admin/PlanCreateAssignments.test.tsx`
Expected: the three new hook tests fail (`expected [ 'posts' ] to deeply equal [ 'posts', 'gallery', 'schedule' ]`, and `lockedModuleKeys`
is `undefined`); the component test fails on `toBeDisabled`.

- [ ] **Step 3: Write the code**

In `hooks/usePlanCreateAssignments.ts`, lines 5-6, replace

```ts
import { useEventTypeModuleMatrix } from '@/hooks/useEventTypeModuleMatrix';
import type { EventTypeConvention, ModuleKey, PlatformEventTypeResponseDto, PlatformModuleResponseDto } from '@/lib/api/types';
```

with

```ts
import { useEventTypeModuleMatrix } from '@/hooks/useEventTypeModuleMatrix';
import type { EventTypeConvention, ModuleKey, PlatformEventTypeResponseDto, PlatformModuleResponseDto } from '@/lib/api/types';
import { bringerOf, withIncludedModules } from '@/lib/includedModules';
```

In the same file, lines 27-28, replace

```ts
    // A module picked before the type's support loaded, or under another type, drops out once unsupported.
    const moduleKeys = useMemo(() => pickedModuleKeys.filter((key) => !unsupported.has(key)), [pickedModuleKeys, unsupported]);
```

with

```ts
    // What is picked and what it brings. The picks themselves stay, so unticking Posts puts back what was ticked before it.
    // A module picked before the type's support loaded, or under another type, drops out once unsupported.
    const moduleKeys = useMemo(() => {
        const offered = new Set(orderedModules.map((moduleItem) => moduleItem.moduleKey));
        return withIncludedModules(pickedModuleKeys.filter((key) => offered.has(key))).filter((key) => offered.has(key));
    }, [orderedModules, pickedModuleKeys]);
    const lockedModuleKeys = useMemo(() => moduleKeys.filter((key) => bringerOf(key, moduleKeys) !== null), [moduleKeys]);
```

In the same file, lines 44-47, replace

```ts
    return {
        eventTypeKey,
        moduleKeys,
        orderedEventTypes,
```

with

```ts
    return {
        eventTypeKey,
        moduleKeys,
        lockedModuleKeys,
        orderedEventTypes,
```

In `components/admin/PlanCreateAssignments.tsx`, lines 12-23, replace

```tsx
export function PlanCreateAssignments({
    eventTypeKey,
    moduleKeys,
    eventTypes,
    modules,
    eventTypeLocked = false,
    onEventTypeSelectAction,
    onModuleChangeAction,
}: {
    eventTypeKey: EventTypeConvention | null;
    moduleKeys: ModuleKey[];
    eventTypes: PlatformEventTypeResponseDto[];
```

with

```tsx
export function PlanCreateAssignments({
    eventTypeKey,
    moduleKeys,
    lockedModuleKeys,
    eventTypes,
    modules,
    eventTypeLocked = false,
    onEventTypeSelectAction,
    onModuleChangeAction,
}: {
    eventTypeKey: EventTypeConvention | null;
    moduleKeys: ModuleKey[];
    // Ticked because another ticked module brings them.
    lockedModuleKeys: ModuleKey[];
    eventTypes: PlatformEventTypeResponseDto[];
```

In the same file, lines 59-77, replace

```tsx
                    {modules.map((moduleItem) => (
                        <label
                            key={moduleItem.moduleKey}
                            className={cn(
                                'flex min-h-10 items-center gap-2 border-b border-border/70 py-2 text-sm font-semibold',
                                moduleItem.isEnabled ? 'cursor-pointer text-ink-muted' : 'cursor-not-allowed text-ink-faint',
                            )}
                        >
                            <input
                                type="checkbox"
                                value={moduleItem.moduleKey}
                                checked={moduleKeys.includes(moduleItem.moduleKey)}
                                onChange={onModuleChangeAction}
                                disabled={!moduleItem.isEnabled}
                                className="h-4 w-4 accent-primary"
                            />
                            <span>{moduleItem.name}</span>
                        </label>
                    ))}
```

with

```tsx
                    {modules.map((moduleItem) => {
                        const disabled = !moduleItem.isEnabled || lockedModuleKeys.includes(moduleItem.moduleKey);
                        return (
                            <label
                                key={moduleItem.moduleKey}
                                className={cn(
                                    'flex min-h-10 items-center gap-2 border-b border-border/70 py-2 text-sm font-semibold',
                                    disabled ? 'cursor-not-allowed text-ink-faint' : 'cursor-pointer text-ink-muted',
                                )}
                            >
                                <input
                                    type="checkbox"
                                    value={moduleItem.moduleKey}
                                    checked={moduleKeys.includes(moduleItem.moduleKey)}
                                    onChange={onModuleChangeAction}
                                    disabled={disabled}
                                    className="h-4 w-4 accent-primary"
                                />
                                <span>{moduleItem.name}</span>
                            </label>
                        );
                    })}
```

In `components/admin/PlanCreateForm.tsx`, line 638, replace

```tsx
                        moduleKeys={assignments.moduleKeys}
```

with

```tsx
                        moduleKeys={assignments.moduleKeys}
                        lockedModuleKeys={assignments.lockedModuleKeys}
```

- [ ] **Step 4: Run them, see them pass**

Run: `npx vitest run hooks/usePlanCreateAssignments.test.tsx components/admin/PlanCreateAssignments.test.tsx`
Expected: 7 tests pass.

- [ ] **Step 5: Commit**

```bash
git add hooks/usePlanCreateAssignments.ts hooks/usePlanCreateAssignments.test.tsx components/admin/PlanCreateAssignments.tsx components/admin/PlanCreateAssignments.test.tsx components/admin/PlanCreateForm.tsx
git commit -m "Tick and lock what a new plan's modules bring" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task D3: The grid's locked switch

Clicking a cell of the plan modules grid opens a popover with "Included in plan". For a module that another one on the plan
brings, that switch is on and locked, with one new line under it. The settings below it stay editable. A module the event type
doesn't support has no popover, so nothing changes there. The confirmation list keeps its rows: it already says
"Included: No → Yes" when a locked module is added.

**Files:**
- Create: `components/admin/plans/PlanModuleIncludedSwitch.tsx`
- Modify: `hooks/usePlanModuleCellDraft.ts:10-11, 42-43, 98, 134-136`
- Modify: `components/admin/plans/PlanModuleConfigPopover.tsx:7-29, 46-53`
- Modify: `components/admin/plans/PlanModuleGrid.tsx:94-95`
- Modify: `messages/en.json:4743`, `messages/el.json:4875`
- Test: `hooks/usePlanModuleCellDraft.test.tsx`, `components/admin/plans/PlanModuleIncludedSwitch.test.tsx`

Needs D1.

- [ ] **Step 1: Write the failing tests**

In `hooks/usePlanModuleCellDraft.test.tsx`, line 10, replace

```tsx
vi.mock('@/lib/api/client', () => ({ api: { patch: (...a: unknown[]) => apiPatch(...a), put: vi.fn() } }));
```

with

```tsx
const apiPut = vi.fn().mockResolvedValue({});
vi.mock('@/lib/api/client', () => ({ api: { patch: (...a: unknown[]) => apiPatch(...a), put: (...a: unknown[]) => apiPut(...a) } }));
```

In the same file, lines 97-101, replace

```tsx
        act(() => result.current.handleLimitValueChange('accessDaysAfterEvent', '0'));
        expect(result.current.canSave).toBe(true);
        expect(result.current.fieldErrors.accessDaysAfterEvent).toBeUndefined();
    });
});
```

with

```tsx
        act(() => result.current.handleLimitValueChange('accessDaysAfterEvent', '0'));
        expect(result.current.canSave).toBe(true);
        expect(result.current.fieldErrors.accessDaysAfterEvent).toBeUndefined();
    });
});

describe('usePlanModuleCellDraft with a module another one brings', () => {
    function openSchedule(moduleKeys: string[]) {
        const schedule = {
            planId: 'p1',
            moduleKey: 'schedule',
            kind: moduleKeys.includes('schedule') ? 'included' : 'excluded',
            config: {},
            seedConfig: {},
        } as EditableCell;
        const onPlan = { id: 'p1', name: 'Plus', moduleKeys } as PlanTierResponseDto;
        return renderHook(() => usePlanModuleCellDraft({ cell: schedule, plan: onPlan, onSavedAction: vi.fn() }), { wrapper }).result;
    }

    it('stays on, and names Posts when the invitation brings it too', () => {
        const result = openSchedule(['save_my_date', 'posts', 'schedule']);
        expect(result.current.bringer).toBe('posts');

        act(() => result.current.handleIncludedChange(false));
        expect(result.current.included).toBe(true);
        expect(result.current.canSave).toBe(false);
    });

    it('leaves its settings editable', () => {
        const result = openSchedule(['save_my_date', 'schedule']);
        act(() => result.current.handleLimitModeChange('maxSections', true));
        expect(result.current.canSave).toBe(true);
    });

    it('can be switched off once nothing brings it', () => {
        const result = openSchedule(['schedule', 'gallery']);
        expect(result.current.bringer).toBeNull();

        act(() => result.current.handleIncludedChange(false));
        expect(result.current.included).toBe(false);
        expect(result.current.canSave).toBe(true);
    });

    // A plan saved before the server added the modules by itself.
    it('is added by a save when the plan lacks it', async () => {
        const result = openSchedule(['posts']);
        expect(result.current.included).toBe(true);

        act(() => result.current.requestSave());
        expect(result.current.pending).toMatchObject({ includedBefore: false, includedAfter: true });
        await act(async () => {
            await result.current.confirmSave();
        });
        expect(apiPut).toHaveBeenCalledWith('/api/admin/plan-tiers/p1/modules', { moduleKeys: ['posts', 'schedule'] });
    });
});
```

Create `components/admin/plans/PlanModuleIncludedSwitch.test.tsx`:

```tsx
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PlanModuleIncludedSwitch } from '@/components/admin/plans/PlanModuleIncludedSwitch';
import en from '@/messages/en.json';

const onIncludedChangeAction = vi.fn();

function renderSwitch(bringerName: string | null) {
    return render(
        <NextIntlClientProvider locale="en" messages={en}>
            <PlanModuleIncludedSwitch included bringerName={bringerName} onIncludedChangeAction={onIncludedChangeAction} />
        </NextIntlClientProvider>,
    );
}

afterEach(() => {
    cleanup();
    onIncludedChangeAction.mockClear();
});

describe('PlanModuleIncludedSwitch', () => {
    it('is on and locked, and says what brings the module', () => {
        renderSwitch('Posts');
        const included = screen.getByRole('switch', { name: 'Included in plan' });
        expect(included).toBeChecked();
        expect(included).toBeDisabled();
        expect(screen.getByText('Comes with Posts.')).toBeInTheDocument();
    });

    it('is a plain switch when nothing brings the module', () => {
        renderSwitch(null);
        expect(screen.queryByText(/Comes with/)).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('switch', { name: 'Included in plan' }));
        expect(onIncludedChangeAction).toHaveBeenCalledWith(false);
    });
});
```

- [ ] **Step 2: Run them, see them fail**

Run: `npx vitest run hooks/usePlanModuleCellDraft.test.tsx components/admin/plans/PlanModuleIncludedSwitch.test.tsx`
Expected: three of the four new hook tests fail (`bringer` is `undefined`, `included` is `false`); the second file fails with
`Failed to resolve import "@/components/admin/plans/PlanModuleIncludedSwitch"`.

- [ ] **Step 3: Write the code**

In `messages/en.json`, line 4743, replace

```json
                    "includedSwitch": "Included in plan",
```

with

```json
                    "includedSwitch": "Included in plan",
                    "comesWith": "Comes with {module}.",
```

In `messages/el.json`, line 4875, replace

```json
                    "includedSwitch": "Περιλαμβάνεται στο πλάνο",
```

with

```json
                    "includedSwitch": "Περιλαμβάνεται στο πλάνο",
                    "comesWith": "Περιλαμβάνεται με την ενότητα {module}.",
```

In `hooks/usePlanModuleCellDraft.ts`, lines 10-11, replace

```ts
import type { PartnerRole, PlanTierResponseDto } from '@/lib/api/types';
import {
```

with

```ts
import type { PartnerRole, PlanTierResponseDto } from '@/lib/api/types';
import { bringerOf } from '@/lib/includedModules';
import {
```

In the same file, line 43, replace

```ts
    const [included, setIncluded] = useState(cell.kind === 'included');
```

with

```ts
    // On and locked while another module on the plan brings it. The server keeps it on the plan either way.
    const bringer = useMemo(() => bringerOf(cell.moduleKey, plan.moduleKeys), [cell.moduleKey, plan.moduleKeys]);
    const [picked, setPicked] = useState(cell.kind === 'included');
    const included = bringer !== null || picked;
```

In the same file, line 98, replace

```ts
    const handleIncludedChange = useCallback((next: boolean) => setIncluded(next), []);
```

with

```ts
    const handleIncludedChange = useCallback((next: boolean) => setPicked(next), []);
```

In the same file, lines 134-137, replace

```ts
    return {
        fields,
        included,
        knownDraft,
```

with

```ts
    return {
        fields,
        included,
        bringer,
        knownDraft,
```

Create `components/admin/plans/PlanModuleIncludedSwitch.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';

import { AdminSwitch } from '@/components/admin/AdminSwitch';

export function PlanModuleIncludedSwitch({
    included,
    bringerName,
    onIncludedChangeAction,
}: {
    included: boolean;
    // The module on the plan that brings this one, which locks the switch. null: nothing does.
    bringerName: string | null;
    onIncludedChangeAction: (next: boolean) => void;
}) {
    const t = useTranslations('AdminPage.plans.grid.cell');

    return (
        <div className="mt-3">
            {/* Switch */}
            <div className="rounded-lg border border-border">
                <AdminSwitch
                    label={t('includedSwitch')}
                    checked={included}
                    disabled={bringerName !== null}
                    onCheckedChangeAction={onIncludedChangeAction}
                />
            </div>
            {/* What brings it */}
            {bringerName !== null && <p className="mt-1.5 text-xs text-ink-muted">{t('comesWith', { module: bringerName })}</p>}
        </div>
    );
}
```

In `components/admin/plans/PlanModuleConfigPopover.tsx`, lines 7-29, replace

```tsx
import { AdminSwitch } from '@/components/admin/AdminSwitch';
import { PlanModuleChangeList } from '@/components/admin/plans/PlanModuleChangeList';
import { PlanModuleConfigFields } from '@/components/admin/plans/PlanModuleConfigFields';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import { type EditableCell, usePlanModuleCellDraft } from '@/hooks/usePlanModuleCellDraft';
import { adminErrorMessageKey } from '@/lib/adminUtils';
import type { PlanTierResponseDto } from '@/lib/api/types';

export function PlanModuleConfigPopover({
    cell,
    plan,
    moduleName,
    anchor,
    onCloseAction,
}: {
    cell: EditableCell;
    plan: PlanTierResponseDto;
    moduleName: string;
    anchor: HTMLElement;
    onCloseAction: () => void;
}) {
    const t = useTranslations('AdminPage');
    const draft = usePlanModuleCellDraft({ cell, plan, onSavedAction: onCloseAction });
```

with

```tsx
import { PlanModuleChangeList } from '@/components/admin/plans/PlanModuleChangeList';
import { PlanModuleConfigFields } from '@/components/admin/plans/PlanModuleConfigFields';
import { PlanModuleIncludedSwitch } from '@/components/admin/plans/PlanModuleIncludedSwitch';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import { useLocalizedModuleLabel } from '@/hooks/useLocalizedModuleLabel';
import { type EditableCell, usePlanModuleCellDraft } from '@/hooks/usePlanModuleCellDraft';
import { adminErrorMessageKey } from '@/lib/adminUtils';
import type { PlanTierResponseDto, PlatformModuleResponseDto } from '@/lib/api/types';

export function PlanModuleConfigPopover({
    cell,
    plan,
    modules,
    moduleName,
    anchor,
    onCloseAction,
}: {
    cell: EditableCell;
    plan: PlanTierResponseDto;
    modules: PlatformModuleResponseDto[];
    moduleName: string;
    anchor: HTMLElement;
    onCloseAction: () => void;
}) {
    const t = useTranslations('AdminPage');
    const moduleLabel = useLocalizedModuleLabel(modules);
    const draft = usePlanModuleCellDraft({ cell, plan, onSavedAction: onCloseAction });
```

In the same file, lines 46-53, replace

```tsx
                            {/* Included */}
                            <div className="mt-3 rounded-lg border border-border">
                                <AdminSwitch
                                    label={t('plans.grid.cell.includedSwitch')}
                                    checked={draft.included}
                                    onCheckedChangeAction={draft.handleIncludedChange}
                                />
                            </div>
```

with

```tsx
                            {/* Included */}
                            <PlanModuleIncludedSwitch
                                included={draft.included}
                                bringerName={draft.bringer && moduleLabel(draft.bringer).name}
                                onIncludedChangeAction={draft.handleIncludedChange}
                            />
```

In `components/admin/plans/PlanModuleGrid.tsx`, lines 94-95, replace

```tsx
                    plan={grid.openCellPlan}
                    moduleName={moduleName(grid.openCell.cell.moduleKey)}
```

with

```tsx
                    plan={grid.openCellPlan}
                    modules={modules}
                    moduleName={moduleName(grid.openCell.cell.moduleKey)}
```

- [ ] **Step 4: Run them, see them pass**

Run: `npx vitest run hooks/usePlanModuleCellDraft.test.tsx components/admin/plans/PlanModuleIncludedSwitch.test.tsx`
Expected: 12 tests pass.

- [ ] **Step 5: Commit**

```bash
git add hooks/usePlanModuleCellDraft.ts hooks/usePlanModuleCellDraft.test.tsx components/admin/plans/PlanModuleIncludedSwitch.tsx components/admin/plans/PlanModuleIncludedSwitch.test.tsx components/admin/plans/PlanModuleConfigPopover.tsx components/admin/plans/PlanModuleGrid.tsx messages/en.json messages/el.json
git commit -m "Lock the plan switch of a module another one brings" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task D4: A story for the locked switch

**Files:**
- Create: `components/admin/plans/PlanModuleIncludedSwitch.stories.tsx`

Needs D3.

- [ ] **Step 1: Write the story**

Create `components/admin/plans/PlanModuleIncludedSwitch.stories.tsx`:

```tsx
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { withAdminShell } from '@/.storybook/admin';
import { PlanModuleIncludedSwitch } from '@/components/admin/plans/PlanModuleIncludedSwitch';

const meta = {
    title: 'Admin/Plans/IncludedSwitch',
    component: PlanModuleIncludedSwitch,
    args: { included: true, bringerName: null, onIncludedChangeAction: fn() },
    decorators: [withAdminShell],
    tags: ['visual-desktop-only'],
} satisfies Meta<typeof PlanModuleIncludedSwitch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unlocked: Story = {};

// Schedule on a plan with Posts.
export const Locked: Story = { args: { bringerName: 'Posts' } };
```

- [ ] **Step 2: Check it**

Run: `npx tsc --noEmit`
Expected: no output. Then open Storybook (`npm run storybook`), "Admin / Plans / IncludedSwitch", in English and Greek: in Locked
the switch is on and grey, and the new line under it reads at full strength.

- [ ] **Step 3: Commit**

```bash
git add components/admin/plans/PlanModuleIncludedSwitch.stories.tsx
git commit -m "Add a story for the locked plan switch" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task D5: Every invitation offers Schedule and RSVP

No code changes: the setup guide, the + button and the ready sections already read the event's modules. This test keeps it so for
each of the six event types that have an invitation setup.

**Files:**
- Test: `lib/invitationBringsSections.test.ts`

Needs D1.

- [ ] **Step 1: Write the test**

Create `lib/invitationBringsSections.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

import { storyModules } from '@/.storybook/fixtures';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { moduleOfBlock } from '@/lib/feedModuleBlocks';
import { premiumTiles } from '@/lib/feedModuleTiles';
import { EVERY_SECTION_SINCE, everySection, type StarterEvent } from '@/lib/feedStarterSections';
import { withIncludedModules } from '@/lib/includedModules';
import { sectionCopy } from '@/lib/invitation/__fixtures__/sectionStart';
import { setupConfig } from '@/lib/invitationSetup/config';
import { isExtraAvailable } from '@/lib/invitationSetup/extras';

// An event that has the invitation and only what it brings.
const modules = storyModules(withIncludedModules(['save_my_date']) as never);
const empty = { ...defaultFeedLayout(), sections: [] };

const TYPES = ['WEDDING', 'BAPTISM', 'BIRTHDAY', 'BABY_SHOWER', 'GENDER_REVEAL', 'GRADUATION'];

describe.each(TYPES)('the invitation of a %s offers Schedule and RSVP', (eventType) => {
    it('in the setup guide', () => {
        const offered = setupConfig(eventType)!.extras.filter((id) => isExtraAvailable(empty, id, { eventType, modules }));
        expect(offered).toEqual(expect.arrayContaining(['rsvp', 'program']));
    });

    it('under the + button', () => {
        const tiles = premiumTiles({ document: empty, modules, offers: [], canAdd: true });
        expect(tiles).toEqual(
            expect.arrayContaining([
                { module: 'rsvp', action: 'add' },
                { module: 'schedule', action: 'add' },
            ]),
        );
    });

    it('in the ready sections', () => {
        const event = { eventType, modules, createdAt: EVERY_SECTION_SINCE } as StarterEvent;
        const kinds = everySection(event, sectionCopy('el')).map((section) => moduleOfBlock(section) ?? section.type);
        expect(kinds).toEqual(expect.arrayContaining(['schedule', 'feedRsvp']));
    });
});
```

- [ ] **Step 2: Run it**

Run: `npx vitest run lib/invitationBringsSections.test.ts`
Expected: 18 tests pass at once. To see that it can fail, change `withIncludedModules(['save_my_date'])` to `['save_my_date']`, run it
again (all 18 go red), and change it back.

- [ ] **Step 3: Check part 1 as a whole**

Run: `npx tsc --noEmit && npx eslint . && npx vitest run`
Expected: no type or lint errors, every test passes.

- [ ] **Step 4: Commit**

```bash
git add lib/invitationBringsSections.test.ts
git commit -m "Test that every invitation offers its schedule and RSVP" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```
