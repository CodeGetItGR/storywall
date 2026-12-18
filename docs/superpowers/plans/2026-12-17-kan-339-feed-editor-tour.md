# KAN-339 Feed Editor Tour Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the feed editor a first-time tour with a photos step, as in `docs/superpowers/specs/2026-12-17-kan-339-feed-editor-tour-design.md`, and take #501's photos step back out of the standalone editor's tour.

**Architecture:** The standalone tour's hook takes a step list, a "seen" key and a `pick` function that chooses the steps to show when the tour starts. Its overlay (shade, spotlight, card) moves into `EditorTourOverlay`, which both tours draw. The feed's steps, photo-tool rules and copy live in `lib/feedEditTour.ts` and `components/feed/edit/tour/*`. `FeedEditTop` runs the tour, and `FeedEditRow` draws the "?".

**Tech Stack:** Next.js, React 19, next-intl, Vitest + Testing Library, Storybook 10, lucide-react.

---

## File map

| File | Change |
|---|---|
| standalone tour files from #501 | back to `origin/staging`, except `EditorTourToolRow.tsx` and `hasPhotoField` |
| `lib/invitation/photoSlots.ts` (+ test) | keeps `hasPhotoField` |
| `hooks/useEditorTour.ts` (+ test) | options `steps`, `seenKey`, `pick` |
| `lib/invitation/editorTour.ts` | `hasSeenEditorTour` and `markEditorTourSeen` take a key |
| `components/saveMyDate/editor/tour/EditorTourOverlay.tsx` | new: one step's shade, spotlight and card |
| `components/saveMyDate/editor/tour/EditorTour.tsx` | draws `EditorTourOverlay` |
| `lib/feedEditTour.ts` (+ test) | new: steps, key, `feedTourPhotoTools`, `feedTourSteps` |
| `components/feed/edit/tour/FeedTourPhotoRows.tsx`, `FeedTourBlockToolRows.tsx` | new: rows |
| `components/feed/edit/tour/FeedEditTour.tsx` (+ test, stories) | new: the feed tour |
| `hooks/useFeedEditTour.ts` (+ test) | new: runs the tour for edit mode |
| `components/feed/edit/FeedEditRow.tsx` (+ test, stories) | `onTour` "?", tour marks |
| `components/feed/edit/FeedAddBetween.tsx` | `data-editor-tour="feedAdd"` |
| `components/feed/edit/FeedEditTop.tsx` | mounts the tour |
| `messages/el.json`, `messages/en.json` | `FeedEditor.tour.*`; `photos.moveBand` and the standalone `tour.photos*` go |

### Task 1: Revert the standalone photos step

- [ ] Run `git checkout origin/staging -- <file>` for: `app/(main)/save-my-date/editor/[draftId]/PageClient.publish.test.tsx`, `components/saveMyDate/editor/tour/EditorTour.test.tsx`, `components/saveMyDate/editor/tour/EditorTour.tsx`, `components/saveMyDate/editor/tour/EditorTourCard.stories.tsx`, `hooks/useEditorTour.test.tsx`, `hooks/useEditorTour.ts`, `hooks/useInvitationEditor.ts`, `lib/invitation/editorTour.test.ts`, `lib/invitation/editorTour.ts`.
- [ ] `git rm` `EditorTourPhotoRows.tsx` and `EditorTourPhotoRows.stories.tsx`.
- [ ] Keep `EditorTourToolRow.tsx`, `EditorTourToolRows.tsx` (same output), and `hasPhotoField` with its test.
- [ ] In both message files, drop `InvitationEditor.photos.moveBand`. Keep `tour.photosTitle` and `tour.photosBody`: the feed tour reuses them.
- [ ] Run `npx vitest run components/saveMyDate/editor/tour hooks/useEditorTour.test.tsx lib/invitation/editorTour.test.ts lib/invitation/photoSlots.test.ts "app/(main)/save-my-date/editor/[draftId]/PageClient.publish.test.tsx"`. Expected: PASS.
- [ ] Commit `KAN-339: take the photos step back out of the standalone editor's tour`.

### Task 2: Generic tour hook

`lib/invitation/editorTour.ts`:

