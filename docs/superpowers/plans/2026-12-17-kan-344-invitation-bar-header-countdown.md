# KAN-344 Invitation bar, header switch, countdown, in-place photo prompt — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the owner's KAN-344 changes from
`docs/superpowers/specs/2026-12-17-kan-344-invitation-bar-header-countdown-design.md`: the phone bar in the Invitation
view, the switch in the header / Invitation top row, the countdown under the cover, no edit mode in Social Feed, and the
photo prompt edited in place with admin-managed ready-made prompts.

**Architecture:** Part A (guestwall-be) adds a `kind` to the ready-made texts so photo prompts live in the same admin
list; it is merged and running on staging before Part B ships. Part B (storywall) keeps the existing published-bar
pattern (`lib/feedBar.ts` + `usePublishFeedBar`), adds a pure slot rule (`lib/feedBarSlots.ts`), moves the switch and
countdown through `FeedTopFrame` / `Header` props, narrows edit mode to the Save my date Invitation view, and adds a
`useFeedPromptEdit` hook that saves the prompt through the same layout save the editor uses.

**Tech Stack:** Spring Boot 3 + Flyway + JUnit/MockMvc (guestwall-be); Next.js App Router, React 19, TanStack Query,
next-intl, Tailwind 4, Vitest + Testing Library, Storybook (storywall).

**Rules that apply throughout (from CLAUDE.md):**
- No user-facing text changes beyond the strings approved in the spec's **Text** section. Anything else: stop and ask.
- Every visual section boundary in JSX gets a short `{/* Name */}` comment.
- Logic goes in hooks or `lib/`; components stay render shells.
- Every image has real, localized alt text.
- Never `git stash` bare in a worktree; use WIP commits.
- Commit messages start with `KAN-344:` and end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

---

## Part A — guestwall-be (`C:\Users\User\IdeaProjects\event_social_media`)

### Task A0: Worktree

- [ ] **Step 1: Create the branch from the latest staging**

```bash
cd C:/Users/User/IdeaProjects/event_social_media
git fetch origin staging
git worktree add ../event_social_media-kan-344 -b claude/kan-344-photo-prompt-texts origin/staging --no-track
cd ../event_social_media-kan-344
git ls-tree --name-only origin/staging src/main/resources/db/migration/ | sort -V | tail -1
```

Expected: the last migration is `V241__order_ad_match.sql` or later. Use the next free number below (V242 when this
plan was written). Check no other branch claimed that number:
`git log --all --oneline -- "src/main/resources/db/migration/V242*"` must print nothing.

### Task A1: Migration and enum

**Files:**
- Create: `src/main/resources/db/migration/V242__invitation_text_kinds.sql`
- Create: `src/main/java/event_social_media/model/invitation/InvitationTextKind.java`
- Modify: `src/main/java/event_social_media/model/invitation/InvitationText.java`

- [ ] **Step 1: Write the migration**

```sql
-- KAN-344: ready-made photo prompts share the ready-made texts list, told apart by kind. Every text saved so far is
-- an invitation text.
ALTER TABLE invitation_texts ADD COLUMN kind VARCHAR(20) NOT NULL DEFAULT 'INVITATION';
ALTER TABLE invitation_texts
    ADD CONSTRAINT invitation_texts_kind_check CHECK (kind IN ('INVITATION', 'PHOTO_PROMPT'));

DROP INDEX idx_invitation_texts_event_type;
CREATE INDEX idx_invitation_texts_kind_event_type ON invitation_texts (kind, event_type, language, sort_order);
```

- [ ] **Step 2: Add the enum**

```java
package event_social_media.model.invitation;

/** KAN-344: what a ready-made text is for: the invitation's text section, or the feed's photo prompt. */
public enum InvitationTextKind {
    INVITATION,
    PHOTO_PROMPT;

    /** The longest body a text of this kind may have: a photo prompt is one short line in the feed. */
    public int bodyMax() {
        return this == PHOTO_PROMPT ? 80 : 2000;
    }
}
```

- [ ] **Step 3: Add the field to `InvitationText`** (after `id`, with imports `jakarta.persistence.EnumType` and
  `jakarta.persistence.Enumerated`)

```java
    /** KAN-344: an invitation text or a photo prompt. */
    @NotNull
    @Enumerated(EnumType.STRING)
    @ColumnDefault("'INVITATION'")
    @Column(name = "kind", nullable = false, length = 20)
    private InvitationTextKind kind = InvitationTextKind.INVITATION;
```

- [ ] **Step 4: Compile**

Run: `./gradlew compileJava` (Windows: `.\gradlew.bat compileJava`)
Expected: BUILD SUCCESSFUL.

- [ ] **Step 5: Commit**

```bash
git add src/main/resources/db/migration/V242__invitation_text_kinds.sql src/main/java/event_social_media/model/invitation/
git commit -m "KAN-344: invitation texts get a kind (invitation text or photo prompt)"
```

### Task A2: Failing tests for kinds

**Files:**
- Modify: `src/test/java/event_social_media/controller/invitation/InvitationTextAdminControllerTest.java`

- [ ] **Step 1: Add the tests** (before `private Map<String, Object> valid()`)

```java
    @Test
    void aText_isAnInvitationText_unlessItSaysOtherwise() throws Exception {
        UUID id = create(valid());
        mockMvc.perform(as(get(PATH)))
                .andExpect(jsonPath("$[?(@.id == '" + id + "')].kind").value(hasItem("INVITATION")));
    }

    @Test
    void theHostList_givesOneKind_invitationTextsByDefault() throws Exception {
        UUID text = create(Map.of("eventType", "BIRTHDAY", "language", "el", "label", "T", "body", "Κείμενο"));
        UUID prompt = create(Map.of("kind", "PHOTO_PROMPT", "eventType", "BIRTHDAY", "language", "el", "label", "P",
                "body", "Η τούρτα"));

        mockMvc.perform(get("/api/invitation-texts").param("eventType", "BIRTHDAY").param("language", "el"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id").value(hasItem(text.toString())))
                .andExpect(jsonPath("$[*].id").value(not(hasItem(prompt.toString()))));
        mockMvc.perform(get("/api/invitation-texts").param("eventType", "BIRTHDAY").param("language", "el")
                        .param("kind", "PHOTO_PROMPT"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id").value(hasItem(prompt.toString())))
                .andExpect(jsonPath("$[*].id").value(not(hasItem(text.toString()))));
    }

    @Test
    void aPhotoPromptOver80Characters_is400_onCreateAndOnAMoveToPhotoPrompts() throws Exception {
        Map<String, Object> tooLong = valid();
        tooLong.put("kind", "PHOTO_PROMPT");
        tooLong.put("body", "α".repeat(81));
        mockMvc.perform(as(post(PATH)).contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(tooLong)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value(3001));

        Map<String, Object> longText = valid();
        longText.put("body", "α".repeat(81));
        UUID id = create(longText);
        mockMvc.perform(as(patch(PATH + "/" + id)).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("kind", "PHOTO_PROMPT"))))
                .andExpect(status().isBadRequest());
        assertEquals("INVITATION", repository.findById(id).orElseThrow().getKind().name());
    }

    @Test
    void aPhotoPromptOf80Characters_isSaved() throws Exception {
        Map<String, Object> request = valid();
        request.put("kind", "PHOTO_PROMPT");
        request.put("body", "α".repeat(80));
        UUID id = create(request);
        assertEquals("PHOTO_PROMPT", repository.findById(id).orElseThrow().getKind().name());
    }

    @Test
    void anUnknownKind_is400() throws Exception {
        Map<String, Object> request = valid();
        request.put("kind", "POEM");
        mockMvc.perform(as(post(PATH)).contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/invitation-texts").param("eventType", "WEDDING").param("language", "el").param("kind", "POEM"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value(3001));
    }
```

- [ ] **Step 2: Run them and see them fail**

Run: `./gradlew test --tests "event_social_media.controller.invitation.InvitationTextAdminControllerTest"`
(needs the local test database the other `@SpringBootTest` tests use)
Expected: the five new tests FAIL (no `kind` in the JSON, `kind` ignored on create, no `getKind()` filter).

### Task A3: DTOs, repository, services, controller

**Files:**
- Modify: `src/main/java/event_social_media/dto/invitation/InvitationTextRequestDto.java`
- Modify: `src/main/java/event_social_media/dto/invitation/InvitationTextAdminDto.java`
- Modify: `src/main/java/event_social_media/repository/invitation/InvitationTextRepository.java`
- Modify: `src/main/java/event_social_media/service/invitation/InvitationTextAdminService.java`
- Modify: `src/main/java/event_social_media/service/invitation/InvitationCatalogueService.java`
- Modify: `src/main/java/event_social_media/controller/invitation/InvitationCatalogueController.java`

- [ ] **Step 1: Request DTO** — add above `eventType`:

```java
    /** KAN-344: {@code INVITATION} (the default on create) or {@code PHOTO_PROMPT}. */
    @Pattern(regexp = "^(INVITATION|PHOTO_PROMPT)$")
    private String kind;
```

and change the class Javadoc's last sentence to: "On create every field but {@code kind} and {@code sortOrder} is
required."

- [ ] **Step 2: Admin DTO**

```java
/** A ready-made invitation text or photo prompt as the admin screen sees it. */
public record InvitationTextAdminDto(UUID id, String kind, String eventType, String language, String label, String body,
                                     int sortOrder) {
}
```

- [ ] **Step 3: Repository** — replace the host-list finder:

```java
    /** One kind's texts for one event type in one language, in the admin's order. */
    List<InvitationText> findByKindAndEventTypeAndLanguageOrderBySortOrderAscLabelAsc(InvitationTextKind kind, String eventType,
                                                                                       String language);
```

(import `event_social_media.model.invitation.InvitationTextKind`). The admin `findAll…` finder stays.

