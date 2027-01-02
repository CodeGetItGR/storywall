# KAN-328 Save my date host pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An event with Save my date (with or without the wall or the Schedule module) lets its host set the date, place and schedule the invitation shows; guests still need the Schedule module for the Schedule tool.

**Architecture:** guestwall-be treats `save_my_date` as a second key that opens the event's sessions (detail, session endpoints, published invitation data) and turns on `showsDetailsSettings`. storywall follows: the editor's event data, Settings (date, place, venue), the Schedule page and the lite route guard accept Save my date, and Manage gets a Schedule entry when the Schedule module is missing. Spec: `docs/superpowers/specs/2026-12-01-kan-328-save-my-date-host-pages-design.md`.

**Tech Stack:** Spring Boot + JUnit (guestwall-be, `C:\Users\User\IdeaProjects\event_social_media`), Next.js + vitest (storywall).

---

## Part A: guestwall-be (branch `claude/kan-328-smd-host-pages` from `origin/staging`, in its own git worktree)

### Task A1: Capabilities show the details on a Save my date event

**Files:** Modify `src/main/java/event_social_media/service/event/EventCapabilities.java` (`of`); Test `src/test/java/event_social_media/service/event/EventCapabilitiesTest.java`.

- [ ] Failing test:

```java
@Test
void aSaveMyDateEventShowsItsDetailsSettingsWithoutTakingGuests() {
    EventCapabilitiesDto capabilities = EventCapabilities.of(keys("save_my_date"), List.of(), false);
    assertFalse(capabilities.takesGuests());
    assertTrue(capabilities.showsDetailsSettings());
    assertFalse(capabilities.showsShareLinks());
    assertFalse(EventCapabilities.of(keys("gallery"), List.of(), false).showsDetailsSettings());
}
```

- [ ] Run `./gradlew test --tests '*EventCapabilitiesTest'`: FAIL.
- [ ] In `of`, compute `boolean showsDetails = takesGuests || paidModuleKeys.contains(ModuleKey.SAVE_MY_DATE.getKey());` and pass it as the `showsDetailsSettings` argument (5th constructor argument) instead of `takesGuests`.
- [ ] Run again: PASS. Commit `KAN-328: a Save my date event shows its date and place settings`.

### Task A2: Session endpoints open with Save my date

**Files:** Modify `src/main/java/event_social_media/service/event/EventSessionService.java`; Create `src/test/java/event_social_media/service/event/EventSessionSaveMyDateTest.java`.

- [ ] Failing test (same fixtures as `EventSessionModuleAndQuotaTest`):

```java
@SpringBootTest
@Transactional
class EventSessionSaveMyDateTest {
    @Autowired private EventSessionService eventSessionService;
    @Autowired private EventModuleRepository eventModuleRepository;
    @Autowired private PlanTierService planTierService;
    @Autowired private TestFixtures fixtures;

    private User host;
    private Event event;

    @BeforeEach
    void setUp() {
        host = fixtures.newUser();
        event = fixtures.newEventHostedBy(host);
        fixtures.seedModules(event, eventModuleRepository);
    }

    private EventSessionRequestDto request(String title) {
        EventSessionRequestDto dto = new EventSessionRequestDto();
        dto.setEventId(event.getId());
        dto.setTitle(title);
        dto.setDisplayOrder(0);
        return dto;
    }

    @Test
    void aSaveMyDateOnlyEventsHostAddsEditsAndListsSessions() {
        planTierService.setModules(event.getPlanTier().getId(), Set.of("save_my_date"));

        EventSessionResponseDto created = eventSessionService.create(request("Ceremony"), host.getId());
        EventSessionPatchDto patch = new EventSessionPatchDto();
        patch.setTitle("Church");
        eventSessionService.patch(created.getId(), patch, host.getId());

        assertEquals(List.of("Church"), eventSessionService.findByEventId(event.getId(), host.getId()).stream()
                .map(EventSessionResponseDto::getTitle).toList());
    }

    @Test
    void anEventWithNeitherScheduleNorSaveMyDateIsRefused() {
        planTierService.setModules(event.getPlanTier().getId(), Set.of("posts"));

        ConflictException create = assertThrows(ConflictException.class,
                () -> eventSessionService.create(request("Ceremony"), host.getId()));
        assertEquals(ErrorCode.MODULE_NOT_AVAILABLE, create.getErrorCode());
        ConflictException list = assertThrows(ConflictException.class,
                () -> eventSessionService.findByEventId(event.getId(), host.getId()));
        assertEquals(ErrorCode.MODULE_NOT_AVAILABLE, list.getErrorCode());
    }
}
```

