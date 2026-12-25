# KAN-348 Opening Field (Backend) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let an event's invitation save which opening guests see first (`overrides.opening`), on events that have Save my date.

**Architecture:** The invitation document is checked against a JSON Schema exported from storywall, plus gating rules in `FeedLayoutRules`. Both gain one optional field. Nothing else changes: the document is stored whole, and the public read already returns `overrides`.

**Tech Stack:** Java, Spring Boot, JUnit 5, AssertJ, JSON Schema (draft 2020-12).

**Spec:** `docs/superpowers/specs/2026-12-25-invitation-openings-design.md` in storywall, section "Backend (first)". Epic KAN-347.

**Order:** This PR reaches staging before any of the app's (`2026-12-25-kan-347-invitation-openings.md`). The app's own schema refuses unknown fields and so does this one.

---

## Files

Repo: `C:\Users\User\IdeaProjects\event_social_media` (guestwall-be).

| File | Change |
|---|---|
| `src/main/resources/invitation/invitation-document.schema.json` | `overrides` gains `opening` |
| `src/main/java/event_social_media/service/event/FeedLayoutRules.java` | A saved opening needs `save_my_date` |
| `src/test/java/event_social_media/service/invitation/InvitationFormatValidatorTest.java` | Valid and invalid values |
| `src/test/java/event_social_media/service/event/FeedLayoutRulesTest.java` | The gate |
| `docs/CHANGELOG.md` | Entry |

---

### Task 1: Worktree

- [ ] **Step 1: Create the worktree from the latest staging**

```bash
B=/c/Users/User/IdeaProjects/event_social_media
git -C $B fetch origin staging
git -C $B worktree add -b claude/kan-348-invitation-opening C:/Users/User/IdeaProjects/esm-kan348 origin/staging
```

Expected: `Preparing worktree (new branch 'claude/kan-348-invitation-opening')`. Run every later command in `C:/Users/User/IdeaProjects/esm-kan348`. Never switch branches in the main checkout: other sessions use it.

- [ ] **Step 2: Check the two test classes pass before any change**

Run: `./gradlew test --tests "*FeedLayoutRulesTest" --tests "*InvitationFormatValidatorTest"`
Expected: `BUILD SUCCESSFUL`

### Task 2: The document accepts an opening

**Files:**
- Modify: `src/main/resources/invitation/invitation-document.schema.json:43-46`
- Test: `src/test/java/event_social_media/service/invitation/InvitationFormatValidatorTest.java` (after `aBackgroundColour_passes_onlyAsASixDigitHexColour`, line 272)

- [ ] **Step 1: Write the failing test**

```java
    /**
     * What guests see before the invitation (KAN-348): the id of one of the app's openings, or "none". The ids live in
     * the app, so a new opening needs no change here.
     */
    @Test
    @SuppressWarnings("unchecked")
    void anOpening_passes_onlyAsAnId() {
        Map<String, Object> overrides = new HashMap<>((Map<String, Object>) document.get("overrides"));
        document.put("overrides", overrides);

        for (String good : List.of("envelope", "none", "gold-envelope_2")) {
            overrides.put("opening", good);
            assertDoesNotThrow(() -> validator.validateDraftDocument(document, "theme-1", assetIds), good);
        }

        for (Object bad : List.of("", "two words", "a".repeat(81), "https://example.com", 3, true)) {
            overrides.put("opening", bad);
            assertThrows(InvitationFormatException.class,
                    () -> validator.validateDraftDocument(document, "theme-1", assetIds), String.valueOf(bad));
        }
    }
```

- [ ] **Step 2: Run it to see it fail**

Run: `./gradlew test --tests "*InvitationFormatValidatorTest"`
Expected: FAIL in `anOpening_passes_onlyAsAnId`, on `envelope`, because `overrides` allows no other property.

- [ ] **Step 3: Add the field**

In `invitation-document.schema.json`, inside `$defs.__schema2.properties`, after `backgroundColor`:

```json
        "backgroundColor": {
          "type": "string",
          "pattern": "^#[0-9a-fA-F]{6}$"
        },
        "opening": {
          "$ref": "#/$defs/__schema1"
        }
      },
      "additionalProperties": false
```

This is what storywall's `scripts/save-my-date/export-json-schema.ts` writes for `opening: idSchema.optional()`. The app plan compares the two files (its Task 2).

- [ ] **Step 4: Run it to see it pass**

Run: `./gradlew test --tests "*InvitationFormatValidatorTest"`
Expected: `BUILD SUCCESSFUL`

- [ ] **Step 5: Commit**

