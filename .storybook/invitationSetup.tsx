import { useQueryClient } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import type { SetupWorkerApi } from 'msw/browser';
import { type ReactNode, useState } from 'react';
import { userEvent, within } from 'storybook/test';

import { copyFor } from '@/.storybook/copy';
import { storyEvent, storyModules, storySession } from '@/.storybook/fixtures';
import { LIGHT_THEME, type ReadyTheme, THEME_FONTS } from '@/.storybook/readyInvitation';
import { useFeedStart } from '@/hooks/useFeedStart';
import type { EventDetailResponseDto, EventSessionResponseDto, FeedLayoutDto } from '@/lib/api/types';
import { defaultFeedLayout, feedLayoutKeys } from '@/lib/feedLayout';
import { EVERY_SECTION_SINCE } from '@/lib/feedStarterSections';
import { planFeedThemeSwitch } from '@/lib/feedThemes';
import type { InvitationSection } from '@/lib/invitation/sections';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';

export const setupCeremony: EventSessionResponseDto = storySession({ title: 'Τελετή', startAt: '2026-09-12T15:00:00Z', locationName: null });

// The setup wizard's stories: a wedding with Save my date on staging's Γάμος 001 theme, as its host just made it.
export function setupEvent(overrides: Partial<EventDetailResponseDto> = {}): EventDetailResponseDto {
    return storyEvent({
        title: 'Μαρία & Γιάννης',
        eventType: 'WEDDING',
        modules: storyModules(['save_my_date', 'rsvp', 'posts']),
        createdAt: EVERY_SECTION_SINCE,
        coverMedia: null,
        theme: null,
        schedule: {
            startAt: '2026-09-12T15:00:00Z',
            endAt: null,
            coverageEndsAt: null,
            projectedCoverage: null,
            timezone: 'Europe/Athens',
            rsvpDeadline: null,
        },
        location: { name: '', address: null, mapsUrl: null },
        sessions: [setupCeremony],
        ...overrides,
    });
}

export const setupReception: EventSessionResponseDto = storySession({
    id: 'ses-reception',
    isMain: false,
    isSecondary: true,
    title: 'Δεξίωση',
    startAt: '2026-09-12T18:00:00Z',
    endAt: null,
    locationName: 'Κτήμα Ανατολή',
    locationAddress: 'Λεωφόρος Μαραθώνος 40',
});

type SavedProps = { event: EventDetailResponseDto; sections?: InvitationSection[]; theme?: ReadyTheme; children: ReactNode };

// A new wedding's saved invitation, already in the cache when the wizard opens. sections: ones the host has filled in.
// theme: a real one from staging.
export function SavedInvitation({ event, sections = [], theme = LIGHT_THEME, children }: SavedProps) {
    const queryClient = useQueryClient();
    const start = useFeedStart(event, { forEditing: true });
    useState(() => {
        const { imageUrls, pageTone, slotTones, ...target } = theme;
        const document = planFeedThemeSwitch(defaultFeedLayout(start), { ...target, imageIds: new Set(), newEvent: true }, new Set());
        const layout: FeedLayoutDto = {
            themeSlug: 'story',
            revision: 1,
            document: { ...document, sections: document.sections.map((section) => withContent(section, sections)) },
            design: theme.theme,
            imageUrls,
            pageTone,
            slotTones,
            updatedAt: '2026-12-22T10:00:00Z',
        };
        queryClient.setQueryData(feedLayoutKeys.detail(event.id), layout);
        return true;
    });
    return (
        <FeedEditorFlagProvider enabled>
            {/* The theme's fonts */}
            <style>{THEME_FONTS}</style>
            {children}
        </FeedEditorFlagProvider>
    );
}

// The host's words in the section the event started with, in the theme's look.
function withContent(section: InvitationSection, filled: InvitationSection[]): InvitationSection {
    const own = filled.find(({ type }) => type === section.type);
    if (!own) return section;
    const looks = Object.entries(section.data).filter(([key]) => /Style$|Color$/.test(key));
    return { ...section, data: { ...section.data, ...own.data, ...Object.fromEntries(looks) } } as InvitationSection;
}

const READY_TEXTS = [
    { id: 'txt-1', body: 'Με μεγάλη χαρά σας προσκαλούμε στον γάμο μας.' },
    { id: 'txt-2', body: 'Η παρουσία σας θα κάνει τη μέρα μας ξεχωριστή.' },
    { id: 'txt-3', body: 'Ελάτε να γιορτάσουμε μαζί την αρχή της κοινής μας ζωής.' },
];

// What the wizard asks the server for. Saves answer with what they were sent.
export function mockSetup(
    msw: SetupWorkerApi,
    event: EventDetailResponseDto,
    sessions: EventSessionResponseDto[] | null = null,
    theme: ReadyTheme = LIGHT_THEME,
) {
    msw.use(
        http.get('*/api/invitation-fonts/files', () => HttpResponse.json([])),
        http.get('*/api/invitation-texts', () => HttpResponse.json(READY_TEXTS)),
        http.get('*/api/events/:id/sessions', () => HttpResponse.json(sessions ?? [])),
        http.get('*/api/events/:id/gift-account', () => HttpResponse.json({ status: 404 }, { status: 404 })),
        http.patch('*/api/events/:id', async ({ request }) => HttpResponse.json({ ...event, ...((await request.json()) as object) })),
        http.put('*/api/events/:id/feed-layout', async ({ request }) =>
            HttpResponse.json({
                ...((await request.json()) as object),
                revision: 2,
                design: theme.theme,
                imageUrls: theme.imageUrls,
                pageTone: theme.pageTone,
                slotTones: theme.slotTones,
                updatedAt: '2026-12-22T12:00:00Z',
            }),
        ),
    );
}

type Globals = Parameters<typeof copyFor>[0];

// A busy machine can take longer than the default second.
export const SLOW = { timeout: 10_000 };

const dialog = () => within(document.body).findByRole('dialog', {}, SLOW);

// Presses a button of the open wizard by its name.
export async function pressSetup(name: string | RegExp, role: 'button' | 'checkbox' | 'radio' = 'button') {
    await userEvent.click(await within(await dialog()).findByRole(role, { name }, SLOW));
}

// Skips to a step.
export async function goToSetupStep(globals: Globals, steps: number) {
    const skip = copyFor(globals).InvitationEditor.tour.skip;
    for (let step = 0; step < steps; step++) await pressSetup(skip);
}