- [ ] **Step 4: Admin service**
  - Remove `private static final int BODY_MAX = 2000;`.
  - In `apply`, first line: `if (dto.getKind() != null) text.setKind(InvitationTextKind.valueOf(dto.getKind()));`
    (the DTO's `@Pattern` already refused other values).
  - In the body block use the text's kind:

```java
        if (dto.getBody() != null) {
            String body = normalizedBody(dto.getBody());
            int max = text.getKind().bodyMax();
            if (body.isEmpty() || body.length() > max) {
                log.warn("Invitation text write rejected: reason=body_invalid actorId={}", actorId);
                throw new BadRequestException(ErrorCode.VALIDATION_FAILED, "body must be 1 to " + max + " characters.");
            }
            text.setBody(body);
        }
```

  - At the end of `apply`, after sortOrder:

```java
        // A text moved to photo prompts must already fit their cap.
        if (text.getBody() != null && text.getBody().length() > text.getKind().bodyMax()) {
            log.warn("Invitation text write rejected: reason=body_too_long_for_kind actorId={}", actorId);
            throw new BadRequestException(ErrorCode.VALIDATION_FAILED,
                    "body must be 1 to " + text.getKind().bodyMax() + " characters.");
        }
```

    `patch` loads the entity and calls `apply` inside `@Transactional`; the exception rolls the change back, so the
    test's `getKind()` check reads `INVITATION`.
  - `changedFields`: add `if (dto.getKind() != null) fields.add("kind");` first.
  - `create` audit map: `Map.of("kind", saved.getKind().name(), "eventType", saved.getEventType(), "language", saved.getLanguage())`.
  - `toDto`: `new InvitationTextAdminDto(text.getId(), text.getKind().name(), text.getEventType(), …)`.

- [ ] **Step 5: Catalogue service**

```java
    /**
     * KAN-341 / KAN-344: one event type's ready-made texts of one kind in one language, in the admin's order. The
     * wording only: the label is for admins.
     *
     * @throws BadRequestException for an unknown event type or kind, or a language other than {@code el} or {@code en}
     */
    @Transactional(readOnly = true)
    public List<InvitationTextOptionDto> texts(String eventType, String language, String kind) {
        InvitationEventTypes.require(eventType);
        if (!TEXT_LANGUAGES.contains(language)) {
            throw new BadRequestException(ErrorCode.VALIDATION_FAILED, "language must be el or en.");
        }
        InvitationTextKind textKind;
        try {
            textKind = InvitationTextKind.valueOf(kind);
        } catch (IllegalArgumentException e) {
            throw new BadRequestException(ErrorCode.VALIDATION_FAILED, "kind must be INVITATION or PHOTO_PROMPT.");
        }
        return textRepository.findByKindAndEventTypeAndLanguageOrderBySortOrderAscLabelAsc(textKind, eventType, language)
                .stream()
                .map(text -> new InvitationTextOptionDto(text.getId(), text.getBody()))
                .toList();
    }
```

- [ ] **Step 6: Catalogue controller**

```java
    /** KAN-341: the ready-made texts the feed editor offers a host; KAN-344: {@code kind=PHOTO_PROMPT} for photo prompts. */
    @GetMapping("/api/invitation-texts")
    public List<InvitationTextOptionDto> texts(@RequestParam String eventType, @RequestParam String language,
                                               @RequestParam(defaultValue = "INVITATION") String kind) {
        return service.texts(eventType, language, kind);
    }
```

- [ ] **Step 7: Fix other callers** — `grep -rn "texts(\"\|\.texts(" src/test src/main` and add `"INVITATION"` as the
  third argument wherever `InvitationCatalogueService.texts` is called with two.

- [ ] **Step 8: Run the tests**

Run: `./gradlew test --tests "event_social_media.controller.invitation.InvitationTextAdminControllerTest" --tests "event_social_media.service.invitation.*"`
Expected: PASS, including the five new tests.

- [ ] **Step 9: Full backend check and commit**

Run: `./gradlew test`
Expected: BUILD SUCCESSFUL.

```bash
git add -A src
git commit -m "KAN-344: photo prompt presets in the ready-made texts (kind filter, 80-character cap)"
```

### Task A4: Backend PR

- [ ] Push and open the PR into `staging`, title `KAN-344: ready-made photo prompts (invitation text kinds)`. Body:
  what changed, the migration, the default `kind` keeps today's callers unchanged, "deploy before storywall#<PR>". Follow
  the guestwall-be repo's `CLAUDE.md` for its checks. It must be merged and running on staging before Part B's staging
  check.

---

## Part B — storywall (worktree `.claude/worktrees/kan-344-invitation-bar`, branch `claude/kan-344-invitation-bar-header-countdown`)

Before starting: `git fetch origin staging`, then `git merge origin/staging` if staging moved since the spec commits.
Link `node_modules` with the starting-work-in-a-worktree skill's `setup-worktree.mjs`.

Test command for one file: `npx vitest run <path>`. Whole checks: `npx tsc --noEmit`, `npx eslint .`, `npx vitest run`.

### Task B1: Bar slot rule

**Files:**
- Create: `lib/feedBarSlots.ts`
- Create: `lib/feedBarSlots.test.ts`
- Modify: `lib/feedBar.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it, vi } from 'vitest';

import { feedBarSlots, invitationBarMiddle } from './feedBarSlots';

describe('feedBarSlots', () => {
    it('puts the next step left of the middle and ☰ right of it (KAN-344)', () => {
        expect(feedBarSlots({ hasStep: true, middle: { kind: 'compose' }, canCompose: true })).toEqual(['home', 'step', 'middle', 'menu', 'account']);
    });

    it('leaves out a missing next step instead of keeping its room', () => {
        expect(feedBarSlots({ hasStep: false, middle: { kind: 'compose' }, canCompose: true })).toEqual(['home', 'middle', 'menu', 'account']);
    });

    it('leaves out the + for a viewer who cannot post', () => {
        expect(feedBarSlots({ hasStep: true, middle: { kind: 'compose' }, canCompose: false })).toEqual(['home', 'step', 'menu', 'account']);
    });

    it('keeps the pencil and the Social Feed button whether or not the viewer can post', () => {
        const run = vi.fn();
        expect(feedBarSlots({ hasStep: true, middle: { kind: 'edit', run }, canCompose: false })).toEqual(['home', 'step', 'middle', 'menu', 'account']);
        expect(feedBarSlots({ hasStep: false, middle: { kind: 'socialFeed', run }, canCompose: false })).toEqual(['home', 'middle', 'menu', 'account']);
    });

    it('draws Home, ☰ and the account when nothing else is left', () => {
        expect(feedBarSlots({ hasStep: false, middle: null, canCompose: true })).toEqual(['home', 'menu', 'account']);
    });
});

describe('invitationBarMiddle', () => {
    const edit = vi.fn();
    const socialFeed = vi.fn();

    it('gives a host who can edit the pencil', () => {
        expect(invitationBarMiddle({ canEdit: true, edit, socialFeed })).toEqual({ kind: 'edit', run: edit });
    });

    it('gives everyone else the Social Feed button when the event has Social Feed', () => {
        expect(invitationBarMiddle({ canEdit: false, edit, socialFeed })).toEqual({ kind: 'socialFeed', run: socialFeed });
    });

    it('gives no middle button on an invitation-only event', () => {
        expect(invitationBarMiddle({ canEdit: false, edit, socialFeed: null })).toBeNull();
    });
});
```

- [ ] **Step 2: Run it**

Run: `npx vitest run lib/feedBarSlots.test.ts`
Expected: FAIL, cannot resolve `./feedBarSlots`.

- [ ] **Step 3: Add the middle type to `lib/feedBar.ts`** (after `FeedBarMain`)

```ts
// The bar's big middle button (KAN-344). compose: the + (Post / Story / Song) when the viewer can post. edit: the host's
// Edit pencil in the Invitation view. socialFeed: takes the Invitation view to Social Feed. null: no middle button.
export type FeedBarMiddle = { kind: 'compose' } | { kind: 'edit'; run: () => void } | { kind: 'socialFeed'; run: () => void } | null;
```

and add to `FeedBar` after `main`:

```ts
    middle: FeedBarMiddle;
```

Also change `main`'s comment to `// null: no step left for this viewer; the bar leaves its slot out.`

- [ ] **Step 4: Write `lib/feedBarSlots.ts`**

```ts
import type { FeedBarMiddle } from '@/lib/feedBar';

// KAN-344: the phone bar's buttons, left to right. A slot with nothing in it is left out, so the rest spread evenly and
// the bar never shows a hole.
export type FeedBarSlot = 'home' | 'step' | 'middle' | 'menu' | 'account';

type SlotInput = { hasStep: boolean; middle: FeedBarMiddle; canCompose: boolean };

export function feedBarSlots({ hasStep, middle, canCompose }: SlotInput): FeedBarSlot[] {
    const drawsMiddle = middle !== null && (middle.kind !== 'compose' || canCompose);
    return ['home', ...(hasStep ? (['step'] as const) : []), ...(drawsMiddle ? (['middle'] as const) : []), 'menu', 'account'];
}

type InvitationMiddleInput = { canEdit: boolean; edit: () => void; socialFeed: (() => void) | null };

// The Invitation view's middle button: the Edit pencil for a host who can edit; for everyone else the way to Social Feed,
// or nothing on an invitation-only event (socialFeed null).
export function invitationBarMiddle({ canEdit, edit, socialFeed }: InvitationMiddleInput): FeedBarMiddle {
    if (canEdit) return { kind: 'edit', run: edit };
    return socialFeed ? { kind: 'socialFeed', run: socialFeed } : null;
}
```

- [ ] **Step 5: Run it**

Run: `npx vitest run lib/feedBarSlots.test.ts`
Expected: PASS.

- [ ] **Step 6: Give every bar its middle** — `npx tsc --noEmit` now lists each `FeedBar` literal without `middle`. Add
  `middle: { kind: 'compose' }` to the one in `hooks/useEventPageBar.ts` (event pages keep the +) and to the test/story
  helpers it lists (`components/feed/phase/FeedPhaseBar.test.tsx` `bar()`, `FeedPhaseBar.stories.tsx`). The feed page's
  own bar gets its middle in Task B3; until then set `middle: { kind: 'compose' }` in `hooks/useFeedPhaseParts.ts`.

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 7: Commit**

```bash
git add lib/feedBar.ts lib/feedBarSlots.ts lib/feedBarSlots.test.ts hooks/useEventPageBar.ts hooks/useFeedPhaseParts.ts components/feed/phase/
git commit -m "KAN-344: bar slot rule and middle button kinds"
```

### Task B2: Bar order, centred middle button, pencil and Social Feed buttons

**Files:**
- Modify: `components/feed/phase/barStyles.ts`
- Modify: `components/feed/phase/FeedPhaseBar.tsx`
- Modify: `hooks/useFeedPhaseBar.ts`
- Modify: `components/feed/phase/FeedPhaseBar.test.tsx`
- Check: `components/liteHome/LitePageBar*.test.tsx`, `components/business/BusinessPageBar*.test.tsx`

- [ ] **Step 1: Update the bar tests first.** In `FeedPhaseBar.test.tsx`:
  - `bar(main)` becomes `bar(main, middle: FeedBar['middle'] = { kind: 'compose' })` returning `{ …, main, middle, … }`;
    `renderBar` takes `middle` in its options and passes it.
  - Replace the order test's expectation with
    `['MobileTabBar.items.home', 'FeedBar.steps.rsvp', 'MobileTabBar.compose', 'MobileTabBar.menu', 'MobileTabBar.openAccount']`
    and its title with `'draws Home, the next step, +, ☰ and the account in that order (KAN-344)'`.
  - Replace the B1 test with:

```tsx
    it('centres the + on the bar, sticking out the same above and below (KAN-344)', () => {
        renderBar(null);
        const slot = screen.getByTestId('bar-middle-slot');
        expect(slot).toHaveClass('h-11');
        const plus = screen.getByRole('button', { name: 'MobileTabBar.compose' });
        expect(slot.contains(plus)).toBe(true);
        expect(screen.getByTestId('feed-phase-bar')).toHaveClass('items-center');
        expect(plus).toHaveClass('absolute', 'top-1/2', '-translate-y-1/2', 'size-14', 'ring-4', 'ring-white');
        expect(plus.className).not.toMatch(/bottom-0/);
    });
```

  - Replace `'keeps the next step in its place when the viewer cannot post'` with:

```tsx
    it('leaves the middle out when the viewer cannot post', () => {
        renderBar({ step: 'share', href: null, run: mocks.run }, { canCompose: false });
        expect(screen.queryByRole('button', { name: 'MobileTabBar.compose' })).toBeNull();
        expect(screen.queryByTestId('bar-middle-slot')).toBeNull();
        expect(screen.getByRole('button', { name: 'FeedBar.steps.share' })).toBeTruthy();
    });

    it('draws the Edit pencil in the middle and runs it', () => {
        renderBar(null, { middle: { kind: 'edit', run: mocks.run } });
        fireEvent.click(screen.getByRole('button', { name: 'FeedEditor.edit' }));
        expect(mocks.run).toHaveBeenCalledOnce();
        expect(screen.queryByRole('button', { name: 'MobileTabBar.compose' })).toBeNull();
    });

    it('draws the Social Feed button in the middle and runs it', () => {
        renderBar(null, { middle: { kind: 'socialFeed', run: mocks.run } });
        fireEvent.click(screen.getByRole('button', { name: 'FeedLayout.socialFeed' }));
        expect(mocks.run).toHaveBeenCalledOnce();
    });

    it('leaves out a missing step and middle, so no empty room is kept', () => {
        renderBar(null, { middle: null });
        const names = [...screen.getByTestId('feed-phase-bar').querySelectorAll('a, button')].map((node) => node.getAttribute('aria-label'));
        expect(names).toEqual(['MobileTabBar.items.home', 'MobileTabBar.menu', 'MobileTabBar.openAccount']);
        expect(screen.getByTestId('feed-phase-bar').querySelectorAll('span[aria-hidden="true"].size-11')).toHaveLength(0);
    });
```

  - `'keeps ☰ and + when no step is left'` stays as is.

- [ ] **Step 2: Run them**

Run: `npx vitest run components/feed/phase/FeedPhaseBar.test.tsx`
Expected: FAIL (order, `bar-middle-slot`, pencil and Social Feed buttons missing).

- [ ] **Step 3: `barStyles.ts`** — in `barNavClass` change `items-end` to `items-center`, and replace the raised
  button's comment and class:

```ts
// The big round middle button: centred on the bar's middle line, so it sticks out the same above and below it, with a
// ring in the bar's colour (KAN-344; was B1, standing on the bottom line).
export const BAR_RAISED =
    'absolute top-1/2 left-1/2 flex size-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-(image:--logo) text-white shadow-md ring-4 ring-white focus-ring';
```

  This changes the lite plan bar's QR and the business bar's Home too (owner: all three bars). Run
  `grep -rn "bottom-0\|items-end" components/liteHome components/business --include=*.test.tsx` and update any
  assertion on the old look to `top-1/2` / `items-center` the same way.

- [ ] **Step 4: `useFeedPhaseBar.ts`** — add the two labels and the slots:

```ts
import { useTranslations } from 'next-intl';
// …existing imports…
import { feedBarSlots } from '@/lib/feedBarSlots';

export function useFeedPhaseBar(bar: FeedBar, items: MobileTabBarItems, canCompose: boolean) {
    const t = useTranslations('MobileTabBar');
    const tEditor = useTranslations('FeedEditor');
    const tLayout = useTranslations('FeedLayout');
    // …unchanged…
    const slots = feedBarSlots({ hasStep: Boolean(bar.main), middle: bar.middle, canCompose });

    return {
        labels: {
            home: t('items.home'),
            menu: t('menu'),
            compose: t('compose'),
            account: t('openAccount'),
            bar: t('eventNavigation'),
            edit: tEditor('edit'),
            socialFeed: tLayout('socialFeed'),
        },
        slots,
        // …rest unchanged…
    };
}
```

- [ ] **Step 5: `FeedPhaseBar.tsx`** — draw the slots in order. Replace the component body's `<nav>` children and add a
  middle component:

```tsx
'use client';

import { Menu } from '@base-ui/react/menu';
import { CalendarPlus, Images, Menu as MenuIcon, Pencil, Plus, Share2 } from 'lucide-react';
import Image from 'next/image';
import { Fragment } from 'react';

import { ComposerMenuPopup } from '@/components/layout/mobile-tab-bar/ComposerMenuPopup';
import { AppLink } from '@/components/ui/AppLink';
import Avatar from '@/components/ui/avatar';
import { useFeedPhaseBar } from '@/hooks/useFeedPhaseBar';
import type { MobileTabBarItems } from '@/hooks/useMobileTabBarItems';
import type { FeedBar, FeedBarMiddle } from '@/lib/feedBar';
import type { FeedNextStep } from '@/lib/feedPhase';
import { cn } from '@/lib/utils';

import { BAR_RAISED, BAR_RAISED_SLOT, BAR_ROUND as ROUND, BAR_WRAPPER, barNavClass } from './barStyles';
import { FeedSectionsSheet } from './FeedSectionsSheet';

// …FeedPhaseBarProps and STEP_ICONS unchanged…

// KAN-320 / KAN-344: the phone bar in the tab bar's place: Home · the viewer's next step · the middle button · ☰ · the
// account. A slot with nothing in it is left out (lib/feedBarSlots).
export function FeedPhaseBar({ bar, items, hidden, canCompose }: FeedPhaseBarProps) {
    const { labels, mainLabel, account, sheet, goHome, slots } = useFeedPhaseBar(bar, items, canCompose);
    const { main } = bar;

    const slot = {
        // Home
        home: (
            <AppLink href={items.home.href} onClick={goHome} className={ROUND}>
                <Image src="/icons/home.svg" alt={labels.home} width={24} height={24} className="size-6" unoptimized />
            </AppLink>
        ),
        // Next step
        step:
            main && mainLabel ? (
                main.href ? (
                    <AppLink href={main.href} aria-label={mainLabel} className={ROUND}>
                        <StepIcon step={main.step} label={mainLabel} />
                    </AppLink>
                ) : (
                    <button type="button" onClick={main.run ?? undefined} aria-label={mainLabel} className={ROUND}>
                        <StepIcon step={main.step} label={mainLabel} />
                    </button>
                )
            ) : null,
        // The big round middle button
        middle: <BarMiddle middle={bar.middle} labels={labels} />,
        // Sections
        menu: (
            <button type="button" onClick={sheet.openSheet} aria-label={labels.menu} className={cn(ROUND, 'text-ink')}>
                <MenuIcon className="size-5" aria-hidden="true" />
            </button>
        ),
        // Account
        account: (
            <button
                type="button"
                onClick={account.openAccount}
                aria-label={labels.account}
                aria-haspopup="dialog"
                aria-expanded={account.open}
                className="flex size-11 shrink-0 items-center justify-center rounded-full focus-ring"
            >
                <Avatar src={account.avatarUrl} initials={account.initials} size="md" alt={labels.account} />
            </button>
        ),
    };

    return (
        <>
            <div className={BAR_WRAPPER}>
                <nav aria-label={labels.bar} aria-hidden={hidden} data-testid="feed-phase-bar" className={barNavClass(hidden)}>
                    {slots.map((name) => (
                        <Fragment key={name}>{slot[name]}</Fragment>
                    ))}
                </nav>
            </div>

            {/* ☰ sheet */}
            {/* …FeedSectionsSheet unchanged… */}
        </>
    );
}

type BarMiddleProps = { middle: FeedBarMiddle; labels: { compose: string; edit: string; socialFeed: string } };

// The middle slot: the + with its Post / Story / Song menu, the host's Edit pencil, or the way to Social Feed.
function BarMiddle({ middle, labels }: BarMiddleProps) {
    if (middle === null) return null;
    return (
        <span data-testid="bar-middle-slot" className={BAR_RAISED_SLOT}>
            {middle.kind === 'compose' ? (
                <Menu.Root>
                    <Menu.Trigger aria-label={labels.compose} className={cn('group', BAR_RAISED)}>
                        <Plus
                            className="size-7 transition-transform duration-200 ease-out group-data-popup-open:rotate-45"
                            strokeWidth={2.5}
                            aria-hidden="true"
                        />
                    </Menu.Trigger>
                    <ComposerMenuPopup align="center" />
                </Menu.Root>
            ) : (
                <button type="button" onClick={middle.run} aria-label={middle.kind === 'edit' ? labels.edit : labels.socialFeed} className={BAR_RAISED}>
                    {middle.kind === 'edit' ? (
                        <Pencil className="size-6" strokeWidth={2.25} aria-hidden="true" />
                    ) : (
                        <Images className="size-6" strokeWidth={2.25} aria-hidden="true" />
                    )}
                </button>
            )}
        </span>
    );
}
```

  `feedBarSlots` already left out a compose middle the viewer can't use, so `BarMiddle` only draws what the slot list
  kept. The old `compose-slot` test id becomes `bar-middle-slot`; `grep -rn "compose-slot"` and update stories/tests.

- [ ] **Step 6: Run the tests**

Run: `npx vitest run components/feed/phase components/liteHome components/business`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add components/feed/phase hooks/useFeedPhaseBar.ts components/liteHome components/business
git commit -m "KAN-344: bar order Home · step · middle · ☰ · account, centred middle button, pencil and Social Feed buttons"
```

### Task B3: The bar in the Invitation view

**Files:**
- Modify: `hooks/useFeedPhaseParts.ts`
- Modify: `app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.tsx`
- Modify: `app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.test.tsx`

- [ ] **Step 1: Update the page test** — replace `'keeps the phone tab bar away on Invitation, and its room with it'`:

```tsx
    it('keeps the phone bar on Invitation (KAN-344), and keeps it away only while the host edits', async () => {
        renderFeed(null, { description: 'Hello', flag: true, layout: savedLayout(dressCode), modules: SMD, startAt: '2099-06-01T15:00:00Z' });
        await screen.findByRole('button', { name: 'socialFeed' }, LAZY_LOOK);
        expect(tabBar.away).toBe(false);
        expect(document.querySelector('[data-tab-bar-away]')).toBeNull();
    });
```

  and add, next to the existing bar tests in that file (search `feedBar` / `publishFeedBar` mocks there and reuse them):

```tsx
    it('publishes the Social Feed button as the Invitation bar middle for a guest', async () => {
        renderFeed(null, { description: 'Hello', flag: true, layout: savedLayout(dressCode), modules: SMD, startAt: '2099-06-01T15:00:00Z' });
        await screen.findByRole('button', { name: 'socialFeed' }, LAZY_LOOK);
        expect(feedBarSnapshot()?.middle?.kind).toBe('socialFeed');
    });
```

  (import `feedBarSnapshot` from `@/lib/feedBar`; if the file mocks `usePublishFeedBar`, assert on the mock's last call
  argument instead.)

- [ ] **Step 2: Run it**

Run: `npx vitest run "app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.test.tsx"`
Expected: the two tests FAIL.

- [ ] **Step 3: `useFeedPhaseParts.ts`**
  - Input type gains:

```ts
    // The Invitation view's middle button (KAN-344).
    canEdit: boolean;
    startEditing: () => void;
    // The event has Social Feed (the switch).
    hasSocialFeed: boolean;
```

  - `const active = pageMode !== null && !editing;` and update the comment above the hook to: `// KAN-320 / KAN-344: the
    phase card above the first post and, on phones, the bar in the tab bar's place: on every view, not while the host
    edits.`
  - In `sheetSections`, the Invitation lists what Social Feed lists: `if (pageMode === 'feed' || pageMode === 'invitation') return [...frame.middle, ...rsvp];`
  - Build the middle:

```ts
    const toSocialFeed = useCallback(() => selectMode('feed'), [selectMode]);
    const middle = useMemo(
        (): FeedBarMiddle =>
            pageMode === 'invitation'
                ? invitationBarMiddle({ canEdit, edit: startEditing, socialFeed: hasSocialFeed ? toSocialFeed : null })
                : { kind: 'compose' },
        [canEdit, hasSocialFeed, pageMode, startEditing, toSocialFeed],
    );
```

    and put `middle` in the published bar object and its `useMemo` deps.

- [ ] **Step 4: `FeedPageContent.tsx`**
  - Delete `useHideMobileTabBar(invitation, 'feed-invitation');` and `useHideComposerFab('feed-invitation', invitation);`
    and the comment above them.
  - `data-tab-bar-away={editMode.editing || undefined}` (the bar hides while editing, so its room goes then only; this
    keeps `AppShell`'s and `FeedEditHistory`'s rules right).
  - Pass the new inputs: `canEdit: editMode.canEdit, startEditing, hasSocialFeed: feedMode.available` to
    `useFeedPhaseParts`. `useFeedPhaseParts` is called before `startEditing`'s `useCallback`s only if the file order
    says so: keep `useFeedEditFocus` above it (it already is).

- [ ] **Step 5: Run the page and bar tests**

Run: `npx vitest run "app/(main)/(app)/(event)/events/[eventId]/feed" components/feed/phase hooks`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add hooks/useFeedPhaseParts.ts "app/(main)/(app)/(event)/events/[eventId]/feed"
git commit -m "KAN-344: the bar on the Invitation view, with the Edit pencil or the Social Feed button"
```

### Task B4: Switch in the header and the Invitation top row

**Files:**
- Create: `components/feed/layout/FeedInvitationTopRow.tsx`
- Create: `components/feed/layout/FeedInvitationTopRow.test.tsx`
- Modify: `components/feed/layout/FeedModeSwitch.tsx`
- Modify: `components/feed/Header.tsx`, `components/feed/Header.test.tsx`, `components/feed/Header.stories.tsx`
- Modify: `components/feed/layout/FeedTopFrame.tsx`, `components/feed/layout/FeedTop.tsx`
- Modify: `components/feed/edit/FeedEditTop.tsx`, `components/feed/edit/LazyFeedEditTop.tsx`
- Modify: `app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.tsx`

- [ ] **Step 1: Failing test for the top row**

```tsx
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { FeedInvitationTopRow } from './FeedInvitationTopRow';

describe('FeedInvitationTopRow', () => {
    afterEach(cleanup);

    it('puts the pencil left (desktop only) and the switch right', () => {
        render(<FeedInvitationTopRow pencil={<button type="button">pencil</button>} modeSwitch={<div>switch</div>} />);
        const pencil = screen.getByText('pencil').parentElement;
        expect(pencil).toHaveClass('hidden', 'md:flex');
        expect(screen.getByText('switch').parentElement).toHaveClass('ml-auto');
    });

    it('draws only the switch without a pencil', () => {
        render(<FeedInvitationTopRow pencil={null} modeSwitch={<div>switch</div>} />);
        expect(screen.queryByText('pencil')).toBeNull();
        expect(screen.getByText('switch')).toBeTruthy();
    });

    it('draws nothing with neither', () => {
        const { container } = render(<FeedInvitationTopRow pencil={null} modeSwitch={null} />);
        expect(container.firstChild).toBeNull();
    });
});
```

Run: `npx vitest run components/feed/layout/FeedInvitationTopRow.test.tsx` → FAIL (no module).

- [ ] **Step 2: Write the component**

```tsx
import type { ReactNode } from 'react';

type FeedInvitationTopRowProps = {
    // The host's Edit pencil; phones have it in the bar, so it shows on desktop only.
    pencil: ReactNode;
    // The Invitation | Social Feed switch; null on an invitation-only event.
    modeSwitch: ReactNode;
};

// KAN-344: the Invitation view's top row, above the cover: the pencil left, the switch right. It scrolls away with the page.
export function FeedInvitationTopRow({ pencil, modeSwitch }: FeedInvitationTopRowProps) {
    if (!pencil && !modeSwitch) return null;
    return (
        <div className="relative z-10 flex items-center gap-3 px-4 pt-4 pb-2">
            {/* Edit */}
            {pencil && <div className="hidden md:flex">{pencil}</div>}
            {/* Invitation | Social Feed */}
            {modeSwitch && <div className="ml-auto">{modeSwitch}</div>}
        </div>
    );
}
```

Run the test → PASS.

- [ ] **Step 3: `FeedModeSwitch.tsx` loses the pencil** — remove the `onEdit` / `editRef` props, the `FeedEditPencil`
  import and column, the `fills` logic (`half` becomes `{ mode, onSelect }`, `FeedModeHalf` loses `fills`), and always
  draw the sliding thumb with `grid-cols-2`. Update its comment to: `// The Invitation | Social Feed pill (look A1): two
  halves with an icon each, coral under the chosen one. 36 px tall; each half is 30 px to look at and 40 px to tap.`
  Update `FeedModeSwitch` stories/tests that passed `onEdit` (`grep -rn "onEdit" components/feed/layout`).

- [ ] **Step 4: `Header.tsx`** — the switch takes the countdown's place:

```tsx
import type { ReactNode } from 'react';
// …keep the css, Logo, AppLink, useFeedBackdropStrip and routes imports; drop Countdown…

// …keep the comment above the component…
export function Header({ modeSwitch }: { modeSwitch?: ReactNode }) {
    const strip = useFeedBackdropStrip<HTMLDivElement>();
    return (
        <div ref={strip} className="sticky top-0 z-20 w-full">
            {/* The page behind the header, with its line */}
            <div aria-hidden="true" className="feed-backdrop-strip-fill bg-event" />
            {/* Header */}
            <div className="relative flex items-center justify-between gap-4 p-4 pb-2">
                <AppLink href={routes.landing} className="rounded-lg">
                    <Logo direction="row" wordmarkClassName="on-page-wordmark h-7 w-auto xxs:h-6 xs:h-8 sm:h-8" />
                </AppLink>
                {/* Invitation | Social Feed */}
                {modeSwitch}
            </div>
        </div>
    );
}
```

  In `Header.test.tsx` / `Header.stories.tsx` replace `countdownTime`/`eventId` with an optional `modeSwitch` (a story
  with a `<FeedModeSwitch mode="feed" onSelect={() => {}} />`, one without). Check at 360 px that the logo and the
  pill fit on one line (the pill is ~190 px; the logo shrinks at `xxs`).

- [ ] **Step 5: Remove the cover-edge switch from the frame** — in `FeedTopFrame.tsx` delete the `modeSwitch` prop,
  its doc comment and the `{/* Invitation | Social Feed switch */}` line; update the frame's comment to drop "switch".
  `FeedTop.tsx`, `FeedEditTop.tsx` (line ~114 destructure and ~353 prop) and `LazyFeedEditTop.tsx` drop `modeSwitch`
  too. Run `npx tsc --noEmit` and remove each remaining `modeSwitch=` it reports.

- [ ] **Step 6: `FeedPageContent.tsx`**

```tsx
    // KAN-344: the switch sits in the header on Social Feed and in the Invitation's top row; not while the host edits.
    const modeSwitch = feedMode.mode && !editMode.editing ? <FeedModeSwitch mode={feedMode.mode} onSelect={feedMode.select} /> : null;
    const invitationPencil = editMode.canEdit && !editMode.editing ? <FeedEditPencil ref={editPencil} onClick={startEditing} /> : null;
```

  - Header: `{!invitation && <Header modeSwitch={modeSwitch} />}`.
  - Right after it: `{/* Invitation top row */}{invitation && !editMode.editing && <FeedInvitationTopRow pencil={invitationPencil} modeSwitch={modeSwitch} />}`.
  - `clearPill={false}` in both `FeedCoverBlock` uses (the pill no longer sits on the cover; Task B8 removes the prop).
  - `editRow` becomes only edit mode's room: `const editRow = editMode.editing ? <div className="h-[61px] sm:h-[65px]" /> : null;`
  - Drop `modeSwitch` from `FeedTop` and `LazyFeedEditTop`.

- [ ] **Step 7: Run tests**

Run: `npx vitest run components/feed "app/(main)/(app)/(event)/events/[eventId]/feed"`
Expected: PASS after updating assertions that looked for the switch under the cover or the pencil inside the switch
(search the failures for `socialFeed`, `FeedEditor.edit`, `-mt-4.5`). Each updated assertion must now check the new
place (header / top row), not be deleted.

- [ ] **Step 8: Commit**

```bash
git add components/feed "app/(main)/(app)/(event)/events/[eventId]/feed"
git commit -m "KAN-344: switch in the header and the Invitation top row, pencil out of the switch"
```

### Task B5: Countdown under the date · place row (Social Feed and plain feed)

**Files:**
- Create: `components/feed/layout/FeedCountdownRow.tsx`
- Modify: `components/feed/layout/FeedTopFrame.tsx`, `components/feed/layout/FeedTopFrame.test.tsx`
- Modify: `app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.tsx`

- [ ] **Step 1: Failing frame tests** — in `FeedTopFrame.test.tsx`, next to the existing date row tests, add (reuse the
  file's `renderFrame`/view helpers):

```tsx
    it.each(['feed', 'single'] as const)('draws the date row and then the countdown under the cover in %s mode (KAN-344)', (mode) => {
        renderFrame({ mode, dateRow: <p>date-row</p>, countdown: <p>countdown</p>, stories: <p>stories</p> });
        const text = document.body.textContent ?? '';
        expect(text.indexOf('date-row')).toBeGreaterThan(-1);
        expect(text.indexOf('date-row')).toBeLessThan(text.indexOf('countdown'));
        expect(text.indexOf('countdown')).toBeLessThan(text.indexOf('stories'));
    });

    it('draws no countdown and no date row on the Invitation', () => {
        renderFrame({ mode: 'invitation', dateRow: <p>date-row</p>, countdown: <p>countdown</p>, stories: null });
        expect(screen.queryByText('countdown')).toBeNull();
        expect(screen.queryByText('date-row')).toBeNull();
    });
```

Run: `npx vitest run components/feed/layout/FeedTopFrame.test.tsx` → FAIL (`countdown` unknown; no date row in single).

- [ ] **Step 2: Frame** — add the prop and draw it:

```tsx
    // The countdown, centred under the date row on Social Feed and the plain feed (KAN-344).
    countdown?: ReactNode;
```

```tsx
            {/* Date and place: in the cover's text colour */}
            {graduatesDateRow
                ? parts.native(<FeedTextColor section={frame.cover}>{graduatesDateRow}</FeedTextColor>)
                : (mode !== 'invitation' || signedOut) && dateRow && parts.native(<FeedTextColor section={frame.cover}>{dateRow}</FeedTextColor>)}

            {/* Countdown */}
            {mode !== 'invitation' && countdown && parts.native(<FeedTextColor section={frame.cover}>{countdown}</FeedTextColor>)}
```

  Update the `dateRow` prop comment to `// The date + place row: Social Feed and the plain feed (KAN-344), and every mode signed out.`

- [ ] **Step 3: The row component**

```tsx
import { Countdown } from '@/components/feed/Countdown';

type FeedCountdownRowProps = { eventId: string; time: number };

// KAN-344: the countdown, centred under the date and place row (it was in the header).
export function FeedCountdownRow({ eventId, time }: FeedCountdownRowProps) {
    return (
        <div className="mt-2 flex w-full justify-center px-4">
            <Countdown eventId={eventId} time={time} />
        </div>
    );
}
```

- [ ] **Step 4: Page** — in `topParts` add
  `countdown: <FeedCountdownRow eventId={eventId} time={event.schedule.startAt ? new Date(event.schedule.startAt).getTime() : 0} />`.
  The plain feed now also draws `dateRow` (the frame draws it in `single`); the cover keeps its place buttons.

- [ ] **Step 5: Run and commit**

Run: `npx vitest run components/feed "app/(main)/(app)/(event)/events/[eventId]/feed"`
Expected: PASS.

```bash
git add components/feed "app/(main)/(app)/(event)/events/[eventId]/feed"
git commit -m "KAN-344: countdown under the date and place row, date row on the plain feed"
```

### Task B6: No edit mode on Social Feed or the plain feed; only the photo prompt and fixed Boy or Girl

**Files:**
- Modify: `lib/feedPinned.ts` (+ its test, if any: `grep -rln isFeedTypeOn lib/*.test.ts`)
- Modify: `hooks/useFeedEditMode.ts`, `lib/feedEditing.ts`, `components/feed/edit/FeedEditTop.tsx`
- Modify: `app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.tsx`
- Test: `lib/feedPinned.test.ts` (create if missing), `hooks/useFeedEditMode.test.ts(x)` (create if missing)

- [ ] **Step 1: Failing tests**

```ts
// lib/feedPinned.test.ts
import { describe, expect, it } from 'vitest';

import { isFeedTypeOn } from './feedPinned';

describe('isFeedTypeOn', () => {
    it('keeps only the photo prompt on Social Feed (KAN-344)', () => {
        expect(isFeedTypeOn('feedPrompt')).toBe(true);
        expect(isFeedTypeOn('feedSchedule')).toBe(false);
        expect(isFeedTypeOn('feedHeOrShe')).toBe(false);
        expect(isFeedTypeOn('feedPinned')).toBe(false);
    });
});
```

```tsx
// hooks/useFeedEditMode.test.tsx — mock like the existing hook tests (useFeedLayout, the flag provider)
it('offers no editing without Save my date (KAN-344)', () => {
    const { result } = renderHook(() => useFeedEditMode(eventWithout('save_my_date'), true));
    expect(result.current.canEdit).toBe(false);
});

it('offers editing on a writable Save my date event to its host', () => {
    const { result } = renderHook(() => useFeedEditMode(eventWith('save_my_date'), true));
    expect(result.current.canEdit).toBe(true);
    expect(result.current.scope).toBe('all');
});
```

  (`eventWith`/`eventWithout`: build the event with `modules: [{ key: 'save_my_date', … }]` the way
  `FeedPageContent.test.tsx`'s `SMD` constant does; mock `useFeedLayout` to `{ isLoaded: true, isLoading: false }` and
  `useFeedEditorEnabled` to `true`.)

Run: `npx vitest run lib/feedPinned.test.ts hooks/useFeedEditMode.test.tsx` → FAIL.

- [ ] **Step 2: `lib/feedPinned.ts`**

```ts
// Social Feed draws and offers only the photo prompt (KAN-344): Today's schedule and Boy or Girl as sections, and Pinned
// photos, stay saved but don't draw. Boy or Girl shows as its fixed card. Pinned photos stay kept for business events.
export function isFeedTypeOn(type: string): boolean {
    return type === 'feedPrompt' || (FEED_PINNED_ON && type === 'feedPinned');
}
```

  and update `FEED_PINNED_ON`'s comment to keep its "business events later" note.

- [ ] **Step 3: `useFeedEditMode.ts`** — edit mode only with Save my date:

```ts
    const saveMyDate = isModuleAvailable(event.modules, 'save_my_date');
    // KAN-344: edit mode is the Invitation's; an event without Save my date has nothing to edit on the feed.
    const canEdit = enabled && isHost && saveMyDate && isEventWritable(event.status) && layout.isLoaded;
    const scope: FeedEditScope = 'all';
```

  Update the hook's top comment ("on any feed plan" → "on a Save my date event").

- [ ] **Step 4: Drop the `feedSections` scope** — in `lib/feedEditing.ts` change the type to
  `export type FeedEditScope = 'all' | 'theme';` and its comment (remove the `feedSections` sentence). In
  `FeedEditTop.tsx` delete `const feedOnly = scope === 'feedSections';` and simplify each use:
  - line ~196: `draggableFeedBlocks(view.frame, mode)`
  - line ~221: `sections: mode === 'feed' ? NO_SECTIONS : view.frame.middle,`
  - line ~222: `coverFrame: mode === 'invitation' && coverFrame(view.frame.cover, view.ctx) !== null,`
  - line ~251: `onTheme={themeOnly ? undefined : panels.openTheme}`
  - line ~300: `… || typesEventText(section));`
  - line ~302: `return wrap(section, block);`
  - line ~349: `value={themeOnly ? null : { … }}`
  - line ~360: `coverTools={coverTools}`
  - line ~362: `rsvp={rsvp ?? placeholder(t('sectionNames.feedRsvp'))}`
  - line ~364: `between={actions.showAdd ? addRow : undefined}`
  - line ~458: `{!themeOnly && (`
  Run `npx tsc --noEmit` and fix any other `'feedSections'` it reports (tests and stories included).

- [ ] **Step 5: `FeedPageContent.tsx`**
  - Boy or Girl, always the fixed card:

```tsx
                            {/* Boy or Girl? prompt: the fixed card (KAN-344) */}
                            <HeOrShePromptCard eventId={eventId} eventType={event.eventType} enabled={moduleFlags.he_or_she} />
```

    and drop `hasFeedSection` from the `@/lib/feedSections` import.
  - `const addGraduate = editMode.canEdit && !editMode.editing ? coverStart.startCoverEditing : undefined;`

- [ ] **Step 6: Run and commit**

Run: `npx vitest run lib hooks components/feed "app/(main)/(app)/(event)/events/[eventId]/feed"`
Expected: PASS. Tests that asserted the plain feed's Edit pencil, a Social Feed schedule/Boy or Girl section, or the
`feedSections` scope are updated to the new rule (no pencil / fixed card / no scope), never just deleted.

```bash
git add lib hooks components/feed "app/(main)/(app)/(event)/events/[eventId]/feed"
git commit -m "KAN-344: no edit mode on Social Feed or the plain feed; only the photo prompt, fixed Boy or Girl card"
```

### Task B7: Ready-made texts by kind (client)

**Files:**
- Modify: `lib/invitation/readyTexts.ts`, `lib/api/endpoints.ts`, `hooks/useInvitationReadyTexts.ts`
- Test: `hooks/useFeedReadyTexts.test.tsx` (existing; keep green), new `lib/api/endpoints.test.ts` case if that file
  exists (`ls lib/api/*.test.ts`), else assert the URL in Task B8's hook test.

- [ ] **Step 1: Kind type** — in `lib/invitation/readyTexts.ts`:

```ts
// What a ready-made text is for (KAN-344; guestwall-be InvitationTextKind).
export type ReadyTextKind = 'INVITATION' | 'PHOTO_PROMPT';
```

- [ ] **Step 2: Endpoint** — keep today's URL for invitation texts:

```ts
    // The ready-made texts the feed offers for an event type, in one language (KAN-341); photo prompts with
    // kind=PHOTO_PROMPT (KAN-344). guestwall-be InvitationCatalogueController.
    invitationTexts: (eventType: string, language: string, kind: 'INVITATION' | 'PHOTO_PROMPT' = 'INVITATION') =>
        `/api/invitation-texts?eventType=${encodeURIComponent(eventType)}&language=${encodeURIComponent(language)}${kind === 'INVITATION' ? '' : `&kind=${kind}`}`,
```

- [ ] **Step 3: Query hook**

```ts
export const invitationReadyTextKeys = {
    list: (eventType: string, language: ReadyTextLanguage, kind: ReadyTextKind = 'INVITATION') => ['invitation-texts', eventType, language, kind] as const,
};

// One event type's ready-made texts of one kind in one language, in the admin's order. Read only while a sheet or form
// that offers them is open.
export function useInvitationReadyTexts(eventType: string | null, language: ReadyTextLanguage, enabled: boolean, kind: ReadyTextKind = 'INVITATION') {
    return useQuery({
        queryKey: invitationReadyTextKeys.list(eventType ?? '', language, kind),
        queryFn: () => api.get<InvitationReadyText[]>(endpoints.invitationTexts(eventType ?? '', language, kind)),
        enabled: enabled && Boolean(eventType),
        staleTime: 5 * 60_000,
    });
}
```

- [ ] **Step 4: Run and commit**

Run: `npx vitest run hooks/useFeedReadyTexts.test.tsx hooks/useFeedEditTour.test.tsx` and `npx tsc --noEmit`
Expected: PASS (existing callers use the default kind; a test asserting the old 3-part key now expects the 4th
element `'INVITATION'`—update it).

```bash
git add lib/invitation/readyTexts.ts lib/api/endpoints.ts hooks/useInvitationReadyTexts.ts hooks/*.test.tsx
git commit -m "KAN-344: read ready-made texts by kind"
```

### Task B8: Photo prompt edited in place

**Files:**
- Modify: `lib/feedSections.ts`, `lib/feedSections.test.ts` (create if missing)
- Create: `hooks/useFeedPromptEdit.ts`, `hooks/useFeedPromptEdit.test.tsx`
- Create: `components/feed/prompt/FeedPromptEditForm.tsx`
- Modify: `components/feed/prompt/FeedPromptPost.tsx`
- Create: `components/feed/prompt/FeedPromptPost.test.tsx`, `components/feed/prompt/FeedPromptPost.stories.tsx`
- Modify: `app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.tsx`

- [ ] **Step 1: Failing test for the layout edit**

```ts
import { describe, expect, it } from 'vitest';

import { defaultFeedLayout } from '@/lib/feedLayout';
import type { InvitationDocument } from '@/lib/invitation/document';

import { withFeedPromptText } from './feedSections';

const prompt = (document: InvitationDocument) => document.sections.find((section) => section.type === 'feedPrompt');

describe('withFeedPromptText', () => {
    it('sets the prompt section text, trimmed and capped at 80, and shows it', () => {
        const start = defaultFeedLayout();
        const hidden = { ...start, sections: start.sections.map((section) => (section.type === 'feedPrompt' ? { ...section, visible: false } : section)) };
        const next = withFeedPromptText(hidden, `  ${'α'.repeat(90)}  `);
        const section = prompt(next);
        expect(section?.type === 'feedPrompt' && section.data.text).toBe('α'.repeat(80));
        expect(section?.visible).toBe(true);
    });

    it('adds a prompt section when the layout has none', () => {
        const start = defaultFeedLayout();
        const without = { ...start, sections: start.sections.filter((section) => section.type !== 'feedPrompt') };
        const next = withFeedPromptText(without, 'Η τούρτα', () => 'new-id');
        const section = prompt(next);
        expect(section?.id).toBe('new-id');
        expect(section?.type === 'feedPrompt' && section.data.text).toBe('Η τούρτα');
        expect(next.sections).toHaveLength(without.sections.length + 1);
    });

    it('leaves the input untouched', () => {
        const start = defaultFeedLayout();
        const before = JSON.stringify(start);
        withFeedPromptText(start, 'x');
        expect(JSON.stringify(start)).toBe(before);
    });
});
```

  (If `defaultFeedLayout` has no `feedPrompt` section, the first test builds one with `createFeedModeSection('feedPrompt')`
  appended first. Check with `grep -n "feedPrompt" lib/feedLayout.ts` — line ~115 adds `feed-feedPrompt`.)

Run: `npx vitest run lib/feedSections.test.ts` → FAIL.

- [ ] **Step 2: Implement in `lib/feedSections.ts`** (add `MAX`-free helper after `setFeedPromptText`)

```ts
// The layout with the host's photo prompt set to `text`, edited in place on Social Feed (KAN-344): its prompt section
// gets the text and shows, or a new prompt section is added last when the layout has none.
export function withFeedPromptText(document: InvitationDocument, text: string, newId: () => string = newSectionId): InvitationDocument {
    const clean = text.trim().slice(0, FEED_PROMPT_MAX_LENGTH);
    const has = document.sections.some((section) => section.type === 'feedPrompt');
    const sections = has
        ? document.sections.map((section) => (section.type === 'feedPrompt' ? { ...section, visible: true, data: { ...section.data, text: clean } } : section))
        : [...document.sections, { ...createFeedModeSection('feedPrompt', newId), data: { text: clean } } as InvitationSection];
    return { ...document, sections };
}
```

Run the test → PASS.

- [ ] **Step 3: Failing hook test** `hooks/useFeedPromptEdit.test.tsx`

```tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/client';

import { useFeedPromptEdit } from './useFeedPromptEdit';

const api = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }));
vi.mock('@/lib/api/client', async (original) => ({ ...(await original<typeof import('@/lib/api/client')>()), api }));
vi.mock('@/hooks/useFeedStart', () => ({ useFeedStart: () => undefined }));
vi.mock('next-intl', () => ({ useLocale: () => 'el' }));

const event = { id: 'e-1', theme: null, eventType: 'WEDDING', modules: [], createdAt: '2026-01-01T00:00:00Z' } as never;

function wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>;
}

function submitEvent() {
    return { preventDefault: vi.fn() } as unknown as React.SubmitEvent<HTMLFormElement>;
}

describe('useFeedPromptEdit', () => {
    beforeEach(() => {
        api.get.mockReset();
        api.put.mockReset();
    });

    it('opens on the saved text and closes on cancel', () => {
        const { result } = renderHook(() => useFeedPromptEdit(event, 'Η τούρτα', true), { wrapper });
        act(() => result.current.open());
        expect(result.current.draft).toBe('Η τούρτα');
        act(() => result.current.cancel());
        expect(result.current.draft).toBeNull();
    });

    it('saves the new text into the latest layout and closes', async () => {
        api.get.mockResolvedValueOnce(null);
        api.put.mockResolvedValueOnce({ revision: 1, updatedAt: 'now' });
        const { result } = renderHook(() => useFeedPromptEdit(event, '', true), { wrapper });
        act(() => result.current.open());
        act(() => result.current.pick('Το πρώτο χορό'));
        await act(async () => result.current.submit(submitEvent()));
        expect(api.put).toHaveBeenCalledOnce();
        const [, request] = api.put.mock.calls[0];
        expect(request.revision).toBe(0);
        const saved = (request.document as { sections: { type: string; data: { text?: string } }[] }).sections.find((section) => section.type === 'feedPrompt');
        expect(saved?.data.text).toBe('Το πρώτο χορό');
        await waitFor(() => expect(result.current.draft).toBeNull());
    });

    it('keeps the form open with an error when the save fails', async () => {
        api.get.mockResolvedValue(null);
        api.put.mockRejectedValueOnce(new ApiError(500, 'boom'));
        const { result } = renderHook(() => useFeedPromptEdit(event, 'x', true), { wrapper });
        act(() => result.current.open());
        await act(async () => result.current.submit(submitEvent()));
        expect(result.current.draft).toBe('x');
        expect(result.current.failed).toBe(true);
    });

    it('asks for the photo prompt presets in the app language while open', () => {
        const { result } = renderHook(() => useFeedPromptEdit(event, '', true), { wrapper });
        act(() => result.current.open());
        expect(api.get).toHaveBeenCalledWith('/api/invitation-texts?eventType=WEDDING&language=el&kind=PHOTO_PROMPT');
    });
});
```

  (Check `ApiError`'s constructor in `lib/api/client.ts` and match its arguments.)

Run: `npx vitest run hooks/useFeedPromptEdit.test.tsx` → FAIL (no module).

- [ ] **Step 4: Write `hooks/useFeedPromptEdit.ts`**

```ts
'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { type ChangeEvent, useCallback, useRef, useState } from 'react';

import { fetchFeedLayout } from '@/hooks/useFeedLayout';
import { useFeedLayoutSave } from '@/hooks/useFeedLayoutSave';
import { useFeedStart } from '@/hooks/useFeedStart';
import { useInvitationReadyTexts } from '@/hooks/useInvitationReadyTexts';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { feedLayoutKeys, readFeedLayout } from '@/lib/feedLayout';
import { withFeedPromptText } from '@/lib/feedSections';
import { isStaleRevision } from '@/lib/invitation/drafts';
import { type InvitationReadyText, readyTextLanguage } from '@/lib/invitation/readyTexts';
import { FEED_PROMPT_MAX_LENGTH } from '@/lib/invitation/sections';

const NO_TEXTS: InvitationReadyText[] = [];

// KAN-344: the host edits the photo prompt in place on Social Feed. draft is null while the post isn't being edited.
// Save reads the latest layout, puts the prompt in it and saves; a save another tab made first is read and tried once more.
export function useFeedPromptEdit(
    event: Pick<EventDetailResponseDto, 'id' | 'theme' | 'eventType' | 'modules' | 'createdAt'>,
    savedText: string,
    enabled: boolean,
) {
    const queryClient = useQueryClient();
    const save = useFeedLayoutSave(event.id);
    const start = useFeedStart(event);
    const [draft, setDraft] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);
    const [listOpen, setListOpen] = useState(false);
    // Set synchronously: two taps in one tick both see isPending false.
    const inFlight = useRef(false);

    const editing = enabled && draft !== null;
    const presets = useInvitationReadyTexts(event.eventType, readyTextLanguage(useLocale()), editing, 'PHOTO_PROMPT');
    const texts = presets.data ?? NO_TEXTS;

    const open = useCallback(() => {
        setDraft(savedText);
        setFailed(false);
        setListOpen(false);
    }, [savedText]);
    const cancel = useCallback(() => {
        setDraft(null);
        setFailed(false);
        setListOpen(false);
    }, []);
    const change = useCallback((changeEvent: ChangeEvent<HTMLTextAreaElement>) => {
        setDraft(changeEvent.currentTarget.value.slice(0, FEED_PROMPT_MAX_LENGTH));
    }, []);
    const pick = useCallback((text: string) => {
        setDraft(text.slice(0, FEED_PROMPT_MAX_LENGTH));
        setListOpen(false);
    }, []);
    const toggleList = useCallback(() => setListOpen((current) => !current), []);
    const { refetch } = presets;
    const retry = useCallback(() => void refetch(), [refetch]);

    const latestLayout = useCallback(async () => {
        const dto = await queryClient.fetchQuery({ queryKey: feedLayoutKeys.detail(event.id), queryFn: () => fetchFeedLayout(event.id), staleTime: 0 });
        return readFeedLayout(dto, event.theme, start);
    }, [event.id, event.theme, queryClient, start]);

    const submit = useCallback(
        async (submitEvent: React.SubmitEvent<HTMLFormElement>) => {
            submitEvent.preventDefault();
            if (draft === null || inFlight.current) return;
            inFlight.current = true;
            setFailed(false);
            try {
                for (let attempt = 0; ; attempt++) {
                    const layout = await latestLayout();
                    try {
                        await save.mutateAsync({ revision: layout.revision, themeSlug: layout.themeSlug, document: withFeedPromptText(layout.document, draft) });
                        break;
                    } catch (error) {
                        if (attempt > 0 || !isStaleRevision(error)) throw error;
                    }
                }
                setDraft(null);
                setListOpen(false);
            } catch {
                setFailed(true);
            } finally {
                inFlight.current = false;
            }
        },
        [draft, latestLayout, save],
    );

    return {
        draft: enabled ? draft : null,
        failed,
        saving: save.isPending,
        open,
        cancel,
        change,
        submit,
        pick,
        // The Ready-made texts row shows once there are presets for the event type, or their list failed (as KAN-341).
        presets: texts.length > 0 || presets.isError ? { listOpen, texts, loading: presets.isFetching && texts.length === 0, failed: presets.isError && texts.length === 0, toggleList, retry } : null,
    };
}

export type FeedPromptEdit = ReturnType<typeof useFeedPromptEdit>;
```

Run the hook test → PASS.

- [ ] **Step 5: The form** `components/feed/prompt/FeedPromptEditForm.tsx` (all text reused: `InvitationEditor.cancel`,
  `InvitationEditor.save`, `InvitationEditor.retry`, `FeedLayout.readyTexts.title`/`loadFailed`, `FeedEditor.saveFailed`,
  `Common.loading`, `FeedSections.prompt.question`)

```tsx
'use client';

import { ChevronDown, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { FeedPromptEdit } from '@/hooks/useFeedPromptEdit';
import { FEED_PROMPT_MAX_LENGTH } from '@/lib/invitation/sections';
import { cn } from '@/lib/utils';

type FeedPromptEditFormProps = { edit: FeedPromptEdit; draft: string };

// KAN-344: the photo prompt's text box, in place of its text, with the ready-made prompts, Cancel and Save.
export function FeedPromptEditForm({ edit, draft }: FeedPromptEditFormProps) {
    const t = useTranslations('FeedLayout.readyTexts');
    const tEditor = useTranslations('InvitationEditor');
    const tFeed = useTranslations('FeedEditor');
    const tCommon = useTranslations('Common');
    const tPrompt = useTranslations('FeedSections.prompt');
    const { presets } = edit;

    return (
        <form onSubmit={edit.submit} className="flex flex-col gap-3 px-4 pb-4">
            {/* Text */}
            <textarea
                value={draft}
                onChange={edit.change}
                maxLength={FEED_PROMPT_MAX_LENGTH}
                rows={2}
                aria-label={tPrompt('question')}
                placeholder={tPrompt('question')}
                autoFocus
                className="w-full resize-none rounded-xl border border-border bg-white px-3 py-2 text-[15px] text-ink focus-ring"
            />

            {/* Ready-made texts */}
            {presets && (
                <div className="flex flex-col gap-2">
                    <button
                        type="button"
                        onClick={presets.toggleList}
                        aria-expanded={presets.listOpen}
                        className="flex min-h-11 items-center justify-between rounded-xl bg-surface-muted px-3 text-left text-sm font-medium text-ink"
                    >
                        {t('title')}
                        <ChevronDown className={cn('size-4 transition-transform', presets.listOpen && 'rotate-180')} aria-hidden="true" />
                    </button>
                    {presets.listOpen && (
                        <div className="flex flex-col gap-1">
                            {presets.loading && <p className="text-sm text-ink-muted">{tCommon('loading')}</p>}
                            {presets.failed && (
                                <p className="flex items-center gap-2 text-sm text-ink-muted">
                                    {t('loadFailed')}
                                    <button type="button" onClick={presets.retry} className="font-semibold text-ink underline">
                                        {tEditor('retry')}
                                    </button>
                                </p>
                            )}
                            {presets.texts.map((text) => (
                                <button
                                    key={text.id}
                                    type="button"
                                    onClick={() => edit.pick(text.body)}
                                    className="min-h-11 rounded-xl px-3 py-2 text-left text-[15px] text-ink hover:bg-surface-muted"
                                >
                                    {text.body}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Error */}
            {edit.failed && (
                <p role="alert" className="text-sm text-status-danger">
                    {tFeed('saveFailed')}
                </p>
            )}

            {/* Cancel and Save */}
            <div className="flex justify-end gap-2">
                <button type="button" onClick={edit.cancel} disabled={edit.saving} className="h-11 rounded-full px-4 text-sm font-semibold text-ink-muted">
                    {tEditor('cancel')}
                </button>
                <button
                    type="submit"
                    disabled={edit.saving}
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-(image:--logo) px-5 text-sm font-semibold text-white disabled:opacity-60"
                >
                    {edit.saving && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                    {tEditor('save')}
                </button>
            </div>
        </form>
    );
}
```

  The inline arrow `() => edit.pick(text.body)` is fine here (list items); if lint's `react/jsx-no-bind` is on, move the
  button into a small `FeedPromptPresetButton` component taking `text` and `onPick`.

- [ ] **Step 6: `FeedPromptPost.tsx`** — props become `{ author: string; text: string | null; edit: FeedPromptEdit | null }`
  (`edit` null for anyone who can't edit). Render rules:
  - nobody can edit and (no text or can't post) → `null` (today's behaviour);
  - header row gets the pencil on the right when `edit` and not editing:
    `<button type="button" onClick={edit.open} aria-label={tFeed('edit')} className="ml-auto flex size-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted focus-ring"><Pencil className="size-4" aria-hidden="true" /></button>`
    (`tFeed = useTranslations('FeedEditor')`);
  - editing (`edit?.draft !== null`) → `<FeedPromptEditForm edit={edit} draft={edit.draft} />` in place of the text and
    photo slot;
  - not editing with text → today's `{/* Prompt */}` paragraph and `{/* Photo slot */}` (slot only when `canPost`);
  - not editing, no text, host → `<p className="px-4 pb-4 text-[15px] text-ink-muted">{tPrompt('question')}</p>` and no
    photo slot (`tPrompt = useTranslations('FeedSections.prompt')`).
  Keep the comment above the component and add a line: `KAN-344: a host edits it in place with the pencil.`

- [ ] **Step 7: Component test** `FeedPromptPost.test.tsx` — mock `useFeedPhotoPrompt` (`canPost: true`) and
  `next-intl` (namespace.key); build an `edit` stub `{ draft: null, open: vi.fn(), presets: null, … } as unknown as FeedPromptEdit`.
  Cases:
  1. guest with text: shows the text and `FeedEditor.addPhoto`, no `FeedEditor.edit` button;
  2. guest without text: renders nothing;
  3. host without text: shows `FeedSections.prompt.question` and the pencil, no photo slot;
  4. host taps the pencil: `edit.open` called;
  5. host editing (`draft: 'abc'`): a textbox with value `abc`, `InvitationEditor.save` and `InvitationEditor.cancel`;
  6. presets row: with `presets: { listOpen: true, texts: [{ id: 't', body: 'Η τούρτα' }], … }` a tap on `Η τούρτα`
     calls `edit.pick('Η τούρτα')`.

Run: `npx vitest run components/feed/prompt` → PASS.

- [ ] **Step 8: Page wiring** — `editMode.canEdit` is Save my date only after Task B6, but the prompt is edited in place
  on every feed plan. Add `hooks/useCanEditFeedPrompt.ts`:

```ts
import type { EventDetailResponseDto } from '@/lib/api/types';
import { isEventWritable } from '@/lib/eventLifecycle';
import { useFeedEditorEnabled } from '@/providers/FeedEditorFlagProvider';

// KAN-344: hosts and co-hosts edit the photo prompt in place on any feed plan, while the event can change.
export function useCanEditFeedPrompt(event: Pick<EventDetailResponseDto, 'status'>, isHost: boolean): boolean {
    return useFeedEditorEnabled() && isHost && isEventWritable(event.status);
}
```

  Then in `FeedPageContent.tsx`:

```tsx
    // KAN-344: the host edits the photo prompt in place.
    const canEditPrompt = useCanEditFeedPrompt(event, isHost);
    const promptEdit = useFeedPromptEdit(event, promptText ?? '', canEditPrompt);
    const promptPost = (promptText !== null || canEditPrompt) && (
        <FeedPromptPost author={event.title} text={promptText} edit={canEditPrompt ? promptEdit : null} />
    );
```

  and `useFeedItems(posts, event.partnerBranding, promptText !== null || canEditPrompt)` so a host's empty prompt post
  gets its place between the posts.

- [ ] **Step 9: Stories** — `FeedPromptPost.stories.tsx` with: guest with prompt, host with prompt, host empty, host
  editing, host editing with presets open; each story with the same `tags` line as `components/feed/prompt`'s sibling
  stories use (copy the `visual-*` tags written on each story, never through a spread). Mobile and desktop viewports as
  in `FeedPostList.stories.tsx`.

- [ ] **Step 10: Run and commit**

Run: `npx vitest run lib/feedSections.test.ts hooks/useFeedPromptEdit.test.tsx components/feed/prompt "app/(main)/(app)/(event)/events/[eventId]/feed"`
Expected: PASS.

```bash
git add lib/feedSections.ts lib/feedSections.test.ts hooks/useFeedPromptEdit.ts hooks/useFeedPromptEdit.test.tsx hooks/useCanEditFeedPrompt.ts components/feed/prompt "app/(main)/(app)/(event)/events/[eventId]/feed"
git commit -m "KAN-344: photo prompt edited in place, with ready-made prompts"
```

### Task B9: Admin texts by kind

**Files:**
- Modify: `lib/adminInvitationTexts.ts` (+ `lib/adminInvitationTexts.test.ts` if present, else create)
- Modify: `hooks/useInvitationTextsList.ts`, `hooks/useInvitationTextDrawer.ts` (+ its test)
- Modify: `components/admin/saveMyDate/texts/InvitationTextsPanel.tsx`, `InvitationTextDrawer.tsx`, stories, integration test
- Modify: `messages/en.json`, `messages/el.json`

- [ ] **Step 1: Failing lib tests**

```ts
import { describe, expect, it } from 'vitest';

import { type AdminInvitationTextDto, bodyMaxOf, buildInvitationTextCreate, buildInvitationTextPatch, draftFromText, textsOfKind, validateInvitationTextDraft } from './adminInvitationTexts';

const text = (over: Partial<AdminInvitationTextDto>): AdminInvitationTextDto => ({
    id: 'a', kind: 'INVITATION', eventType: 'WEDDING', language: 'el', label: 'L', body: 'B', sortOrder: 0, ...over,
});

describe('admin ready-made texts by kind (KAN-344)', () => {
    it('caps photo prompts at 80 characters', () => {
        expect(bodyMaxOf('PHOTO_PROMPT')).toBe(80);
        expect(bodyMaxOf('INVITATION')).toBe(2000);
        const draft = { ...draftFromText(null, 'PHOTO_PROMPT'), label: 'x', body: 'α'.repeat(81) };
        expect(validateInvitationTextDraft(draft, 'WEDDING').body).toBe(true);
        expect(validateInvitationTextDraft({ ...draft, body: 'α'.repeat(80) }, 'WEDDING').body).toBeUndefined();
    });

    it('starts a new text on the kind the list shows', () => {
        expect(draftFromText(null, 'PHOTO_PROMPT').kind).toBe('PHOTO_PROMPT');
        expect(draftFromText(text({ kind: 'INVITATION' }), 'PHOTO_PROMPT').kind).toBe('INVITATION');
    });

    it('lists one kind', () => {
        expect(textsOfKind([text({ id: 'a' }), text({ id: 'b', kind: 'PHOTO_PROMPT' })], 'PHOTO_PROMPT').map((item) => item.id)).toEqual(['b']);
    });

    it('puts a new text last among its kind, event type and language', () => {
        const texts = [text({ sortOrder: 4 }), text({ id: 'p', kind: 'PHOTO_PROMPT', sortOrder: 1 })];
        const draft = { ...draftFromText(null, 'PHOTO_PROMPT'), label: 'x', body: 'y' };
        expect(buildInvitationTextCreate(draft, 'WEDDING', texts)).toMatchObject({ kind: 'PHOTO_PROMPT', sortOrder: 2 });
    });

    it('sends a kind change, and moves the text last in its new group', () => {
        const current = text({ sortOrder: 0 });
        const texts = [current, text({ id: 'p', kind: 'PHOTO_PROMPT', sortOrder: 3 })];
        const patch = buildInvitationTextPatch(current, { ...draftFromText(current, 'INVITATION'), kind: 'PHOTO_PROMPT' }, 'WEDDING', texts);
        expect(patch).toEqual({ kind: 'PHOTO_PROMPT', sortOrder: 4 });
    });
});
```

Run: `npx vitest run lib/adminInvitationTexts.test.ts` → FAIL.

- [ ] **Step 2: `lib/adminInvitationTexts.ts`**
  - Add:

```ts
// What a text is for (KAN-344; guestwall-be InvitationTextKind).
export const INVITATION_TEXT_KINDS = ['INVITATION', 'PHOTO_PROMPT'] as const;
export type InvitationTextKind = (typeof INVITATION_TEXT_KINDS)[number];

// A photo prompt is one short line in the feed (guestwall-be InvitationTextKind.bodyMax).
export const PHOTO_PROMPT_BODY_MAX = 80;

export function bodyMaxOf(kind: InvitationTextKind): number {
    return kind === 'PHOTO_PROMPT' ? PHOTO_PROMPT_BODY_MAX : INVITATION_TEXT_BODY_MAX;
}

export function textsOfKind(texts: AdminInvitationTextDto[], kind: InvitationTextKind): AdminInvitationTextDto[] {
    return texts.filter((text) => text.kind === kind);
}
```

  - `AdminInvitationTextDto` gets `kind: InvitationTextKind;`, `AdminInvitationTextRequestDto` gets `kind?: InvitationTextKind;`,
    `InvitationTextDraft` gets `kind: InvitationTextKind`.
  - `draftFromText(text, kind: InvitationTextKind = 'INVITATION')` sets `kind: text?.kind ?? kind`.
  - `validateInvitationTextDraft`: `if (body.length === 0 || body.length > bodyMaxOf(draft.kind)) errors.body = true;`
  - `nextInvitationTextSortOrder(texts, kind, eventType, language)` filters on `text.kind === kind` too; update both
    callers.
  - `buildInvitationTextCreate` adds `kind: draft.kind` and passes `draft.kind` to the sort order.
  - `buildInvitationTextPatch`: `if (draft.kind !== text.kind) patch.kind = draft.kind;` and the sort-order line also
    fires on `patch.kind !== undefined`, using `draft.kind`.
  - Update the file's top comment: "wording the invitation editor (and, KAN-344, the feed's photo prompt) offers".

Run → PASS.

- [ ] **Step 3: List hook keeps the kind** — `useInvitationTextsList()`:

```ts
export function useInvitationTextsList() {
    const textsQuery = useAdminInvitationTexts();
    // KAN-344: the list shows one kind at a time.
    const [kind, setKind] = useState<InvitationTextKind>('INVITATION');
    const texts = useMemo(() => textsQuery.data ?? [], [textsQuery.data]);
    const groups = useMemo(() => groupInvitationTexts(textsOfKind(texts, kind)), [kind, texts]);

    return { kind, setKind, texts, groups, isLoaded: textsQuery.data !== undefined, isLoading: textsQuery.isLoading, error: textsQuery.error ?? null };
}
```

- [ ] **Step 4: Drawer hook** — `useInvitationTextDrawer` takes `kind: InvitationTextKind` (the list's) and uses
  `draftFromText(text, kind)`; add

```ts
    const handleKindChange = useCallback((kind: InvitationTextKind) => {
        setDraft((current) => ({ ...current, kind }));
    }, []);
```

  and return `handleKindChange` and `bodyMax: bodyMaxOf(draft.kind)`. Add a test case to
  `hooks/useInvitationTextDrawer.test.tsx`: a new text opened on `PHOTO_PROMPT` posts `kind: 'PHOTO_PROMPT'`.

- [ ] **Step 5: Panel and drawer**
  - Panel, under the header:

```tsx
            {/* Kind */}
            <div className="mb-4 max-w-sm">
                <InvitationThemeSegmented label={t('kind')} options={kindOptions} value={list.kind} onChangeAction={list.setKind} fill />
            </div>
```

    with `const kindOptions = INVITATION_TEXT_KINDS.map((kind) => ({ value: kind, label: t(kind === 'PHOTO_PROMPT' ? 'kinds.photoPrompt' : 'kinds.invitation') }));`
    (move it into `useInvitationTextsList`'s return as `kindOptions` if lint flags logic in the component) and pass
    `kind={list.kind}` to the drawer.
  - Drawer: a `{/* Kind */}` block before "Where it shows", same markup as the language control:

```tsx
                    {/* Kind */}
                    <div className="space-y-1.5">
                        <p className="text-[11px] font-bold tracking-wide text-ink-muted uppercase">{t('kind')}</p>
                        <InvitationThemeSegmented label={t('kind')} options={kindOptions} value={form.draft.kind} onChangeAction={form.handleKindChange} fill />
                    </div>
```

    The body `textarea` gets `maxLength={form.bodyMax}` and its hint becomes
    `form.errors.body ? tChecks(form.draft.kind === 'PHOTO_PROMPT' ? 'upTo80' : 'upTo2000') : undefined`.

- [ ] **Step 6: Messages** (approved 2026-12-17, add exactly these)
  - `messages/en.json` → `AdminPage.saveMyDate.texts`: `"kind": "Type"`, `"kinds": { "invitation": "Invitation text", "photoPrompt": "Photo prompt" }`;
    `AdminPage.saveMyDate.checks`: `"upTo80": "Enter 1 to 80 characters."`
  - `messages/el.json` → `"kind": "Είδος"`, `"kinds": { "invitation": "Κείμενο πρόσκλησης", "photoPrompt": "Ιδέα για φωτογραφία" }`;
    `"upTo80": "Γράψτε 1 έως 80 χαρακτήρες."`

- [ ] **Step 7: Run and commit**

Run: `npx vitest run lib/adminInvitationTexts.test.ts hooks/useInvitationTextDrawer.test.tsx components/admin/saveMyDate/texts`
Expected: PASS (update the integration test's fixtures with `kind: 'INVITATION'`).

```bash
git add lib/adminInvitationTexts.ts lib/adminInvitationTexts.test.ts hooks/useInvitationTextsList.ts hooks/useInvitationTextDrawer.ts hooks/useInvitationTextDrawer.test.tsx components/admin/saveMyDate/texts messages/en.json messages/el.json
git commit -m "KAN-344: admin ready-made texts by kind, photo prompts capped at 80"
```

### Task B10: Remove what only served the old layout

**Files:** found by the commands below.

- [ ] **Step 1: Cover pill room** — nothing passes `clearPill` true any more. Remove the prop from `FeedCoverBlock`,
  `Banner`, `BannerTitle`, `BannerOverlay` (keep the `pb-4` branch, drop `pb-10`), and from `FeedPageContent`'s two
  `FeedCoverBlock` calls. `npx tsc --noEmit` lists every caller.

- [ ] **Step 2: Social Feed's section drawing** — `FeedPageContent`'s `feedSection` now always returns null (only the
  prompt is in `frame.feed`, and it is drawn between the posts). Remove `useFeedSectionPart`, `drawFeedSection`, the
  `feedSection` callback and its `twin` use from `FeedPageContent`, and the `feedSection` prop from `FeedTop`. Then, for
  each of `hooks/useFeedSectionPart.tsx`, `components/feed/sections/FeedModeSection.tsx`,
  `FeedScheduleSection.tsx`, `FeedHeOrSheSection.tsx`, `FeedPromptSection.tsx`, `hooks/useFeedScheduleCardPart.ts`:
  run `grep -rln "<Name>" --include=*.ts --include=*.tsx app components hooks lib | grep -v "<own file>\|\.test\.\|\.stories\."`.
  Delete the file with its test and stories only when that prints nothing. Leave `FeedPinned*` and `lib/feedPinned.ts`
  (owner: kept for business events).

- [ ] **Step 3: Old pencil-only row** — confirm `FeedEditPencil` is still imported (Invitation top row) and that no
  `editRow` pencil branch is left: `grep -n "FeedEditPencil" -r components app`.

- [ ] **Step 4: Checks**

Run: `npx tsc --noEmit && npx eslint . && npx vitest run`
Expected: all clean. Fix every lint error before moving on.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "KAN-344: remove the cover pill room and Social Feed section drawing that nothing uses now"
```

### Task B11: Look at it, then open the PR

- [ ] **Step 1: Storybook stories for the new states** (each with its own `tags`, copied per story):
  - `FeedPhaseBar.stories.tsx`: Social Feed guest (Home · RSVP · + · ☰ · account), host before the day (Share),
    Invitation host (pencil), Invitation guest (Social Feed button), invitation-only guest (no middle), no step and no
    middle (three buttons).
  - `Header.stories.tsx`: with the switch, without.
  - `FeedInvitationTopRow` story at mobile (switch only visible) and desktop (pencil + switch).
  - Admin `InvitationTextsPanel.stories.tsx`: Photo prompt kind selected; drawer for a new photo prompt.
- [ ] **Step 2: Local look** — per the project's skills for signed-in UI (checking-signed-in-ui-locally; never
  `preview_start {name}` in this repo), check at 375 px and 1280 px: Social Feed header and countdown, Invitation top row
  and bar (host and guest), plain feed with date row and countdown, prompt edit with presets, admin texts page. Look for
  overlap of the bar's centred button with page content and the header fitting at 360 px.
- [ ] **Step 3: Push and open the PR** into `staging`, title `KAN-344: bar on the Invitation, switch in the header,
  countdown under the cover, photo prompt edited in place`. Body: summary, link to the spec, "Deploy: guestwall-be#<A4 PR>
  first", screenshots, test list, SEO check against `docs/seo-guidelines.md` (feed pages are signed-in; note any rule it
  breaks as a **BLOCKER**). Name only KAN-344 in the body.
- [ ] **Step 4: Visual check** — wait for `visual-regression`; never tick its approve box; send the owner the report link.
- [ ] **Step 5: After merge** — staging check on https://staging.storywall.gr, signed in as host and as guest, at 375 px
  and desktop: both views, an invitation-only event, a plain feed event, a Graduation event, prompt edit with and without
  presets (admin adds a photo prompt on staging first).
