import { cleanup, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { InvitationSection } from '@/components/saveMyDate/invitation/InvitationSection';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { EventPlace } from '@/lib/invitation/eventPlaces';
import { INVITATION_LABELS } from '@/lib/invitation/labels';
import { createSection } from '@/lib/invitation/newSection';
import { buildRenderContext, type RenderContext } from '@/lib/invitation/render';
import { SAMPLE_DOCUMENT, SAMPLE_THEME } from '@/lib/invitation/samples';
import en from '@/messages/en.json';

// next/font only works when Next compiles the file.
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));

afterEach(cleanup);

// A new section starts empty (KAN-294); this one has its ceremony filled in.
const created = createSection('locations', 'WEDDING');
const section = created.type === 'locations' ? { ...created, data: { ...created.data, ceremony: 'Holy Trinity' } } : created;
const document: InvitationDocument = { ...SAMPLE_DOCUMENT, sections: [section] };
const labels = INVITATION_LABELS.en;
const places: EventPlace[] = [
    { key: 'a', sessions: ['Ceremony'], name: 'St. Nicholas', address: 'Pine 1, Athens', mapUrl: 'https://maps.example/church', source: 'schedule' },
    { key: 'b', sessions: ['Reception', 'Party'], name: 'Villa Rosa', address: '', mapUrl: 'https://maps.example/villa', source: 'schedule' },
];

function draw(ctx: RenderContext) {
    return render(
        <NextIntlClientProvider locale="en" messages={en}>
            <InvitationSection section={section} index={0} ctx={ctx} />
        </NextIntlClientProvider>,
    ).container;
}

const base = { ...buildRenderContext(document, SAMPLE_THEME, () => undefined), labels };

describe('Places on the feed (KAN-293)', () => {
    it('lists each place with its sessions, its address and a map button, never what the section holds', () => {
        const container = draw({ ...base, eventDetails: { iso: null, places } });
        const items = container.querySelectorAll('.location-item');
        expect(items).toHaveLength(2);
        expect(within(items[0] as HTMLElement).getByText('Ceremony')).toBeTruthy();
        expect(within(items[0] as HTMLElement).getByRole('heading', { name: 'St. Nicholas' })).toBeTruthy();
        expect(within(items[0] as HTMLElement).getByText('Pine 1, Athens')).toBeTruthy();
        expect(within(items[1] as HTMLElement).getByText('Reception · Party')).toBeTruthy();
        expect(screen.getAllByRole('link', { name: labels.map }).map((link) => link.getAttribute('href'))).toEqual([
            'https://maps.example/church',
            'https://maps.example/villa',
        ]);
        if (section.type === 'locations' && section.data.ceremony) expect(screen.queryByText(section.data.ceremony)).toBeNull();
    });

    it('hands each map button to the editor tool with the place source', () => {
        const linkButton: NonNullable<RenderContext['canvasTools']>['linkButton'] = (target, className) => (
            <button type="button" className={className} data-source={target.kind === 'eventPlace' ? target.source : ''}>
                {target.label}
            </button>
        );
        const container = draw({ ...base, canvasTools: { linkButton }, eventDetails: { iso: null, places } });
        const buttons = [...container.querySelectorAll('button[data-source]')];
        expect(buttons.map((button) => button.getAttribute('data-source'))).toEqual(['schedule', 'schedule']);
        expect(screen.queryAllByRole('link', { name: labels.map })).toHaveLength(0);
    });

    it("draws the theme's picture for each place that has one, named after the place", () => {
        const icon = { image: { mediaId: 'church-art' }, scale: 1, animation: 'none' as const };
        const theme = { ...SAMPLE_THEME, art: { ...SAMPLE_THEME.art, ceremonyIcon: icon, receptionIcon: undefined } };
        const withArt: EventPlace[] = [
            { ...places[0], art: 'ceremony' },
            { ...places[1], art: 'reception' },
        ];
        const ctx = { ...base, theme, media: (id: string) => `https://media.test/${id}`, eventDetails: { iso: null, places: withArt } };
        const items = draw(ctx).querySelectorAll('.location-item');
        expect(within(items[0] as HTMLElement).getByRole('img', { name: 'St. Nicholas' }).getAttribute('src')).toBe('https://media.test/church-art');
        expect(within(items[1] as HTMLElement).queryByRole('img')).toBeNull();
    });

    it('draws no picture for a place without one', () => {
        const icon = { image: { mediaId: 'church-art' }, scale: 1, animation: 'none' as const };
        const ctx = { ...base, theme: { ...SAMPLE_THEME, art: { ...SAMPLE_THEME.art, ceremonyIcon: icon } }, media: () => 'https://media.test/x', eventDetails: { iso: null, places } };
        expect(draw(ctx).querySelector('.location-item img')).toBeNull();
    });

    it('takes the whole width with one place', () => {
        const grid = draw({ ...base, eventDetails: { iso: null, places: places.slice(0, 1) } }).querySelector('.location-grid') as HTMLElement;
        expect(grid.style.gridTemplateColumns).toBe('minmax(0, 1fr)');
    });

    it("keeps the Save my date page's own places", () => {
        const container = draw(base);
        expect(container.querySelector('.location-item-church')).not.toBeNull();
    });
});

describe("Places on a new event's invitation", () => {
    const themed = { ...base, themeLook: { autoSlots: new Map(), slotText: {} } } as RenderContext;
    const venue: EventPlace = { ...places[0], sessions: ['Ceremony', 'Reception'], art: 'ceremony' };
    const note = en.SectionStart.hints.receptionNote;

    it("names each place without its sessions, as the original", () => {
        draw({ ...themed, eventDetails: { iso: null, places: [{ ...places[0], art: 'ceremony' }, { ...places[1], art: 'reception' }] } });
        expect(screen.queryByText('Ceremony')).toBeNull();
        expect(screen.getByRole('heading', { name: 'Villa Rosa' })).toBeTruthy();
        expect(screen.queryByText(note)).toBeNull();
    });

    it("keeps the sessions where the picture doesn't say what is held there (KAN-346)", () => {
        draw({ ...themed, eventDetails: { iso: null, places: [{ ...places[0], art: 'ceremony', namesSessions: true }] } });
        expect(screen.getByText('Ceremony')).toBeTruthy();
    });

    it('says the reception follows at a shared venue', () => {
        draw({ ...themed, eventDetails: { iso: null, places: [{ ...venue, withReception: true }] } });
        expect(screen.getByText(note)).toBeTruthy();
    });

    it('stays as it was on an older event', () => {
        draw({ ...base, eventDetails: { iso: null, places: [{ ...venue, withReception: true }] } });
        expect(screen.getByText('Ceremony · Reception')).toBeTruthy();
        expect(screen.queryByText(note)).toBeNull();
    });
});
