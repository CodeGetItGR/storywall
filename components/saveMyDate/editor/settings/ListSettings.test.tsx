import { act, cleanup, fireEvent, render, renderHook, screen, within } from '@testing-library/react';
import { produce } from 'immer';
import { NextIntlClientProvider } from 'next-intl';
import { type ReactNode, useCallback, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CoverGraduatesSettings } from '@/components/saveMyDate/editor/settings/CoverGraduatesSettings';
import { FaqItemsSettings } from '@/components/saveMyDate/editor/settings/FaqItemsSettings';
import { GraduatesSettings } from '@/components/saveMyDate/editor/settings/GraduatesSettings';
import { PeopleSettings } from '@/components/saveMyDate/editor/settings/PeopleSettings';
import { StaysSettings } from '@/components/saveMyDate/editor/settings/StaysSettings';
import type { PeopleSection } from '@/hooks/usePeopleSettings';
import type { SectionOf, SettingsScope } from '@/hooks/useSectionSettingsPanel';
import { LIST_DRAG_MESSAGES, useSortableDrag } from '@/hooks/useSortableDrag';
import type { InvitationDocument } from '@/lib/invitation/document';
import { draftImageUploader } from '@/lib/invitation/editorUploads';
import { SAMPLE_DOCUMENT, SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import type { Graduate, InvitationSection } from '@/lib/invitation/sections';
import type { DocumentRecipe } from '@/lib/invitation/sectionSettings';
import en from '@/messages/en.json';

const copy = en.InvitationEditor.sectionSettings;
let latest: InvitationDocument;

// One section's settings over a live copy of it: each edit redraws them, as in the editor.
function Harness({ initial, children }: { initial: InvitationDocument; children: (scope: SettingsScope) => ReactNode }) {
    const [document, setDocument] = useState(initial);
    const edit = useCallback(
        (recipe: DocumentRecipe) =>
            setDocument((current) => {
                latest = produce(current, recipe);
                return latest;
            }),
        [],
    );
    const scope: SettingsScope = {
        section: document.sections[0],
        edit,
        mode: 'host',
        isAdmin: false,
        theme: SAMPLE_THEME,
        media: (id) => `/media/${id}.jpg`,
        fonts: [],
        uploadImage: draftImageUploader('draft-1'),
        addUploaded: vi.fn(),
        event: null,
        eventSamples: null,
        eventFieldLinks: null,
    };
    return children(scope);
}

function renderSettings(initial: InvitationSection, children: (scope: SettingsScope) => ReactNode) {
    latest = { ...SAMPLE_DOCUMENT, sections: [initial] };
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <Harness initial={latest}>{children}</Harness>
        </NextIntlClientProvider>,
    );
}

const items = () => latest.sections[0].data as Record<string, unknown>;

function type(label: string, value: string) {
    const field = screen.getByLabelText(label);
    fireEvent.change(field, { target: { value } });
    fireEvent.blur(field);
}

afterEach(cleanup);

describe('FaqItemsSettings', () => {
    const faq = () => renderSettings(SAMPLE_SECTIONS.faq, (scope) => <FaqItemsSettings scope={scope as SettingsScope<SectionOf<'faq'>>} />);

    it('lists the questions, each with a handle to move it', () => {
        faq();
        expect(screen.getByRole('heading', { name: copy.questions })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Υπάρχει πάρκινγκ;' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: copy.reorder })).toBeInTheDocument();
    });

    it('adds a question, opens it, and keeps what is typed', () => {
        faq();
        fireEvent.click(screen.getByRole('button', { name: copy.addQuestion }));
        const form = screen.getByRole('group', { name: copy.untitled });

        type(copy.question, 'Τι ώρα;');
        type(copy.answer, 'Στις 6.');
        expect(within(form).getByRole('heading', { name: 'Τι ώρα;' })).toBeInTheDocument();
        fireEvent.click(within(form).getByRole('button', { name: copy.done }));

        expect(screen.getByRole('button', { name: 'Τι ώρα;' })).toBeInTheDocument();
        expect(items().items).toEqual([expect.objectContaining({ id: 'q1' }), expect.objectContaining({ question: 'Τι ώρα;', answer: 'Στις 6.' })]);
    });

    it('deletes a question from its own settings', () => {
        faq();
        fireEvent.click(screen.getByRole('button', { name: 'Υπάρχει πάρκινγκ;' }));
        fireEvent.click(screen.getByRole('button', { name: en.InvitationEditor.delete }));
        expect(items().items).toEqual([]);
        expect(screen.getByRole('button', { name: copy.addQuestion })).toBeInTheDocument();
    });
});

describe('PeopleSettings', () => {
    const people = (section: PeopleSection) => renderSettings(section, (scope) => <PeopleSettings scope={scope as SettingsScope<PeopleSection>} />);

    it('names the godparents list and adds a godparent', () => {
        people(SAMPLE_SECTIONS.godparents);
        expect(screen.getByRole('heading', { name: en.InvitationEditor.sectionNames.godparents })).toBeInTheDocument();
        expect(screen.getAllByRole('button', { name: copy.reorder })).toHaveLength(2);

        fireEvent.click(screen.getByRole('button', { name: copy.addGodparent }));
        type(copy.name, 'Μαρία');
        expect(items().godparents).toEqual([expect.objectContaining({ id: 'g1' }), expect.objectContaining({ id: 'g2' }), expect.objectContaining({ name: 'Μαρία' })]);
    });

    it('edits the godparents of the section without photos', () => {
        people(SAMPLE_SECTIONS.parentsSimple);
        fireEvent.click(screen.getByRole('button', { name: 'Γιώργος' }));
        type(copy.name, 'Γιάννης');
        expect(items().godparents).toEqual([{ id: 'g1', name: 'Γιάννης' }]);
    });

    it('adds and deletes a wedding sponsor', () => {
        people(SAMPLE_SECTIONS.weddingSponsors);
        expect(screen.getByRole('heading', { name: en.InvitationEditor.sectionNames.weddingSponsors })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: copy.addSponsor }));
        expect(items().sponsors).toHaveLength(2);
        fireEvent.click(screen.getByRole('button', { name: en.InvitationEditor.delete }));
        expect(items().sponsors).toEqual([{ id: 'k1', name: 'Κώστας' }]);
    });
});

