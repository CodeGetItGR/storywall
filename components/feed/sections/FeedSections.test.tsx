import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FeedModeSection } from '@/components/feed/sections/FeedModeSection';
import type { FeedScheduleItem } from '@/hooks/useFeedSchedule';
import { FeedScheduleLookContext } from '@/hooks/useFeedScheduleLookContext';
import type { FeedScheduleRsvpLink } from '@/hooks/useFeedScheduleRsvp';
import type { EventDetailResponseDto } from '@/lib/api/types';
import type { FeedScheduleLook } from '@/lib/feedScheduleLook';
import type { InvitationSection } from '@/lib/invitation/sections';
import en from '@/messages/en.json';
import { ComposerContext, type ComposerContextValue } from '@/providers/composer/ComposerContext';

const schedule = vi.hoisted(() => ({ items: null as FeedScheduleItem[] | null }));
vi.mock('@/hooks/useFeedSchedule', () => ({
    useFeedScheduleDays: () => (schedule.items ? [{ day: '2030-06-20', label: null, items: schedule.items }] : []),
}));
const rsvp = vi.hoisted(() => ({ link: null as ((sessionId: string) => FeedScheduleRsvpLink) | null }));
vi.mock('@/hooks/useFeedScheduleRsvp', () => ({ useFeedScheduleRsvp: () => rsvp.link }));
vi.mock('@/hooks/useUploadAccept', () => ({ useUploadAccept: () => ({ media: 'image/*' }) }));
vi.mock('@/hooks/useModuleCopy', () => ({ useModuleCopy: () => (key: string) => ({ name: key === 'rsvp' ? 'RSVP' : key }) }));

afterEach(() => {
    cleanup();
    schedule.items = null;
    rsvp.link = null;
});

const event = { id: 'e-1', sessions: [], schedule: { startAt: null, timezone: null } } as unknown as EventDetailResponseDto;
const media = () => undefined;
const section = (type: string, data: object) =>
    ({ id: type, type, name: type, visible: true, locked: false, data, textStyles: {}, elements: [], style: {} }) as unknown as InvitationSection;

function renderSection(node: ReactNode, composer: Partial<ComposerContextValue> = {}) {
    const value = { openPostWithFiles: vi.fn(), canComposePost: true, ...composer } as ComposerContextValue;
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <ComposerContext.Provider value={value}>
                <div data-testid="feed">{node}</div>
            </ComposerContext.Provider>
        </NextIntlClientProvider>,
    );
    return value;
}

