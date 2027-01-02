import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { storyMedia, storyUser } from '@/.storybook/fixtures';
import { settle, stubBrowser, stubServer, TestApp } from '@/components/feed/edit/feedEditTopTestKit';
import { SetupWizard } from '@/components/feed/setup/SetupWizard';
import type { EventDetailResponseDto, EventPatchDto } from '@/lib/api/types';
import { testEventWriter } from '@/lib/eventWriter.testUtils';
import { readFeedLayout } from '@/lib/feedLayout';
import { starterSections } from '@/lib/feedStarterSections';
import { sectionCopy } from '@/lib/invitation/__fixtures__/sectionStart';
import { EMPTY_TRIAL_DETAILS } from '@/lib/invitationTrial/details';
import { standInEvent, TRIAL_EVENT_ID } from '@/lib/invitationTrial/standInEvent';

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
    usePathname: () => '/',
    useSearchParams: () => new URLSearchParams(),
    useParams: () => ({}),
}));
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));

const PUBLIC = /^GET \/api\/(invitation-themes(\/[\w-]+)?|invitation-fonts\/files|invitation-texts|invitation-typography-presets)(\?|$)/;
const ANSWERS = {
    '/api/invitation-themes': [],
    '/api/invitation-fonts/files': [],
    '/api/invitation-texts': [],
    '/api/invitation-typography-presets': [],
};

const event = standInEvent({
    eventType: 'WEDDING',
    details: EMPTY_TRIAL_DETAILS,
    coverUrl: null,
    modules: ['save_my_date', 'schedule', 'rsvp', 'wishlist', 'wishbook', 'gallery', 'quiz_polls'],
    createdAt: '2026-12-31T10:00:00Z',
    mainSessionTitle: 'Ceremony',
});

const press = async (name: string) => {
    fireEvent.click(screen.getByRole('button', { name }));
    await settle();
};

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

// The mock server refuses anything it doesn't know, and every request is listed.
describe.each([
    ['signed out', null],
    ['signed in', storyUser],
])('the setup guide of a design with no event, %s', (_, user) => {
    it('goes from the first step to the end, every form open once, and asks for public things only', async () => {
        stubBrowser();
        const server = stubServer(ANSWERS);
        let now: EventDetailResponseDto = event;
        const writer = testEventWriter({
            saveEvent: vi.fn(async ({ title }: EventPatchDto) => (now = { ...now, title: title ?? now.title })),
            uploadCover: vi.fn().mockResolvedValue(storyMedia('m-1')),
        });
        render(
            <TestApp app={{ event: null, member: null, user }}>
                <SetupWizard
                    event={event}
                    layout={readFeedLayout(null, event.theme, { promptText: '', sections: starterSections(event, sectionCopy('en')) })}
                    sessions={event.sessions ?? []}
                    account={null}
                    canEditAccount={false}
                    role={null}
                    hasSwitch={false}
                    onClose={vi.fn()}
                    writer={writer}
                />
            </TestApp>,
        );
        await settle();

        // Names
        const [first, second] = screen.getAllByRole('textbox');
        fireEvent.change(first, { target: { value: 'Anna' } });
        fireEvent.change(second, { target: { value: 'Nikos' } });
        await press('Continue');
        expect(writer.saveEvent).toHaveBeenLastCalledWith({ title: 'Anna & Nikos' });

        // Date and place
        fireEvent.change(document.querySelector('input[type="date"]')!, { target: { value: '2099-07-04' } });
        fireEvent.change(document.querySelector('input[type="time"]')!, { target: { value: '18:00' } });
        const mapLink = screen.getByRole('textbox', { name: 'Google Maps link' });
        fireEvent.change(mapLink, { target: { value: 'next to the sea' } });
        await press('Continue');
        expect(screen.getByRole('alert')).toHaveTextContent("This link isn't valid.");
        expect(writer.saveEvent).toHaveBeenCalledTimes(1);
        fireEvent.change(mapLink, { target: { value: 'maps.app.goo.gl/own' } });
        await press('Continue');
        const place = vi.mocked(writer.saveEvent).mock.lastCall?.[0];
        expect(place).toHaveProperty('startAt');
        expect(place).toHaveProperty('mapsUrl', 'https://maps.app.goo.gl/own');
        expect(place).not.toHaveProperty('endAt');

        // Photo and text
        await press('Skip');
        await press('Skip');

        // Extras, each form opened once
        const tiles = () => screen.getAllByRole('checkbox');
        const count = tiles().length;
        expect(count).toBe(12);
        expect(screen.queryByRole('checkbox', { name: 'Quiz & Polls' })).toBeNull();
        for (let index = 0; index < count; index++) {
            fireEvent.click(tiles()[index]);
            await settle();
            const done = screen.queryByRole('button', { name: 'Done' });
            if (done) await press('Done');
        }
        await press('Continue');
        expect(writer.saveLayout).toHaveBeenCalled();
        expect(writer.mark).toHaveBeenLastCalledWith('done');
        expect(Object.keys(window.localStorage).filter((key) => key.includes(TRIAL_EVENT_ID))).toEqual([]);
        expect(server.asked().filter((call) => !PUBLIC.test(call))).toEqual([]);
    }, 60_000);
});
