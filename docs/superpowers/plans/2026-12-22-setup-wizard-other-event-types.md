# Setup wizard for baptisms and other events: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Baptisms, birthdays, baby showers, gender reveals and graduations get the invitation setup wizard.

**Architecture:** One entry per type in `lib/invitationSetup/config.ts`. Two facts in it drive the differences: `couple` (two names, partner sections) and `receptionTime` (whether the second session is a reception). Two new pieces: a `godparents` extra and a `graduates` step, which reuses the wizard's list form on the feed cover's graduates.

**Tech stack:** Next.js, React, TypeScript, immer, next-intl, vitest, Storybook.

**Spec:** `docs/superpowers/specs/2026-12-22-setup-wizard-other-event-types-design.md`

**Ground rules**
- **Do not start before the wedding wizard is merged into `staging`.** Then merge `origin/staging` into this branch and re-read the files below. The code here was written against `claude/invitation-setup-wizard-9daf22` at `2ee99fb3`.
- Only the three new strings in Task 4. Any other text needs the owner's yes in a popup.
- Each commit ends with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`. Stage files by name.

---

### Task 1: The event type decides the names and the reception

**Files:** modify `lib/invitationSetup/config.ts`, `eventValues.ts`, `extras.ts`, `stage.ts`, `hooks/useInvitationSetupDraft.ts`, `useInvitationSetupSaves.ts`, `useInvitationSetupWizard.ts`, `useInvitationSetupPersonPhoto.ts`; test `lib/invitationSetup/eventValues.test.ts`, `extras.test.ts`, `opening.test.ts`

- [ ] **Step 1: Failing tests.** Add to `eventValues.test.ts`:

```ts
describe('an event with one name', () => {
    const baptism = { ...event, eventType: 'BAPTISM' as const, title: 'Άννα & Μαρία' };
    const graduation = { ...event, eventType: 'GRADUATION' as const, title: 'Η αποφοίτηση της Μαρίας' };

    it('keeps the title whole, even with an "&"', () => {
        const read = readEventValues(baptism, both);
        expect(read.names).toEqual(['Άννα & Μαρία', '']);
        expect(namesPatch(baptism, read.names)).toEqual({});
        expect(namesPatch(baptism, ['Αλέξανδρος', ''])).toEqual({ title: 'Αλέξανδρος' });
        expect(namesPatch(baptism, ['  ', ''])).toEqual({});
    });

    it('reads a baptism\'s reception, and leaves a graduation\'s dinner alone', () => {
        expect(readEventValues(baptism, both).reception).toMatchObject({ name: 'Villa' });
        const read = readEventValues(graduation, both);
        expect(read.reception).toBeNull();
        expect(receptionChange(graduation, both, read, 'x')).toEqual({ kind: 'none' });
        expect(draftEvent(graduation, both, read, 'x').sessions).toHaveLength(2);
    });
});
```

Add to `extras.test.ts`:

```ts
it('puts no partner names in a baptism\'s sections', () => {
    const at: SetupContext = { eventType: 'BAPTISM', modules: storyModules(['save_my_date'] as never), copy };
    const document = defaultFeedLayout({ sections: starterSections({ eventType: 'BAPTISM', modules: [...at.modules], createdAt: EVERY_SECTION_SINCE }, copy) });
    expect(produce(document, setPartnerNames(['', ''], ['Άννα', ''], at))).toBe(document);
});
```

In `opening.test.ts`, the type that has no wizard becomes `PRIVATE_PARTY`.

- [ ] **Step 2: Run them.** `npx vitest run lib/invitationSetup` → the new cases fail.

- [ ] **Step 3: `config.ts`.** Replace `SetupConfig`, `WEDDING`, `SETUPS`:

```ts
export type SetupConfig = {
    // In order. The last one is always the extras.
    steps: readonly SetupStepId[];
    // In the order the grid shows them.
    extras: readonly SetupExtraId[];
    // The title is two names, "A & B", which also go in the couple's sections. Otherwise it is one name, kept whole.
    couple: boolean;
    // When a newly ticked reception starts. null: the wizard doesn't ask, and leaves a second session alone.
    receptionTime: string | null;
};