```ts
export function hasSeenEditorTour(storage: TourStorage | null | undefined, key = EDITOR_TOUR_SEEN_KEY): boolean {
    try { return storage?.getItem(key) === '1'; } catch { return false; }
}
export function markEditorTourSeen(storage: TourStorage | null | undefined, key = EDITOR_TOUR_SEEN_KEY): void {
    try { storage?.setItem(key, '1'); } catch { /* may open again */ }
}
```

`hooks/useEditorTour.ts`: generic over the step type.

```ts
type UseEditorTourOptions<S extends { id: string }> = {
    autoStart?: boolean;
    steps?: readonly S[];
    seenKey?: string;
    // The steps to show, read as the tour starts: parts drawn after the editor opened count.
    pick?: (steps: readonly S[]) => readonly S[];
};
export function useEditorTour<S extends { id: string } = EditorTourStep>(options: UseEditorTourOptions<S> = {}) { ... }
```

- State: `shown: readonly S[]` (set at start from `pick(steps)`) and `index`.
- `start` and the auto-open both call `open()`, which marks the tour seen, sets `shown` and sets index 0. If `pick` returns no steps, nothing opens.
- Returns `step`, `index`, `total` (`shown.length`), `isFirst`, `isLast`, `start`, `next`, `back`, `close`, `isOpen`.
- `EditorTourState<S>` is `ReturnType`; give the generic a default so the standalone code keeps compiling.

Tests to add in `hooks/useEditorTour.test.tsx`:
- A custom step list and key: opens with the first custom step, and marks the custom key seen, not the standalone one.
- `pick` is read at start: a pick that drops a step makes `total` one less, and stepping never reaches the dropped step.

Run the hook test (expected PASS), then commit.

### Task 3: Shared overlay

- Move the body of `EditorTourStepView` into `EditorTourOverlay`, with props `{ tour: { index, total, isFirst, isLast, isOpen, back, next, close }, stepId: string, target: string | null, title: string, body: string, children?: ReactNode }`.
- `EditorTour` keeps its translations and `EditorTourToolRows`, and draws `<EditorTourOverlay ...>`.
- The existing `EditorTour.test.tsx` must pass unchanged. Commit.

### Task 4: Feed steps and photo tools

`lib/feedEditTour.ts`:

```ts
export type FeedTourStepId = 'welcome' | 'text' | 'add' | 'sectionTools' | 'photos' | 'themes' | 'preview' | 'save';
export type FeedTourStep = { id: FeedTourStepId; target: string | null };
export const FEED_TOUR_SEEN_KEY = 'storywall:feed-edit-tour:seen:v1';
export const FEED_TOUR_STEPS: readonly FeedTourStep[] = [
    { id: 'welcome', target: null },
    { id: 'text', target: '[data-smd-text]' },
    { id: 'add', target: marked('feedAdd') },
    { id: 'sectionTools', target: null },
    { id: 'photos', target: null },
    { id: 'themes', target: marked('themes') },
    { id: 'preview', target: marked('preview') },
    { id: 'save', target: marked('save') },
];
export type FeedTourPhotoTool = 'change' | 'delete' | 'move' | 'zoomIn' | 'zoomOut' | 'addPhotos';
export function feedTourPhotoTools({ sections, coverFrame }: { sections: readonly InvitationSection[]; coverFrame: boolean }): FeedTourPhotoTool[];
// Steps with a target only when that part is on the page; photos only with photo tools.
export function feedTourSteps(photoTools: readonly FeedTourPhotoTool[], isOnPage: (selector: string) => boolean): FeedTourStep[];
```

Rules for `feedTourPhotoTools`, taking the drawn middle sections and whether the cover shows the theme's frame:
- `frame` = a `photoFrame` element with `frameId !== ''` in a section other than `feedCover`, or `coverFrame`.
- `change`: `frame`, or any `hasPhotoField(section)`.
- `delete`: any `hasPhotoField(section)` with `section.type !== 'photo'`, or any `image` element.
- `move`, `zoomIn`, `zoomOut`: `frame`.
- `addPhotos`: a `gallery` section whose `data.images` is empty.

Tests in `lib/feedEditTour.test.ts` (sections from `sampleDraftDocument()` filtered by type, as in `editorTour.test.ts`):
- the frame section gives change, move, zoomIn, zoomOut;
- a `photo` section gives change only;
- a godparents section with people gives change and delete;
- an empty gallery gives addPhotos, and a gallery with photos gives nothing;
- an added image element gives delete;
- `coverFrame` alone gives change, move, zoomIn, zoomOut;
- no places gives `[]`;
- `feedTourSteps` drops photos without tools, and drops a target step when `isOnPage` says no.