```bash
git add src/main/resources/invitation/invitation-document.schema.json src/test/java/event_social_media/service/invitation/InvitationFormatValidatorTest.java
git commit -m "KAN-348: Let an invitation save its opening

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

### Task 3: Saving an opening needs Save my date

> **Changed after review (2026-12-25):** only picking an opening needs the module; one that is already saved never blocks a save. See `FeedLayoutRules.picksOpening` in the spec. The code below is the first version.

**Files:**
- Modify: `src/main/java/event_social_media/service/event/FeedLayoutRules.java:133-159`
- Test: `src/test/java/event_social_media/service/event/FeedLayoutRulesTest.java` (after `aBackgroundColour_needsTheModule`, line 48)

- [ ] **Step 1: Write the failing test**

```java
    @Test
    void anOpening_needsTheModule_andSoDoesTurningItOff() {
        for (String opening : List.of("envelope", "none")) {
            Map<String, Object> doc = Map.of("themeId", "wall", "overrides", Map.of("opening", opening),
                    "sections", List.of(section("feedCover"), section("feedRsvp")));
            assertThat(FeedLayoutRules.needsSaveMyDate(doc, false)).as(opening).isTrue();
        }
        Map<String, Object> plain = Map.of("themeId", "wall", "overrides", Map.of(),
                "sections", List.of(section("feedCover"), section("feedRsvp")));
        assertThat(FeedLayoutRules.needsSaveMyDate(plain, false)).isFalse();
    }
```

The sections include `feedRsvp` last on purpose: without it `rsvpMovedOrRemoved` already returns true and the test would pass for the wrong reason.

- [ ] **Step 2: Run it to see it fail**

Run: `./gradlew test --tests "*FeedLayoutRulesTest"`
Expected: FAIL in `anOpening_needsTheModule_andSoDoesTurningItOff`: `[envelope] Expecting value to be true but was false`.

- [ ] **Step 3: Add the rule**

Replace the Javadoc and body of `needsSaveMyDate`, and `hasBackgroundColor`:

```java
    /**
     * Whether saving this layout needs save_my_date: a Save my date theme, any Save my date block, the feed's own
     * background colour (overrides.backgroundColor, KAN-245), the invitation's opening (overrides.opening, KAN-348),
     * a members-only section (the Invitation | Feed switch), or RSVP moved from last or taken out.
     */
    public static boolean needsSaveMyDate(Map<String, Object> document, boolean hasSaveMyDateTheme) {
        return hasSaveMyDateTheme || hasOverride(document, "backgroundColor") || hasOverride(document, "opening")
                || rsvpMovedOrRemoved(document)
                || sections(document).stream().anyMatch(s -> PAID_TYPES.contains(String.valueOf(s.get("type"))) || isMembersOnly(s));
    }
```

```java
    private static boolean hasOverride(Map<String, Object> document, String key) {
        Object overrides = document == null ? null : document.get("overrides");
        return overrides instanceof Map<?, ?> map && map.get(key) != null;
    }
```

Then check nothing else called the old helper: `git grep -n hasBackgroundColor` prints nothing.

- [ ] **Step 4: Run it to see it pass**

Run: `./gradlew test --tests "*FeedLayoutRulesTest"`
Expected: `BUILD SUCCESSFUL`

- [ ] **Step 5: Add the changelog entry**

At the top of `docs/CHANGELOG.md`, above the newest entry, with the day the PR opens as its date:

```markdown
## 2026-12-25 — An invitation can save its opening (KAN-348)

- **What:** `overrides.opening` in the feed layout: the id of the opening guests see before the invitation, or `none`.
  Optional, letters, digits, `-` and `_`, up to 80. Which ids exist is the app's business.
- **Gate:** saving one needs `save_my_date`, as `overrides.backgroundColor` does.
- **Frontend:** the public read returns it with the rest of `overrides`. No migration.

---
```

- [ ] **Step 6: Commit**

```bash
git add src/main/java/event_social_media/service/event/FeedLayoutRules.java src/test/java/event_social_media/service/event/FeedLayoutRulesTest.java docs/CHANGELOG.md
git commit -m "KAN-348: An opening needs Save my date

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

### Task 4: Full check and PR

- [ ] **Step 1: Run the whole suite**

Run: `./gradlew test` (in the background, it takes several minutes)
Expected: `BUILD SUCCESSFUL`

- [ ] **Step 2: Open the PR, once the owner has said to push**

```bash
git push -u origin claude/kan-348-invitation-opening
gh pr create --base staging --title "KAN-348: An invitation can save its opening" --body-file <body file in the scratchpad>
```

The body names no other ticket (a key in a body moves that ticket to In Review), says "No migration", and says the app PRs wait for this one.

- [ ] **Step 3: After the merge, check staging**

Once Railway shows the merge commit running, the owner (or a signed-in check) saves any layout on a Save my date event at https://staging.storywall.gr. Expected: it saves as before. The new field is checked with the app's first PR.