const STEPS = ['names', 'place', 'photo', 'text', 'extras'] as const;

const WEDDING: SetupConfig = {
    steps: STEPS,
    extras: ['rsvp', 'program', 'contact', 'couple', 'parents', 'sponsors', 'stay', 'gift', 'dressCode', 'story', 'gallery', 'faq'],
    couple: true,
    receptionTime: '21:00',
};
const BAPTISM: SetupConfig = {
    steps: STEPS,
    extras: ['rsvp', 'program', 'contact', 'parents', 'stay', 'gift', 'gallery', 'faq'],
    couple: false,
    receptionTime: '14:00',
};
const BIRTHDAY: SetupConfig = {
    steps: STEPS,
    extras: ['rsvp', 'program', 'contact', 'stay', 'gallery', 'faq'],
    couple: false,
    receptionTime: null,
};
const SHOWER: SetupConfig = { ...BIRTHDAY, extras: ['rsvp', 'program', 'contact', 'stay', 'gift', 'gallery', 'faq'] };
const GRADUATION: SetupConfig = BIRTHDAY;

const SETUPS: Readonly<Record<string, SetupConfig>> = { WEDDING, BAPTISM, BIRTHDAY, BABY_SHOWER: SHOWER, GENDER_REVEAL: SHOWER, GRADUATION };

export function isCouple(eventType: string): boolean {
    return setupConfig(eventType)?.couple ?? false;
}
```

- [ ] **Step 4: `eventValues.ts`.** Import `isCouple, setupConfig`, add `'eventType'` to `SetupEvent`'s Pick, delete `DEFAULT_RECEPTION_TIME`, and:

```ts
// The reception's session. null on a type whose second session is something else, such as a graduation's dinner.
export function receptionSession(eventType: string, sessions: readonly EventSessionResponseDto[]): EventSessionResponseDto | null {
    if (!setupConfig(eventType)?.receptionTime) return null;
    return sessions.find((session) => session.isSecondary && !session.isMain && !session.deletedAt) ?? null;
}