describe('StaysSettings', () => {
    const stays = (section: SectionOf<'accommodation'> = SAMPLE_SECTIONS.accommodation) =>
        renderSettings(section, (scope) => <StaysSettings scope={scope as SettingsScope<SectionOf<'accommodation'>>} />);

    it('edits a place to stay, its details and its links', () => {
        stays();
        fireEvent.click(screen.getByRole('button', { name: 'Ξενοδοχείο' }));
        type(copy.name, 'Βίλα');
        type(copy.address, 'Λίνδος');
        type(copy.contactLinks.phone, '2241000000');
        type(copy.contactLinks.email, 'info@vila.gr');
        expect(items().items).toEqual([expect.objectContaining({ name: 'Βίλα', address: 'Λίνδος', phone: '2241000000', email: 'info@vila.gr' })]);
    });

    it('adds a place to stay to an empty list', () => {
        stays({ ...SAMPLE_SECTIONS.accommodation, data: { ...SAMPLE_SECTIONS.accommodation.data, items: [] } });
        fireEvent.click(screen.getByRole('button', { name: copy.addStay }));
        expect(screen.getByRole('group', { name: copy.untitled })).toBeInTheDocument();
        expect(items().items).toHaveLength(1);
    });
});

describe('useSortableDrag with the list lines', () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
        <NextIntlClientProvider locale="en" messages={en}>
            {children}
        </NextIntlClientProvider>
    );
    const row = (name: string, index?: number) => ({ id: name, data: { current: { name, sortable: index === undefined ? undefined : { index } } } });

    it('names the row being moved and its place', () => {
        const { result } = renderHook(() => useSortableDrag(3, vi.fn(), LIST_DRAG_MESSAGES), { wrapper });
        const { announcements, screenReaderInstructions } = result.current.accessibility;
        expect(screenReaderInstructions.draggable).toBe(copy.listDrag.instructions);
        const active = row('Νονός') as never;

        expect(announcements.onDragStart({ active })).toBe('Picked up Νονός.');
        expect(announcements.onDragOver({ active, over: row('Άλλος', 1) as never })).toBe('Νονός is at place 2 of 3.');
        expect(announcements.onDragEnd({ active, over: row('Άλλος', 2) as never })).toBe('Dropped Νονός at place 3 of 3.');
        expect(announcements.onDragCancel({ active, over: null })).toBe('Νονός is back where it was.');
    });

    it('reorders only when dropped on another row', () => {
        const onReorder = vi.fn();
        const { result } = renderHook(() => useSortableDrag(2, onReorder, LIST_DRAG_MESSAGES), { wrapper });
        act(() => result.current.onDragEnd({ active: { id: 'a' }, over: { id: 'a' } } as never));
        act(() => result.current.onDragEnd({ active: { id: 'a' }, over: { id: 'b' } } as never));
        expect(onReorder).toHaveBeenCalledOnce();
        expect(onReorder).toHaveBeenCalledWith('a', 'b');
    });
});

