import { cleanup, render } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { InvitationRenderer } from '@/components/saveMyDate/invitation/InvitationRenderer';
import { sectionCopy, sectionHinter } from '@/lib/invitation/__fixtures__/sectionStart';
import { createSection, type NewSectionType } from '@/lib/invitation/newSection';
import { SAMPLE_DOCUMENT, SAMPLE_THEME } from '@/lib/invitation/samples';
import type { SectionHinter } from '@/lib/invitation/sectionHints';
import type { InvitationSection } from '@/lib/invitation/sections';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

// next/font only works when Next compiles the file.
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));

vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect() {}
});

afterEach(cleanup);

const noMedia = () => undefined;

// A host's picture of the section has hints (the Add list); a guest's page never does.
function draw(section: InvitationSection, hint?: SectionHinter) {
    return render(
        <NextIntlClientProvider locale="en" messages={en} timeZone="Europe/Athens">
            <InvitationRenderer document={{ ...SAMPLE_DOCUMENT, sections: [section] }} theme={SAMPLE_THEME} media={noMedia} hint={hint} />
        </NextIntlClientProvider>,
    ).container;
}

const make = (type: NewSectionType, eventType: string, locale: 'el' | 'en' = 'en') => createSection(type, eventType, undefined, sectionCopy(locale));
const shown = (container: HTMLElement, id: string) => container.querySelector(`[data-section-id="${id}"]`);
const hints = (container: HTMLElement) => Array.from(container.querySelectorAll('.smd-text-hint'), (hint) => hint.textContent);

describe('Hints in new sections (KAN-294)', () => {
    it("shows the host the invitation's wording for a wedding, and guests nothing", () => {
        const section = make('invitation', 'WEDDING');
        expect(hints(draw(section, sectionHinter('en', 'WEDDING')))).toContain(en.SectionStart.hints.invitationWedding);
        cleanup();
        expect(shown(draw(section), section.id)).toBeNull();
    });

    it('words the hints in the host language and for the event type', () => {
        const section = make('invitation', 'BAPTISM', 'el');
        expect(hints(draw(section, sectionHinter('el', 'BAPTISM')))).toContain(el.SectionStart.hints.invitationBaptism);
    });

    it("shows the host the schedule's sample rows as hints, with its real title", () => {
        const section = make('program', 'WEDDING');
        const container = draw(section, sectionHinter('en', 'WEDDING'));
        expect(container).toHaveTextContent(en.SectionStart.text.programWedding);
        expect(hints(container)).toEqual(expect.arrayContaining(['16:30', en.SectionStart.hints.program.weddingCeremony, '20:00']));
    });

    it("shows guests only the schedule's filled rows, with no hint", () => {
        const section = make('program', 'WEDDING');
        if (section.type !== 'program') throw new Error('expected a program');
        const [first, ...rest] = section.data.items;
        const filled = { ...section, data: { ...section.data, items: [{ ...first, time: '17:00', label: 'Ceremony at the chapel' }, ...rest] } };
        const container = draw(filled);
        expect(container).toHaveTextContent('Ceremony at the chapel');
        expect(container.querySelectorAll('.smd-text-hint')).toHaveLength(0);
        expect(container).not.toHaveTextContent(en.SectionStart.hints.program.reception);
    });

    it("shows the host the contact's phone hint until a way to reach them is filled in", () => {
        const section = make('contact', 'BAPTISM');
        expect(hints(draw(section, sectionHinter('en', 'BAPTISM')))).toContain(en.SectionStart.hints.phone);
        cleanup();
        expect(shown(draw(section), section.id)).toBeNull();
        cleanup();
        const reachable = { ...section, data: { ...section.data, phone: '6912345678' } } as InvitationSection;
        expect(hints(draw(reachable, sectionHinter('en', 'BAPTISM')))).toEqual([]);
    });
});