// The couple's two names, or one name whole. A couple's title that isn't two names goes whole in the first field.
export function readNames({ eventType, title }: Pick<SetupEvent, 'eventType' | 'title'>): readonly [string, string] {
    return (isCouple(eventType) ? splitNames(title) : null) ?? [title.trim(), ''];
}
```

Every `readNames(event.title)` becomes `readNames(event)`; every `receptionSession(sessions)` becomes `receptionSession(event.eventType, sessions)`.

- [ ] **Step 5: `extras.ts`.** `setPartnerNames` takes the context instead of the copy:

```ts
export function setPartnerNames(
    previous: Names,
    names: Names,
    { eventType, copy }: Pick<SetupContext, 'eventType' | 'copy'>,
    { withoutPhotos = false }: { withoutPhotos?: boolean } = {},
): LayoutRecipe {
    return (draft) => {
        if (!isCouple(eventType)) return;
        // the loop over draft.sections, unchanged
```

Callers pass `context`: `useInvitationSetupSaves` (with `readNames(saved.event)`), `useInvitationSetupWizard`, `useInvitationSetupPersonPhoto`, `stage.ts` (`stageDocument` passes its context), and the existing tests (`context()` for `copy`).

- [ ] **Step 6: Hooks.** `receptionSession(event.eventType, sessions)` in the draft, `receptionSession(saved.event.eventType, saved.sessions)` in the saves, `receptionSession(event.eventType, draft.saved.sessions)` in the wizard; there the new reception's `time` is `config?.receptionTime ?? ''`.

- [ ] **Step 7:** `npx vitest run lib/invitationSetup hooks/useInvitationSetup` and `npx tsc --noEmit` → clean. Commit "Setup wizard: the event type decides the names and the reception".

---

### Task 2: Contact, parents and godparents of a baptism

**Files:** modify `config.ts`, `extras.ts`, `components/feed/setup/setupForms.tsx`, `extras/ContactForm.tsx`, `extras/ParentsForm.tsx`, `hooks/useInvitationSetupNames.ts`; create `components/feed/setup/extras/GodparentsForm.tsx`; test `extras.test.ts`, `SetupWizard.test.tsx`

- [ ] **Step 1: Failing test** in `extras.test.ts`:

```ts
it('gives one-name events the one-person contact, and baptisms the godparents', () => {
    const at: SetupContext = { eventType: 'BAPTISM', modules: storyModules(['save_my_date'] as never), copy };
    const empty = defaultFeedLayout({ sections: [] });
    const types = (id: 'contact' | 'godparents') => produce(empty, showExtra(id, at)).sections.map((section) => section.type);
    expect(types('contact')).toContain('contact');
    expect(types('contact')).not.toContain('coupleContact');
    expect(types('godparents')).toContain('godparents');
});
```

- [ ] **Step 2: `config.ts`.** Add `'godparents'` to `SetupExtraId`, and to `BAPTISM.extras` after `'parents'`.

- [ ] **Step 3: `extras.ts`.** Add `godparents: { types: ['godparents'] }` to `PLACES`, and:

```ts
const ONE_CONTACT: ExtraPlace = { types: ['contact'] };

// A couple has a contact each; other events have one.
function placeOf(id: SetupExtraId, eventType: string): ExtraPlace {
    return id === 'contact' && !isCouple(eventType) ? ONE_CONTACT : PLACES[id];
}

type PlaceContext = Pick<SetupContext, 'eventType' | 'modules'>;
```

`extraModule`, `extraSections`, `isExtraAvailable`, `isToggleOnly` and `hideExtras` take `PlaceContext`; every `PLACES[id]` outside `placeOf` becomes `placeOf(id, context.eventType)`.

- [ ] **Step 4: `ContactForm.tsx`.** Split the fields from where they are saved:

```tsx
// How to reach each of the two, or the one contact of any other event.
export function ContactForm({ wizard }: SetupFormProps) {
    const { values, context } = wizard.draft;
    if (!isCouple(context.eventType)) return <OneContact wizard={wizard} />;
    return (
        <div className="flex flex-col gap-5">
            <PartnerContact wizard={wizard} partner="partnerA" name={values.names[0]} />
            <PartnerContact wizard={wizard} partner="partnerB" name={values.names[1]} />
        </div>
    );
}

function OneContact({ wizard }: SetupFormProps) {
    const { section, edit } = useInvitationSetupSection(wizard.draft, 'contact');
    const write = useCallback(
        (field: SetupContactField, value: string) =>
            edit(({ data }) => {
                data[field] = value;
            }),
        [edit],
    );
    return <ContactFields contact={section?.data} write={write} />;
}
```

`ContactFields({ contact, write }: { contact?: Partial<Record<SetupContactField, string>>; write: (field: SetupContactField, value: string) => void })` is today's grid with its three handlers; `PartnerContact` keeps the `fieldset`, the `legend` and its own `write`, and renders it.

- [ ] **Step 5: `ParentsForm.tsx`.** The label of `SideParents` follows the type:

```tsx
const tStart = useTranslations('SectionStart.text');
const own = parents?.label.trim() || tStart(side === 'parentA' ? 'dad' : 'mom');
const label = isCouple(wizard.draft.context.eventType) ? t('parentsOf', { name: name.trim() || parents?.label || '' }) : own;
```

- [ ] **Step 6: `GodparentsForm.tsx`:**

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useState } from 'react';

import { SetupField } from '@/components/feed/setup/SetupFields';
import { FORM_STACK } from '@/components/feed/setup/setupStyles';
import { useInvitationSetupSection } from '@/hooks/useInvitationSetupSection';
import { newSectionId } from '@/lib/invitation/newSection';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';

// The godparents' names: all in one field, or a field for each when the invitation already has several.
export function GodparentsForm({ wizard }: SetupFormProps) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    const tHints = useTranslations('SectionStart.hints');
    const { section, edit } = useInvitationSetupSection(wizard.draft, 'godparents');
    const [firstId] = useState(newSectionId);
    const people = section?.data.godparents.length ? section.data.godparents : [{ id: firstId, name: '' }];
    const change = useCallback(
        (id: string, name: string) =>
            edit(({ data }) => {
                const person = data.godparents.find((item) => item.id === id);
                if (person) person.name = name;
                else data.godparents.push({ id, name });
            }),
        [edit],
    );

    return (
        <div className={FORM_STACK}>
            {people.map(({ id, name }) => (
                <GodparentField key={id} id={id} label={people.length > 1 ? t('name') : tHints('names')} name={name} onChange={change} />
            ))}
        </div>
    );
}

type GodparentFieldProps = { id: string; label: string; name: string; onChange: (id: string, name: string) => void };

function GodparentField({ id, label, name, onChange }: GodparentFieldProps) {
    const change = useCallback((value: string) => onChange(id, value), [id, onChange]);
    return <SetupField label={label} value={name} onChange={change} maxLength={300} />;
}
```

- [ ] **Step 7:** `SETUP_EXTRAS.godparents = { icon: section('godparents'), Form: GodparentsForm }`; in the names hook `godparents: tSections('godparents')`.

- [ ] **Step 8: Form test** in `SetupWizard.test.tsx`, with `baptism()` built like `wedding()` (`eventType: 'BAPTISM'`, `title: 'Alexander'`):

```tsx
it('fills in a baptism\'s parents, godparents and contact', async () => {
    setup({ event: baptism() });
    openExtra('Parents');
    type(screen.getByRole('textbox', { name: 'Dad' }), 'Nikos');
    press('Done');
    await waitFor(() => expect(section('parentsPhoto').data.parentA.name).toBe('Nikos'));
    press('Godparents', 'checkbox');
    type(screen.getByRole('textbox', { name: 'Names' }), 'Eleni and Petros');
    press('Done');
    await waitFor(() => expect(section('godparents').data.godparents[0].name).toBe('Eleni and Petros'));
    press('Contact', 'checkbox');
    type(screen.getByRole('textbox', { name: 'Phone' }), '6900000000');
    press('Done');
    await waitFor(() => expect(section('contact').data.phone).toBe('6900000000'));
});
```

Use the button names the file's own form tests press.

- [ ] **Step 9:** `npx vitest run lib/invitationSetup components/feed/setup` and `npx tsc --noEmit` → clean. Commit "Setup wizard: a baptism's contact, parents and godparents".

---

### Task 3: The graduates step

**Files:** modify `config.ts`, `sectionEdits.ts`, `lib/invitation/sections.ts` (export `GRADUATES_MAX`), `hooks/useInvitationSetupList.ts`, `useInvitationSetupWizard.ts`, `useInvitationSetupNames.ts`, `extras/ListForm.tsx`, `setupSteps.tsx`; create `components/feed/setup/steps/GraduatesStep.tsx`, `hooks/useInvitationSetupGraduatePhoto.ts`; test `sectionEdits.test.ts`, `useInvitationSetupWizard.test.tsx`

- [ ] **Step 1: Failing test** in `sectionEdits.test.ts`:

```ts
it('lists the cover\'s graduates: fills them in, keeps their facts, drops empty ones', () => {
    const cover = { ...newFeedBlock('feedCover'), id: 'cover' };
    const start = { ...defaultFeedLayout({ sections: [] }), sections: [cover] } as InvitationDocument;
    const graduates = (document: InvitationDocument) => listItems(document.sections[0]);
    const typed = produce(produce(start, openNewItem('cover', 'feedCover', 'g1')), setItemField('cover', 'feedCover', 'g1', 'name', 'Μαρία'));
    expect(graduates(typed)).toEqual([{ id: 'g1', name: 'Μαρία', degree: '', university: '' }]);
    const two = produce(typed, openNewItem('cover', 'feedCover', 'g2'));
    expect(graduates(two)).toHaveLength(2);
    expect(graduates(produce(two, dropEmptyItems('cover', 'feedCover')))).toHaveLength(1);
    const none = produce(typed, removeItem('cover', 'feedCover', 'g1'));
    expect(none.sections[0].data).not.toHaveProperty('graduates');
    expect(listItemFilled('feedCover', { id: 'g', name: '', degree: '', university: '', facts: ['x'] })).toBe(true);
});
```

- [ ] **Step 2: `sectionEdits.ts`, Lists:**

```ts
export type SetupListType = 'faq' | 'accommodation' | 'feedCover';
export type SetupListItem = SectionOf<'faq' | 'accommodation'>['data']['items'][number] | Graduate;

const EMPTY_ITEMS: Record<SetupListType, (id: string) => SetupListItem> = {
    faq: (id) => ({ id, question: '', answer: '' }),
    accommodation: (id) => ({ id, name: '', address: '', phone: '', email: '', website: '', mapUrl: '' }),
    feedCover: (id) => ({ id, name: '', degree: '', university: '' }),
};

export const LIST_MAX: Record<SetupListType, number> = { faq: 50, accommodation: 30, feedCover: GRADUATES_MAX };

export const LIST_FIELDS = {
    faq: ['question', 'answer'],
    accommodation: ['name', 'address'],
    feedCover: ['name', 'degree'],
} as const satisfies Record<SetupListType, readonly [string, string]>;

// A section's list: the questions, the places to stay, or the graduates on the cover.
export function listItems(section: InvitationSection | null | undefined): readonly SetupListItem[] {
    if (section?.type === 'feedCover') return section.data.graduates ?? [];
    return section?.type === 'faq' || section?.type === 'accommodation' ? section.data.items : [];
}
```

`listItemFilled` starts with:

```ts
if (type === 'feedCover') {
    const graduate = item as Graduate;
    return graduateHasContent(graduate) || Boolean(graduate.facts?.some((fact) => fact.trim()));
}
```

`editItems` writes through one place, and a cover left without graduates loses the list, as before the first one:

```ts
function editItems(sectionId: string, type: SetupListType, change: (items: SetupListItem[]) => SetupListItem[]): LayoutRecipe {
    return editSection(sectionId, type, (section) => {
        const target = section as unknown as InvitationSection;
        const next = change([...listItems(target)]);
        if (target.type !== 'feedCover') (target.data as { items: SetupListItem[] }).items = next;
        else if (next.length > 0) target.data.graduates = next as Graduate[];
        else delete target.data.graduates;
    });
}
```

In `dropEmptyItems`, `section.data.items` becomes `listItems(section as InvitationSection)`.

- [ ] **Step 3: `useInvitationSetupList.ts`.** The three `?.data.items` reads become `listItems(extraFormSection(…, type))`. Take the first line of `change` out, so a photo can start a row too, and return `ensure`:

```ts
// The first row reaches the invitation once something goes in it.
const ensure = useCallback(
    (id: string) => {
        const { sync, document: now } = store.getState();
        if (!listItems(extraFormSection(now, type)).some((item) => item.id === id)) sync(openNewItem(sectionId, type, id));
    },
    [sectionId, store, type],
);
```

- [ ] **Step 4: `ListForm.tsx`.** Export `ListForm` and add three optional props, passed on to the rows:

```ts
// What goes under a row's fields. ensure: puts the row in the invitation before something is added to it.
extra?: (id: string, ensure: (id: string) => void) => ReactNode;
// The second field is one line, not a text box.
oneLine?: boolean;
// No other row opens and none is added while a photo uploads: an empty row would be dropped with its photo.
locked?: boolean;
```

`OpenRow` draws `SetupField` instead of `SetupArea` when `oneLine`, then `extra?.(row.id, list.ensure)` in the same box. `FoldedRow`, the add button and the bin get `disabled={locked}`.

- [ ] **Step 5: `useInvitationSetupGraduatePhoto.ts`:**

```ts
'use client';

import { useCallback } from 'react';
import { useStore } from 'zustand';

import type { InvitationSetupWizard } from '@/hooks/useInvitationSetupWizard';
import { graduatePhotoSlot } from '@/lib/feedGraduates';
import { photoSlotKey } from '@/lib/invitation/photoSlots';
import { extraFormSection } from '@/lib/invitationSetup/extras';

// One graduate's photo on the cover.
export function useInvitationSetupGraduatePhoto({ draft, photos }: InvitationSetupWizard, id: string, ensure: (id: string) => void) {
    const cover = extraFormSection(draft.document, 'feedCover');
    const coverId = cover?.id ?? '';
    const key = photoSlotKey(graduatePhotoSlot(coverId, id));
    const uploading = useStore(photos.uploads, (state) => key in state.uploads);
    const pick = useCallback(
        (file: File) => {
            ensure(id);
            void photos.upload(graduatePhotoSlot(coverId, id), file);
        },
        [coverId, ensure, id, photos],
    );

    return {
        hasPhoto: Boolean(cover?.data.graduates?.find((graduate) => graduate.id === id)?.photo),
        uploading,
        problem: photos.issue?.key === key ? photos.issue.problem : null,
        pick,
    };
}
```

- [ ] **Step 6: `GraduatesStep.tsx`:**

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { ListForm } from '@/components/feed/setup/extras/ListForm';
import { SetupPhotoButton } from '@/components/feed/setup/SetupPhotoButton';
import { useInvitationSetupGraduatePhoto } from '@/hooks/useInvitationSetupGraduatePhoto';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';

// The graduates at the top of the invitation, in the photo's place.
export function GraduatesStep({ wizard }: SetupFormProps) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    const photo = useCallback(
        (id: string, ensure: (id: string) => void) => <GraduatePhoto wizard={wizard} id={id} ensure={ensure} />,
        [wizard],
    );
    return (
        <ListForm wizard={wizard} type="feedCover" first={t('name')} second={t('degree')} add={t('addGraduate')} oneLine locked={wizard.uploading} extra={photo} />
    );
}

function GraduatePhoto({ wizard, id, ensure }: SetupFormProps & { id: string; ensure: (id: string) => void }) {
    const t = useTranslations('InvitationEditor.photos');
    const tVendors = useTranslations('Vendors.profile');
    const photo = useInvitationSetupGraduatePhoto(wizard, id, ensure);
    const text = photo.uploading ? t('uploading') : photo.hasPhoto ? t('change') : tVendors('bannerChoose');
    return <SetupPhotoButton text={text} plain={photo.hasPhoto} problem={photo.problem && t(`errors.${photo.problem}`)} disabled={photo.uploading} onPick={photo.pick} />;
}
```

- [ ] **Step 7: Wire it.**
  - `config.ts`: `'graduates'` in `SetupStepId`; `GRADUATION = { ...BIRTHDAY, steps: ['names', 'place', 'graduates', 'text', 'extras'] }`.
  - `setupSteps.tsx`: `graduates: { icon: '/icons/sections/graduates.svg', Step: GraduatesStep }`.
  - `useInvitationSetupWizard.ts`: in `dropEmptyRows`, `const type = form ? (form in LISTS ? LISTS[form as keyof typeof LISTS] : null) : step === 'graduates' ? 'feedCover' : null;` (add `step` to its deps). `next` calls `dropEmptyRows()` before `save`, and `back` before `go(index - 1)`. The save map gets `graduates: saves.saveText`, which saves the invitation.
  - Names hook: the step's title is `tSections('graduates')`.
  - `stage.ts` needs nothing: a step without sections of its own already draws the cover. Nor does Skip, which puts the whole invitation back.

- [ ] **Step 8: Wizard test** in `useInvitationSetupWizard.test.tsx`:

```ts
it('saves a graduation\'s graduates on the cover, without the empty row', async () => {
    const { wizard, next, skipTo } = setup({ event: wedding({ eventType: 'GRADUATION', title: 'Graduation' }), sessions: [main, party] });
    skipTo(1);
    await next();
    expect(mocks.del).not.toHaveBeenCalled();
    expect(wizard().step).toBe('graduates');
    const cover = wizard().draft.document.sections.find((section) => section.type === 'feedCover')!;
    act(() => {
        const { sync } = wizard().draft.store.getState();
        sync(openNewItem(cover.id, 'feedCover', 'g1'));
        sync(setItemField(cover.id, 'feedCover', 'g1', 'name', 'Maria'));
        sync(openNewItem(cover.id, 'feedCover', 'g2'));
    });
    await next();
    expect(sentLayouts()[0].document.sections.find((section) => section.type === 'feedCover')).toMatchObject({ data: { graduates: [{ id: 'g1', name: 'Maria' }] } });
    expect(wizard().step).toBe('text');
});
```

- [ ] **Step 9:** `npx vitest run lib/invitationSetup hooks/useInvitationSetup components/feed/setup lib/invitation` and `npx tsc --noEmit` → clean. Commit "Setup wizard: a graduation's graduates".

---

### Task 4: Words, icons and the place step

**Files:** modify `messages/el.json`, `messages/en.json`, `hooks/useInvitationSetupNames.ts`, `useInvitationSetupPicture.ts`, `setupSteps.tsx`, `SetupWizard.tsx`, `steps/ExtrasStep.tsx`, `steps/NamesStep.tsx`, `steps/PlaceStep.tsx`; test `SetupWizard.test.tsx`

- [ ] **Step 1: Messages**, in `InvitationSetup` (approved 2026-12-22):

```json
"baptism": { "names": "Το όνομα του μωρού", "photo": "Η φωτογραφία του μωρού" },
"graduatesLine": "Μπαίνουν στην κορυφή της πρόσκλησης."
```
```json
"baptism": { "names": "Your baby's name", "photo": "Your baby's photo" },
"graduatesLine": "They go at the top of the invitation."
```

- [ ] **Step 2: `useInvitationSetupNames(eventType: string)`.** Its callers pass `wizard.draft.context.eventType`; the picture hook uses `place` too.

```ts
const tEvent = useTranslations('CreateEventPage');
const tCeremony = useTranslations('ManagePage.sessionManagement.ceremony');
const tIcons = useTranslations('InvitationEditor.sectionSettings.programIcons');

const names: Record<string, string> = {
    WEDDING: t('steps.names'),
    BAPTISM: t('baptism.names'),
    BIRTHDAY: tEvent('fieldLabels.BIRTHDAY.title'),
    GRADUATION: tEvent('fieldLabels.GRADUATION.title'),
};
const places: Record<string, string> = {
    WEDDING: tCeremony('title'),
    BAPTISM: tIcons('church'),
    GRADUATION: tEvent('fieldLabels.GRADUATION.locationName'),
};
const steps: Record<SetupStepId, string> = {
    names: names[eventType] ?? tEvent('fields.title'),
    place: t('steps.place'),
    photo: eventType === 'BAPTISM' ? t('baptism.photo') : t('steps.photo'),
    graduates: tSections('graduates'),
    text: t('steps.text'),
    extras: t('steps.extras'),
};
const lines: Partial<Record<SetupStepId, string>> = { photo: t('photoLine'), graduates: t('graduatesLine'), extras: tWizard('line') };

return { step: (id: SetupStepId) => steps[id], extra: (id: SetupExtraId) => extras[id], line: (id: SetupStepId) => lines[id] ?? null, place: places[eventType] ?? tEvent('fields.locationName') };
```

In `useInvitationSetupPicture`, `ceremonyTitle` becomes this hook's `place`.

- [ ] **Step 3: Icons** in `setupSteps.tsx`; `SetupWizard` calls `stepIcon(step, input.event.eventType)`:

```ts
// The first step's picture says what is being named.
const NAMES_ICONS: Record<string, string> = {
    BAPTISM: '/icons/sections/baby.svg',
    BIRTHDAY: '/icons/balloon.svg',
    BABY_SHOWER: '/icons/sections/baby.svg',
    GENDER_REVEAL: '/icons/sections/feedHeOrShe.svg',
    GRADUATION: '/icons/sections/graduates.svg',
};

export function stepIcon(step: SetupStepId, eventType: string): string {
    return (step === 'names' && NAMES_ICONS[eventType]) || SETUP_STEPS[step].icon;
}
```

- [ ] **Step 4: `NamesStep`.** One field when `!isCouple(eventType)`, returned before the two-field grid:

```tsx
if (!isCouple(wizard.draft.context.eventType)) return <SetupField label={t('name')} value={first} onChange={setFirst} maxLength={TITLE_MAX} />;
```

`TITLE_MAX` is 255, the title's limit (`lib/invitation/invitationEvent.ts`): export it from there and import it.

- [ ] **Step 5: `PlaceStep`.** The place's label and icon alt are `names.place`. Its icon is `/icons/church.svg` when `config.receptionTime`, else `/icons/sections/locations.svg`. The Reception block renders only when `config.receptionTime`.

- [ ] **Step 6: Test** in `SetupWizard.test.tsx`:

```tsx
it('asks a graduation for one name and one place, then the graduates', async () => {
    setup({ event: { ...wedding(), eventType: 'GRADUATION', title: 'Our graduation' } });
    expect(screen.getByRole('heading', { name: 'Event name' })).toBeTruthy();
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveProperty('value', 'Our graduation');
    skip(1);
    expect(screen.getByRole('textbox', { name: 'Ceremony location' })).toBeTruthy();
    expect(screen.queryByRole('checkbox', { name: 'There is a reception afterwards' })).toBeNull();
    skip(1);
    expect(screen.getByRole('heading', { name: 'Graduates' })).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Degree' })).toBeTruthy();
});
```

- [ ] **Step 7:** `npx vitest run components/feed/setup hooks/useInvitationSetup` and `npx tsc --noEmit` → clean. Commit "Setup wizard: words and icons for each event type".

---

### Task 5: Stories and checks

**Files:** create `components/feed/setup/SetupEventTypes.stories.tsx`; modify `.storybook/invitationSetup.tsx` (`mockSetup` takes the ready texts as an optional last argument)

- [ ] **Step 1: Stories**, on the pattern of `InvitationSetup.stories.tsx`, each with its approved ready texts and sample title from the spec's previews: Baptism names, place with a reception, photo, text, extras, parents, godparents and contact; Birthday, Baby shower and Gender reveal names and extras; Graduation place and the graduates step with 1, 4 and 10 graduates. A graduate's photo is an existing story photo inside the tile, never a page background.
- [ ] **Step 2: Look** at every story on phone and desktop, in Greek and English, beside the approved previews. Check that a tall picture scrolls.
- [ ] **Step 3: Checks, in one call, at the same time:** `npx tsc --noEmit`, `npx eslint .`, `npx vitest run`. Then `npx next build`.
- [ ] **Step 4: By hand, signed in** (skill `checking-signed-in-ui-locally`): a baptism and a graduation from first opening to the finished invitation. On the graduation, the dinner is still in the schedule afterwards.
- [ ] **Step 5:** Commit the stories. Push and open the PR into `staging` only on the owner's yes.

## Not code

The 15 approved ready texts (Greek and English, in the spec) must be entered in admin on staging and production. Until then step 4 offers only "Write your own".