describe('GraduatesSettings', () => {
    // The section's own list, as before KAN-306 moved it to the cover; the cover's settings take it over later.
    const section = { ...SAMPLE_SECTIONS.graduates, data: { ...SAMPLE_SECTIONS.graduates.data, graduates: SAMPLE_SECTIONS.feedCover.data.graduates } };
    const graduates = () => renderSettings(section, (scope) => <GraduatesSettings scope={scope as SettingsScope<SectionOf<'graduates'>>} />);

    it('lists the graduates by name and adds one with its name, degree and university', () => {
        graduates();
        expect(screen.getByRole('heading', { name: en.InvitationEditor.sectionNames.graduates })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Μαρία' })).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: copy.addGraduate }));
        type(copy.name, 'Ελένη');
        type(copy.degree, 'Πτυχίο Ιατρικής');
        type(copy.university, 'ΕΚΠΑ');
        expect(items().graduates).toEqual([
            expect.objectContaining({ id: 'g1' }),
            expect.objectContaining({ id: 'g2' }),
            expect.objectContaining({ name: 'Ελένη', degree: 'Πτυχίο Ιατρικής', university: 'ΕΚΠΑ' }),
        ]);
    });

    it('shows the five styles, cap selected, and saves the one picked', () => {
        graduates();
        const names = en.InvitationEditor.sectionSettings.graduatesStyles;
        expect(screen.getAllByRole('radio').map((radio) => radio.textContent)).toEqual([names.plain, names.cap, names.stickers, names.polaroids, names.cover]);
        expect(screen.getByRole('radio', { name: names.cap })).toHaveAttribute('aria-checked', 'true');

        fireEvent.click(screen.getByRole('radio', { name: names.polaroids }));
        expect(items().style).toBe('polaroids');
        expect(screen.getByRole('radio', { name: names.polaroids })).toHaveAttribute('aria-checked', 'true');
    });

    it('deletes a graduate with the shared Delete button', () => {
        graduates();
        fireEvent.click(screen.getByRole('button', { name: 'Νίκος' }));
        fireEvent.click(screen.getByRole('button', { name: en.InvitationEditor.delete }));
        expect(items().graduates).toEqual([expect.objectContaining({ id: 'g1' })]);
    });
});

describe('CoverGraduatesSettings', () => {
    const cover = (extra: Partial<SettingsScope> = {}) =>
        renderSettings(SAMPLE_SECTIONS.feedCover, (scope) => (
            <CoverGraduatesSettings scope={{ ...scope, ...extra } as SettingsScope<SectionOf<'feedCover'>>} />
        ));
    const graduates = () => (latest.sections[0].data as { graduates: Graduate[] }).graduates;
    const factField = (number: number) => screen.getByLabelText(`${number}.`);

    it('adds a graduate with a name and three fun facts, and no fourth', () => {
        cover();
        expect(screen.getByRole('heading', { name: en.InvitationEditor.sectionNames.graduates })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: copy.addGraduate }));
        type(copy.name, 'Ελένη');
        expect(screen.getByRole('heading', { name: copy.funFacts })).toBeInTheDocument();

        for (const number of [1, 2, 3]) {
            fireEvent.click(screen.getByRole('button', { name: copy.addFunFact }));
            type(`${number}.`, `Fact ${number}`);
        }
        expect(screen.queryByRole('button', { name: copy.addFunFact })).toBeNull();
        expect(graduates()[2]).toMatchObject({ name: 'Ελένη', facts: ['Fact 1', 'Fact 2', 'Fact 3'] });
    });

    it('changes one fun fact and removes another, the ones after it moving up', () => {
        cover();
        fireEvent.click(screen.getByRole('button', { name: 'Νίκος' }));
        for (const number of [1, 2, 3]) {
            fireEvent.click(screen.getByRole('button', { name: copy.addFunFact }));
            type(`${number}.`, `Fact ${number}`);
        }
        type('2.', 'Changed');
        expect(graduates()[1].facts).toEqual(['Fact 1', 'Changed', 'Fact 3']);

        fireEvent.click(screen.getAllByRole('button', { name: copy.remove })[0]);
        expect(graduates()[1].facts).toEqual(['Changed', 'Fact 3']);
        expect(factField(1)).toHaveValue('Changed');
        expect(factField(2)).toHaveValue('Fact 3');
        expect(screen.queryByLabelText('3.')).toBeNull();
        expect(screen.getByRole('button', { name: copy.addFunFact })).toBeInTheDocument();
    });

    it('opens the graduate the top just added', () => {
        cover({ openItemId: 'g2' });
        expect(screen.getByRole('group', { name: 'Νίκος' })).toBeInTheDocument();
        expect(screen.getByLabelText(copy.name)).toHaveValue('Νίκος');
    });
});