describe('feed sections', () => {
    it('draws the schedule with Now on the current session and the past ones greyed', () => {
        schedule.items = [
            { id: 'a', time: '16:00', title: 'Church', place: 'St. Nicholas', state: 'done', rsvpEnabled: false, icon: 'stars' },
            { id: 'b', time: '19:00', title: 'Party', place: null, state: 'now', rsvpEnabled: false, icon: 'stars' },
        ];
        renderSection(<FeedModeSection media={media} event={event} section={section('feedSchedule', {})} />);
        // Named after the Schedule module (KAN-293).
        expect(screen.getByRole('heading', { name: 'schedule' })).toBeTruthy();
        expect(screen.getByText(en.ManagePage.journey.now)).toBeTruthy();
        // Save my date's alternating timeline: left, then right, the place under the name (KAN-293).
        const [church, party] = screen.getAllByRole('listitem');
        expect(church.className).toContain('side-left');
        expect(church.className).toContain('opacity-50');
        expect(party.className).toContain('side-right');
        expect(within(church).getByText('St. Nicholas')).toBeTruthy();
        expect(within(party).getByText(en.ManagePage.journey.now)).toBeTruthy();
    });

    it('opens Add to calendar from the schedule, only while there is something to add', () => {
        schedule.items = [{ id: 'b', time: '19:00', title: 'Party', place: null, state: 'upcoming', rsvpEnabled: false, icon: 'stars' }];
        const timed = {
            ...event,
            title: 'Wedding',
            schedule: { startAt: '2030-06-20T16:00:00Z', timezone: 'Europe/Athens' },
            sessions: [{ id: 'b', title: 'Party', startAt: '2030-06-20T16:00:00Z', endAt: null, locationName: null, deletedAt: null, isMain: false }],
        } as unknown as EventDetailResponseDto;
        renderSection(<FeedModeSection media={media} event={timed} section={section('feedSchedule', {})} />);
        fireEvent.click(screen.getByRole('button', { name: en.FeedPage.addToCalendar }));
        expect(screen.getByRole('dialog', { name: en.FeedPage.addToCalendar })).toBeTruthy();

        cleanup();
        renderSection(<FeedModeSection media={media} event={event} section={section('feedSchedule', {})} />);
        expect(screen.queryByRole('button', { name: en.FeedPage.addToCalendar })).toBeNull();
    });

    it("puts the RSVP button on a session that takes answers, and the guest's answer once given", () => {
        schedule.items = [
            { id: 'church', time: '16:00', title: 'Church', place: null, state: 'done', rsvpEnabled: true, icon: 'stars' },
            { id: 'party', time: '19:00', title: 'Party', place: null, state: 'upcoming', rsvpEnabled: true, icon: 'stars' },
            { id: 'cake', time: '22:00', title: 'Cake', place: null, state: 'upcoming', rsvpEnabled: false, icon: 'stars' },
            { id: 'brunch', time: '23:00', title: 'Brunch', place: null, state: 'upcoming', rsvpEnabled: true, icon: 'stars' },
        ];
        const answers: Record<string, FeedScheduleRsvpLink['answer']> = { party: 'attending', brunch: 'declined' };
        rsvp.link = (sessionId) => ({ answer: answers[sessionId] ?? null, href: `/rsvp?session=${sessionId}` });
        renderSection(<FeedModeSection media={media} event={event} section={section('feedSchedule', {})} />);
        expect(screen.getByRole('link', { name: 'RSVP', description: 'Church' }).getAttribute('href')).toBe('/rsvp?session=church');
        expect(screen.getByRole('link', { name: en.FeedSections.schedule.attending, description: 'Party' }).getAttribute('href')).toBe(
            '/rsvp?session=party',
        );
        expect(screen.getByRole('link', { name: en.FeedSections.schedule.declined, description: 'Brunch' }).getAttribute('href')).toBe(
            '/rsvp?session=brunch',
        );
        expect(screen.getAllByRole('link')).toHaveLength(3);
    });

    it("has no RSVP button for whom the form isn't", () => {
        schedule.items = [{ id: 'church', time: '16:00', title: 'Church', place: null, state: 'upcoming', rsvpEnabled: true, icon: 'stars' }];
        renderSection(<FeedModeSection media={media} event={event} section={section('feedSchedule', {})} />);
        expect(screen.queryByRole('link')).toBeNull();
    });

    it("draws nothing when there's nothing to show, or the placeholder in edit mode", () => {
        const { container } = render(
            <NextIntlClientProvider locale="en" messages={en}>
                <FeedModeSection media={media} event={event} section={section('feedSchedule', {})} />
            </NextIntlClientProvider>,
        );
        expect(container.textContent).toBe('');
        renderSection(<FeedModeSection media={media} event={event} section={section('feedPrompt', { text: '' })} placeholder={<span>empty</span>} />);
        expect(screen.getByText('empty')).toBeTruthy();
    });

    const prompt = section('feedPrompt', { text: 'Show us your best dance move' });
    const promptButton = () => screen.queryByRole('button', { name: new RegExp(`^${en.FeedEditor.addPhoto} ?Show us your best dance move$`) });

    it("opens the prompt's own picker inside the tap, then the composer with the picked photo", () => {
        const composer = renderSection(<FeedModeSection media={media} event={event} section={prompt} />);
        const input = document.querySelector('input[type="file"]') as HTMLInputElement;
        const opened = vi.spyOn(input, 'click');
        fireEvent.click(promptButton() as HTMLElement);
        expect(opened).toHaveBeenCalledOnce();
        expect(composer.openPostWithFiles).not.toHaveBeenCalled();

        const files = [new File(['x'], 'dance.jpg', { type: 'image/jpeg' })];
        fireEvent.change(input, { target: { files } });
        expect(composer.openPostWithFiles).toHaveBeenCalledExactlyOnceWith(files);
    });

    it("draws nothing for a viewer who can't post, not even an empty box", () => {
        renderSection(<FeedModeSection media={media} event={event} section={prompt} />, { canComposePost: false });
        expect(screen.getByTestId('feed').innerHTML).toBe('');
    });

    it("keeps the prompt in the host's editor while the host can't post", () => {
        renderSection(<FeedModeSection media={media} event={event} section={prompt} inEditor />, { canComposePost: false });
        expect(promptButton()).toBeTruthy();
    });
});

describe("the schedule on a new event's invitation", () => {
    const wedding = { ...event, eventType: 'WEDDING' } as EventDetailResponseDto;
    const draw = (look: FeedScheduleLook | null) =>
        renderSection(
            <FeedScheduleLookContext.Provider value={look}>
                <FeedModeSection media={media} event={wedding} section={section('feedSchedule', {})} />
            </FeedScheduleLookContext.Provider>,
        );

    it('is a straight list of icons with Now, the place and the RSVP button', () => {
        schedule.items = [
            { id: 'a', time: '16:00', title: 'Church', place: 'St. Nicholas', state: 'done', rsvpEnabled: false, icon: 'church' },
            { id: 'b', time: '19:00', title: 'Party', place: null, state: 'now', rsvpEnabled: true, icon: 'disco' },
        ];
        rsvp.link = (sessionId) => ({ answer: null, href: `/rsvp?session=${sessionId}` });
        draw({ heading: {}, list: {} });
        const rows = within(screen.getByRole('list')).getAllByRole('listitem');
        expect(rows.map((row) => row.querySelectorAll('.program-icons-icon svg').length)).toEqual([1, 1]);
        expect(within(rows[0]).getByText('St. Nicholas')).toBeTruthy();
        expect(within(rows[1]).getByText(en.ManagePage.journey.now)).toBeTruthy();
        expect(within(rows[1]).getByRole('link').getAttribute('href')).toBe('/rsvp?session=b');
        expect(screen.getByText(en.SectionStart.text.programSubtitle)).toBeTruthy();
    });

    it('keeps the usual timeline anywhere else', () => {
        schedule.items = [{ id: 'a', time: '16:00', title: 'Church', place: null, state: 'upcoming', rsvpEnabled: false, icon: 'church' }];
        draw(null);
        expect(document.querySelector('.program-icons-list')).toBeNull();
        expect(screen.queryByText(en.SectionStart.text.programSubtitle)).toBeNull();
    });
});