- [ ] Run `./gradlew test --tests '*EventSessionSaveMyDateTest'`: first test FAILS with MODULE_NOT_AVAILABLE.
- [ ] Implement two private helpers in `EventSessionService` and use them in place of the four `ModuleKey.SCHEDULE` calls (`findByEventId`, `findById`: read; `create`, `patch`: setup):

```java
// The schedule's sessions: the Schedule module's, and since KAN-328 also Save my date's, whose
// invitation shows them. Neither: the Schedule module's refusal, as before.
private void requireSessionsReadable(UUID eventId) {
    if (moduleAvailabilityService.isReadable(eventId, ModuleKey.SAVE_MY_DATE)) return;
    moduleAvailabilityService.requireReadable(eventId, ModuleKey.SCHEDULE);
}

private void requireSessionsEditable(UUID eventId) {
    if (moduleAvailabilityService.isAvailableForSetup(eventId, ModuleKey.SAVE_MY_DATE)) return;
    moduleAvailabilityService.requireAvailableForSetup(eventId, ModuleKey.SCHEDULE);
}
```

  `ModuleAvailabilityService` has no `isAvailableForSetup`; add it next to `requireAvailableForSetup`, sharing its test (suspended events stay refused through `requireAvailableForSetup`'s `refuseIfSuspended`, so `isAvailableForSetup` returns false for a suspended event):

```java
/** {@link #requireAvailableForSetup} as a question; false for a suspended event. */
@Transactional(readOnly = true)
public boolean isAvailableForSetup(UUID eventId, ModuleKey moduleKey) {
    EventModuleGates.Inputs inputs = gateInputs(eventId);
    return !inputs.suspended() && !inputs.deleted()
            && purchased(inputs, moduleKey.getKey(), globallyEnabledKeys())
            && Boolean.TRUE.equals(inputs.enabledOnEvent().get(moduleKey.getKey()));
}
```

  (Check the record accessor name for "suspended" in `EventModuleGates.Inputs` and use it; refactor `requireAvailableForSetup` to call the same expression.)
- [ ] Run the new test and `*EventSessionModuleAndQuotaTest`: PASS. Commit `KAN-328: Save my date opens the event's schedule to its host`.

### Task A3: Event detail and invitation data carry sessions with Save my date

**Files:** Modify `service/event/EventService.java` (detail, `if (modules.isReadable(ModuleKey.SCHEDULE))`), `service/invitation/InvitationEventLink.java` (`eventData`); Tests: `EventCapabilitiesIntegrationTest` (detail) and `InvitationEventLinkTest`.

- [ ] Failing tests: in `EventCapabilitiesIntegrationTest`, a Save my date-only plan's detail has `showsDetailsSettings` true and non-null `sessions`:

```java
@Test
void aSaveMyDateOnlyEventShowsItsDetailsAndSendsItsSessions() {
    planTierService.setModules(event.getPlanTier().getId(), Set.of("save_my_date"));

    EventDetailResponseDto detail = eventService.findById(event.getId(), host.getId());

    assertTrue(detail.getCapabilities().showsDetailsSettings());
    assertNotNull(detail.getSessions());
}
```

  (Use the same detail call the file's `capabilities()` helper uses.) In `InvitationEventLinkTest`, copy the existing "sessions need the schedule" test into one where the plan has `save_my_date` and no `schedule`, and assert the sessions are listed.
- [ ] Run: FAIL.
- [ ] `EventService`: `if (modules.isReadable(ModuleKey.SCHEDULE) || modules.isReadable(ModuleKey.SAVE_MY_DATE))`.
- [ ] `InvitationEventLink`: `shown.sessions() && (modules.isAvailable(ModuleKey.SCHEDULE.getKey()) || modules.isAvailable(ModuleKey.SAVE_MY_DATE.getKey()))`; update the `InvitationEventDataDto` `@param sessions` javadoc to "null unless the plan has the schedule or Save my date".
- [ ] Run: PASS. Commit `KAN-328: the event's sessions reach the invitation with Save my date`.

### Task A4: Full backend suite, PR

- [ ] `./gradlew test` (background): all green.
- [ ] Push, open PR into `staging`: title `KAN-328: Save my date opens the event's schedule, date and place to its host`; body says storywall PR follows and deploy order (backend first).

## Part B: storywall (branch `claude/kan-328-smd-host-pages`)

### Task B1: Editor's event data keeps sessions with Save my date

**Files:** `lib/invitation/eventData.ts`, test `lib/invitation/eventData.test.ts`.

- [ ] Failing test: an event whose modules are only `save_my_date` (available) with one session gets `sessions` of length 1.
- [ ] Change `has` to accept `'save_my_date'` and use `(has('schedule') || has('save_my_date')) && event.sessions`.
- [ ] `npx vitest run lib/invitation/eventData.test.ts`: PASS. Commit.

### Task B2: Save my date opens sessions and the Schedule page

**Files:** `lib/eventLifecycle.ts` (new helper), `hooks/useEventSessions.ts`, `lib/eventCapabilities.ts`, `components/schedule/ScheduleScreen.tsx`, `app/(main)/(app)/(event)/events/[eventId]/tools/schedule/page.tsx`; tests `lib/eventCapabilities.test.ts`, `components/schedule/ScheduleScreen.test.tsx`.

- [ ] Add to `lib/eventLifecycle.ts`:

```ts
// The event's schedule (sessions) is open to its host: the Schedule module, or Save my date, whose invitation
// shows it (KAN-328). Guests still need the Schedule module for the Schedule tool.
export function hostsScheduleAvailable(modules: EventModuleResponseDto[] | null | undefined): boolean {
    return isModuleAvailable(modules, 'schedule') || isModuleAvailable(modules, 'save_my_date');
}
```

- [ ] `useEventSessions`: enabled when `readableModuleKeys(event)` has `schedule` or `save_my_date` (read both through `useModuleReadable`).
- [ ] `isLiteEventRouteAllowed`: when `isModuleAvailable(event.modules, 'save_my_date')`, also allow `routes.events.tools.schedule(id)` exactly. Test: a Save my date-only lite event allows `/events/e1/tools/schedule`, a bundle event still doesn't.
- [ ] `ScheduleScreen`: `const scheduleEnabled = scheduleModule?.isAvailable ?? false;` stays the guest rule; add `const hostScheduleEnabled = hostsScheduleAvailable(activeEvent?.modules);` and use it in `canManageSchedule` and the editor notice (`canEdit && !hostScheduleEnabled`). A viewer who can't edit and has no Schedule module gets the `moduleUnavailable` notice and no list. Back link: `activeEvent ? eventHomeHref(activeEvent) : routes.events.feed(eventId)`.
- [ ] Schedule `page.tsx` prefetch: readable `schedule` or `save_my_date`.
- [ ] Tests in `ScheduleScreen.test.tsx`: host of a Save my date-only event sees the edit toggle and Add; a guest of an event with posts + Save my date and no Schedule sees the notice and no sessions.
- [ ] `npx vitest run lib/eventCapabilities.test.ts components/schedule`: PASS. Commit.

### Task B3: Settings date, place and venue

**Files:** `lib/settingsPreview.ts` (`showsVenuePart`), `hooks/useSettingsScheduleForm.ts`; tests `lib/settingsPreview.test.ts`, the date form's test if there is one (`hooks/useSettingsScheduleForm.test.tsx`, else add a case to `SettingsTab.test.tsx`).

- [ ] `showsVenuePart`: `(takesGuests || smd) && hasVenueConvention && hostsScheduleAvailable(event.modules)`, `smd = isModuleAvailable(event.modules, 'save_my_date')`. Test: a Save my date-only wedding shows it; a gallery-only wedding doesn't.
- [ ] Date form: when `event.schedule.timezone` is null and the patch sets `startAt`, add `patch.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone`. Test: saving a first date on an event without a time zone sends `timezone`.
- [ ] Vitest: PASS. Commit.

### Task B4: Manage nav Schedule entry

**Files:** `lib/manageSections.ts`, `hooks/useManageNav.ts`, `hooks/useManageSectionLabel.ts`, `components/manage/nav/manageNavIcons.ts`; tests `lib/manageSections.test.ts`.

- [ ] `ManagePage` gains `'schedule'`; `manageNavGroups` event group becomes `['overview', 'settings', 'schedule', 'theme', 'billing', 'gift']`; `isManagePage` includes it; `manageNavHref` returns `routes.events.tools.schedule(eventId)` for it.
- [ ] `useManageNav`: `schedule: !isDeleted && !isDraft && isModuleAvailable(activeEvent.modules, 'save_my_date') && !isModuleAvailable(activeEvent.modules, 'schedule')`.
- [ ] `useManageSectionLabel`: `if (key === 'schedule') return moduleCopy('schedule').name;`.
- [ ] `manageNavIcons`: `schedule: CalendarDays` (the Tools menu's icon).
- [ ] Tests: `visibleManageNav` with `schedule: true` puts it after settings; `manageNavHref(…, 'schedule')` is the Schedule page. Update existing `visibleManageNav` calls/tests for the new key.
- [ ] Vitest: PASS. Commit.

### Task B5: Checks and PR

- [ ] `npx tsc --noEmit`, `npx eslint .`, `npx vitest run`: clean.
- [ ] `git checkout -- AGENTS.md` if a dev run touched it; stage by name.
- [ ] Push, PR into `staging`: `KAN-328: Save my date gives its host the date, place and schedule pages`, linking the backend PR and the deploy order (backend first). SEO check: no route added or changed for public pages.