Run (expected PASS), then commit.

### Task 5: Rows and the feed tour component

- `FeedTourPhotoRows({ tools })` maps each tool to an icon and label:

  | Tool | Icon | Label |
  |---|---|---|
  | change | `Camera` | `photos.change` |
  | delete | `Trash2` | `photos.gallery.delete` |
  | move | `Move` | `photos.move` |
  | zoomIn | `Plus` | `photos.zoomIn` |
  | zoomOut | `Minus` | `photos.zoomOut` |
  | addPhotos | `Camera` (the empty gallery's own icon) | `photos.gallery.add` |

  Draw them in a `<ul className="mt-3 border-t border-[#eceef1]">` of `EditorTourToolRow`.
- `FeedTourBlockToolRows`: `Eye` `sections.hide`, `GripVertical` `sections.drag`, `ChevronDown` `sections.options`.
- `FeedEditTour({ tour, photoTools })`: title and body per step:
  - `welcome`: `tour.welcomeTitle` / `FeedEditor.tour.welcomeBody`
  - `text`: `tour.textTitle` / `FeedEditor.tour.textBody`
  - `add`: `tour.addTitle` / `tour.addBody`
  - `sectionTools`: `tour.sectionToolsTitle` / `tour.sectionToolsBody`, plus the block rows
  - `photos`: `tour.photosTitle` / `tour.photosBody`, plus the photo rows
  - `themes`: `FeedEditor.themes` / `FeedEditor.tour.themesBody`
  - `preview`: `InvitationEditor.preview` / `FeedEditor.tour.previewBody`
  - `save`: `FeedEditor.tour.saveTitle` / `FeedEditor.tour.saveBody`
- Add the six approved keys under `FeedEditor.tour` in both message files.
- `FeedEditTour.test.tsx` covers each step's title and body, the rows on sectionTools and photos, "2 / 7", and that Done shows on the last step.
- Stories `FeedEditTour.stories.tsx`: Welcome, PhotosAllTools, PhotosCameraOnly, SaveLast (phone, tagged `visual-mobile-only`). Each story writes its visual tags itself; don't pass them through a spread.
- Commit.

### Task 6: Run it from edit mode

- `hooks/useFeedEditTour.ts({ enabled, sections, coverFrame })`:
  - `photoTools = useMemo(feedTourPhotoTools)`;
  - `useEditorTour({ autoStart: enabled, steps: FEED_TOUR_STEPS, seenKey: FEED_TOUR_SEEN_KEY, pick: (steps) => feedTourSteps(photoTools, onPage) })`, where `onPage = (s) => document.querySelector(s) !== null`;
  - returns `{ tour, photoTools, start: enabled ? tour.start : undefined }`.
- Test: it opens by itself once (fake timers), it doesn't when `enabled` is false, and `start` is undefined when disabled.
- `FeedEditRow`: optional `onTour`. When it is set, draw a `?` button (`CircleHelp` icon) after the eye, the same shape as the eye, with `aria-label` and `title` set to `tour.help`. Add `data-editor-tour` `themes`, `preview` and `save` on those buttons. Tests: the "?" only with `onTour`; the button order is Themes, eye, ?, Cancel, Save.
- `FeedAddBetween`: put `data-editor-tour="feedAdd"` on the button.
- `FeedEditTop`:
  - `const feedTour = useFeedEditTour({ enabled: !themeOnly, sections: mode !== 'feed' ? view.frame.middle : [], coverFrame: mode === 'invitation' && coverFrame(view.frame.cover, view.ctx) !== null });`
  - pass `onTour={feedTour.start}` to `FeedEditRow`;
  - draw `<FeedEditTour tour={feedTour.tour} photoTools={feedTour.photoTools} />` next to the sheets.
- Commit.

### Task 7: Checks, staging update, local check

- Merge `origin/staging`. Run `tsc`, `eslint .`, `vitest run`, and `next build --webpack` with 9000 MB of heap.
- Check signed-in in the feed editor at 390×844 and 1280×800 (isolated stack):
  - auto-open on the first edit mode;
  - "?" opens it again;
  - photos rows for an event with a frame, and for one without;
  - in Greek, the row fits at 360 px.
- Push, update the PR title and body to the feed tour, and report back.
