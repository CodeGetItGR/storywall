import { describe, expect, it, vi } from 'vitest';

import { planStarterEvent } from '@/lib/createEventSaveMyDateTheme';
import { datetimeLocalValueToIso } from '@/lib/datetime';
import { saveDraftFeedTheme } from '@/lib/draftFeedTheme';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { starterSections } from '@/lib/feedStarterSections';
import { THEME_PUBLIC_DTO } from '@/lib/invitation/__fixtures__/themePublicDto';
import { invitationEventDataFromDetail } from '@/lib/invitation/eventData';
import { eventPlaces } from '@/lib/invitation/eventPlaces';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import { readThemePreview } from '@/lib/invitation/themePreview';
import { WIZARD_PREVIEW_EVENT_ID, wizardPreviewEvent, type WizardPreviewInput,wizardPreviewLayout } from '@/lib/wizardThemePreview';

const labels = { ceremony: 'Ceremony', reception: 'Reception' };
const empty: WizardPreviewInput = { eventType: 'WEDDING', title: '', startAt: '', timezone: '', locationName: '', locationAddress: '', labels, themeDocument: null };

describe('wizardPreviewEvent', () => {
    it("uses the host's title, start and place", () => {
        const event = wizardPreviewEvent({
            ...empty,
            title: 'Μαρία & Γιάννης',
            startAt: '2027-06-05T18:00',
            timezone: 'Europe/Athens',
            locationName: 'Άγιος Δημήτριος',
            locationAddress: 'Θεσσαλονίκη',
        });
        expect(event.id).toBe(WIZARD_PREVIEW_EVENT_ID);
        expect(event.title).toBe('Μαρία & Γιάννης');
        expect(event.location.name).toBe('Άγιος Δημήτριος');
        expect(event.schedule.timezone).toBe('Europe/Athens');
        expect(event.sessions?.map((session) => session.title)).toEqual(['Ceremony', 'Reception']);
    });

    it("turns the typed start into an instant the way the wizard does", () => {
        const event = wizardPreviewEvent({ ...empty, startAt: '2027-06-05T18:00', timezone: 'Europe/Athens' });
        expect(event.schedule.startAt).toBe(datetimeLocalValueToIso('2027-06-05T18:00'));
    });

    it('starts the reception 3 hours after the ceremony', () => {
        const [ceremony, reception] = wizardPreviewEvent({ ...empty, startAt: '2027-06-05T18:00' }).sessions ?? [];
        expect(Date.parse(reception!.startAt!) - Date.parse(ceremony!.startAt!)).toBe(3 * 60 * 60 * 1000);
    });

    it('fills in the samples where nothing was typed', () => {
        const event = wizardPreviewEvent(empty);
        const { partnerAName, partnerBName } = SAMPLE_SECTIONS.coupleNames.data;
        expect(event.title).toBe(`${partnerAName} & ${partnerBName}`);
        expect(event.location.name).toBe(SAMPLE_SECTIONS.locations.data.ceremony);
        expect(event.schedule.startAt).toBeTruthy();
    });

    it("takes the title from the theme's own names when none was typed", () => {
        const themeDocument = readThemePreview(THEME_PUBLIC_DTO).document;
        const top = themeDocument.sections.find((section) => section.type === 'top');
        const names = (top?.elements ?? []).flatMap((element) => (element.kind === 'text' && element.role === 'title' && element.text.trim() ? [element.text.trim()] : []));
        const event = wizardPreviewEvent({ ...empty, themeDocument });
        if (names.length === 1 || names.length === 2) expect(event.title).toBe(names.join(' & '));
        else expect(event.title).toBeTruthy();
    });

    it('gives Places a ceremony and a reception with their pictures', () => {
        const event = wizardPreviewEvent(empty);
        expect(eventPlaces(invitationEventDataFromDetail(event)).map((place) => place.art)).toEqual(['ceremony', 'reception']);
    });
});

describe('wizardPreviewLayout', () => {
    it('puts the theme on the layout, with its slug', () => {
        const layout = wizardPreviewLayout(THEME_PUBLIC_DTO);
        expect(layout.themeSlug).toBe(THEME_PUBLIC_DTO.slug);
        expect(layout.document.themeId).not.toBe('wall');
    });

    it('shows the layout the new event will be saved with', async () => {
        const event = { id: 'e1', eventType: 'WEDDING' as const, createdAt: '2026-12-19T10:00:00Z' };
        const moduleKeys = ['save_my_date'];
        const sectionCopy = (key: string) => key;
        const save = vi.fn().mockResolvedValue({ revision: 1 });
        await saveDraftFeedTheme({
            event,
            moduleKeys,
            slug: THEME_PUBLIC_DTO.slug,
            io: { fetchLayout: vi.fn().mockResolvedValue(null), loadTheme: vi.fn().mockResolvedValue(THEME_PUBLIC_DTO), save, sectionCopy },
        });
        const start = defaultFeedLayout({ sections: starterSections(planStarterEvent(event, moduleKeys), sectionCopy) });
        expect(wizardPreviewLayout(THEME_PUBLIC_DTO, start).document).toEqual(save.mock.calls[0][0].document);
    });
});
