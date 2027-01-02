import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { storyEvent, storyMedia, storyModules, storySession } from '@/.storybook/fixtures';
import { SetupStage } from '@/components/feed/setup/SetupStage';
import { useInvitationSetupPicture } from '@/hooks/useInvitationSetupPicture';
import { useInvitationSetupWizard } from '@/hooks/useInvitationSetupWizard';
import type { FeedLayoutDto } from '@/lib/api/types';
import { readFeedLayout } from '@/lib/feedLayout';
import { EVERY_SECTION_SINCE, everySection } from '@/lib/feedStarterSections';
import { sectionCopy } from '@/lib/invitation/__fixtures__/sectionStart';
import type { InvitationDocument } from '@/lib/invitation/document';
import { photoFieldSlot, setSlotPhoto } from '@/lib/invitation/photoSlots';
import { SAMPLE_THEME } from '@/lib/invitation/samples';
import type { SetupStepId } from '@/lib/invitationSetup/config';
import en from '@/messages/en.json';
import { SignedOutEventProvider } from '@/providers/SignedOutEventProvider';

vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ isAuthenticated: true }) }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/hooks/useOverlayHistory', () => ({ useOverlayHistory: () => ({ requestClose: () => undefined }) }));
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));
// The tools' blocks read the signed-in host; only RSVP and the typed gift account count here.
vi.mock('@/hooks/useFeedModuleBlockPart', () => ({
    useFeedModuleBlockPart: (_event: unknown, { typedGift }: { typedGift?: { bankName: string } }) =>
        function Block(section: { data: { module?: string } }) {
            return section.data.module === 'wishlist' ? <p>{typedGift?.bankName}</p> : null;
        },
}));
vi.mock('@/lib/api/client', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/lib/api/client')>();
    return { ...actual, api: { ...actual.api, get: vi.fn(async () => []) } };
});

const START = '2090-07-03T15:00:00.000Z';
const main = storySession({ startAt: START, title: 'Ceremony', rsvpEnabled: true });

const wedding = (rsvpDeadline: string | null) =>
    storyEvent({
        title: 'Eleni & Nikos',
        schedule: { ...storyEvent().schedule, startAt: START, endAt: null, coverageEndsAt: null, timezone: 'UTC', rsvpDeadline },
        modules: storyModules(['save_my_date', 'rsvp', 'schedule', 'wishlist']),
        sessions: [main],
    });

// The saved invitation on a theme whose extra picture is dark, as the server sends it.
const slotTones = {
    top: { mean: 0.8, dark: 0.7, light: 0.9 },
    content: { mean: 0.7, dark: 0.65, light: 0.75 },
    extra: { mean: 0.1, dark: 0.08, light: 0.12 },
};
const onTheme = (document: InvitationDocument): FeedLayoutDto => ({
    themeSlug: 'olive',
    revision: 1,
    document: { ...document, themeId: 'olive' },
    design: SAMPLE_THEME,
    imageUrls: { 'm-frame-art': '/frame.png', 'm-frame-mask': '/mask.png' },
    slotTones,
    updatedAt: '2026-12-22T10:00:00Z',
});

// The wizard on its last step, with RSVP the extra it is on.
function usePicture(event: ReturnType<typeof wedding>, themed = false, current: 'rsvp' | 'gift' | 'couple' = 'rsvp', step: SetupStepId = 'extras') {
    const start = readFeedLayout(null, event.theme, { promptText: '', sections: everySection(event, sectionCopy('en')) });
    const layout = themed ? readFeedLayout(onTheme(start.document), event.theme) : start;
    const wizard = useInvitationSetupWizard({
        event,
        layout,
        sessions: [main],
        account: null,
        canEditAccount: true,
        role: null,
        hasSwitch: true,
        onClose: () => undefined,
    });
    return { wizard, picture: useInvitationSetupPicture({ ...wizard, step, current }) };
}

function Stage({ event }: { event: ReturnType<typeof wedding> }) {
    return <SetupStage picture={usePicture(event).picture} />;
}

function Providers({ children }: { children: ReactNode }) {
    const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }));
    return (
        <QueryClientProvider client={client}>
            <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
                <SignedOutEventProvider>{children}</SignedOutEventProvider>
            </NextIntlClientProvider>
        </QueryClientProvider>
    );
}

const setup = (rsvpDeadline: string | null = null) => render(<Stage event={wedding(rsvpDeadline)} />, { wrapper: Providers });

beforeEach(() => {
    // jsdom has none.
    HTMLElement.prototype.setPointerCapture = () => undefined;
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }));
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe() {}
            disconnect() {}
            unobserve() {}
        },
    );
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

it('draws the whole RSVP form as a guest sees it, with nothing to send and no word to the host', () => {
    setup('2090-06-01T12:00:00.000Z');
    expect(screen.getByText('Please reply by June 1')).toBeTruthy();
    expect(screen.getByText('Ceremony')).toBeTruthy();
    expect(document.querySelector('textarea[name="notes"]')).toBeTruthy();
    expect(document.querySelector<HTMLButtonElement>('.rsvp-btn')?.disabled).toBe(true);
    expect(screen.queryByText(en.RsvpPrompt.hostNote)).toBeNull();
});

it("keeps text readable on the theme's backgrounds from the server's tones", () => {
    const event = { ...wedding(null), createdAt: EVERY_SECTION_SINCE };
    const { result } = renderHook(() => usePicture(event, true), { wrapper: Providers });
    expect(result.current.picture.view.ctx.themeLook?.slotTone).toEqual(slotTones);
});

it('says replies are closed once the date has passed', () => {
    setup('2020-06-01T12:00:00.000Z');
    expect(document.querySelector('.rsvp-closed')).toBeTruthy();
    expect(document.querySelector('form')).toBeNull();
});

it('draws the gift account as the host types it, before it is saved', () => {
    const { result } = renderHook(() => usePicture(wedding(null), false, 'gift'), { wrapper: Providers });
    act(() => result.current.wizard.draft.setTicked(['gift']));
    act(() => result.current.wizard.draft.setGiftAccount({ iban: '', accountHolder: '', bankName: 'Alpha Bank' }));
    render(<SetupStage picture={result.current.picture} />, { wrapper: Providers });
    expect(screen.getByText('Alpha Bank')).toBeTruthy();
});

// The rise's duration-700 alone would also slow the box's height. The browser then drops the scroll to the part the host is
// on, since the box is still too short for it. jsdom lays nothing out, so this reads the class.
it('grows to its full height at once, so it can scroll to the part the host is on', () => {
    setup();
    const box = screen.getByRole('region', { name: en.InvitationEditor.preview }).firstElementChild;
    expect(box?.classList).toContain('transition-none');
});

describe("the cover photo in the theme's frame", () => {
    const { move, zoomIn, zoomOut } = en.InvitationEditor.photos;
    const tools = () => [zoomIn, zoomOut, move].filter((name) => screen.queryByRole('button', { name }));
    const media = storyMedia('m-9');
    const onStep = (step: SetupStepId, coverMedia: typeof media | null = null) => {
        const event = { ...wedding(null), createdAt: EVERY_SECTION_SINCE, coverMedia };
        const { result } = renderHook(() => usePicture(event, true, 'rsvp', step), { wrapper: Providers });
        const view = render(<SetupStage picture={result.current.picture} />, { wrapper: Providers });
        const draw = () => view.rerender(<SetupStage picture={result.current.picture} />);
        return { draft: () => result.current.wizard.draft, draw };
    };

    it('moves and zooms once it is uploaded, and the picture follows', () => {
        const { draft, draw } = onStep('photo');
        expect(tools()).toEqual([]);
        act(() => draft().setCover({ url: 'blob:1', media: null }));
        draw();
        expect(tools()).toEqual([]);
        act(() => draft().setCover({ url: 'blob:1', media }));
        draw();
        expect(tools()).toEqual([zoomIn, zoomOut, move]);
        expect(screen.getByRole('button', { name: move }).closest('[inert]')).toBeNull();

        act(() => screen.getByRole('button', { name: zoomIn }).click());
        const cover = draft().document.sections.find((section) => section.type === 'feedCover');
        expect(cover?.data).toMatchObject({ framePhoto: { coverMediaId: 'm-9', zoom: expect.any(Number) } });
        draw();
        expect(screen.getByRole<HTMLButtonElement>('button', { name: zoomOut }).disabled).toBe(false);
    });

    // A visitor's upload comes without its size: with none, the photo exactly fills the frame and has nowhere to go.
    it('moves a photo that came without its size, by the handle or by a finger on it', () => {
        class LoadedImage {
            onload: (() => void) | null = null;
            naturalWidth = 1600;
            naturalHeight = 900;
            set src(_url: string) {
                this.onload?.();
            }
        }
        vi.stubGlobal('Image', LoadedImage);
        vi.stubGlobal('requestAnimationFrame', () => 1);
        const { draw } = onStep('photo', { ...media, width: null, height: null });
        const photo = () => document.querySelector('.photo-frame-svg > image')!;
        const x = () => Number(photo().getAttribute('x'));
        expect(photo().getAttribute('preserveAspectRatio')).toBe('none');
        const drag = (target: HTMLElement, dx: number) => {
            const at = (clientX: number) => ({ pointerId: 1, pointerType: 'touch', isPrimary: true, buttons: 1, clientX, clientY: 100 });
            act(() => {
                fireEvent.pointerDown(target, at(100));
                fireEvent.pointerMove(target, at(100 + dx / 2));
                fireEvent.pointerMove(target, at(100 + dx));
                fireEvent.pointerUp(target, { ...at(100 + dx), buttons: 0 });
            });
            draw();
        };
        const centred = x();
        drag(screen.getByRole('button', { name: move }), 12);
        const moved = x();
        expect(moved).toBeGreaterThan(centred);
        drag(screen.getByTestId('frame-photo-surface'), -12);
        expect(x()).toBeLessThan(moved);
        expect(screen.getByTestId('frame-photo-surface').classList).toContain('touch-none');
    });

    it("moves the event's own photo too", () => {
        onStep('photo', media);
        expect(tools()).toEqual([zoomIn, zoomOut, move]);
    });

    it('only looks on the other steps', () => {
        onStep('names', media);
        expect(tools()).toEqual([]);
        expect(document.querySelector('[inert]')).toBeTruthy();
    });
});

describe("the couple's photos", () => {
    const { move, zoomIn } = en.InvitationEditor.photos;
    const photo = { source: 'media' as const, mediaId: 'm-frame-art' };
    const onCouple = (hasPhoto: boolean) => {
        const event = { ...wedding(null), createdAt: EVERY_SECTION_SINCE };
        const { result } = renderHook(() => usePicture(event, true, 'couple'), { wrapper: Providers });
        const couple = () => result.current.wizard.draft.document.sections.find((section) => section.type === 'coupleProfiles')!;
        act(() => result.current.wizard.draft.setTicked(['couple']));
        if (hasPhoto)
            act(() =>
                result.current.wizard.draft.store
                    .getState()
                    .edit(setSlotPhoto(photoFieldSlot(couple().id, 'partnerA.photo'), photo, { width: 800, height: 1200 })),
            );
        const view = render(<SetupStage picture={result.current.picture} />, { wrapper: Providers });
        return { couple, draw: () => view.rerender(<SetupStage picture={result.current.picture} />) };
    };

    it('move and zoom in the picture, where a finger still scrolls', () => {
        const { couple, draw } = onCouple(true);
        const button = screen.getByRole('button', { name: zoomIn });
        expect(button.closest('[inert]')).toBeNull();
        expect(document.querySelector('[data-setup-section] h2')!.closest('[inert]')).toBeTruthy();
        expect(screen.getByTestId('frame-photo-surface').classList).not.toContain('touch-none');
        act(() => button.click());
        expect(couple().data).toMatchObject({ partnerA: { photoPlace: { zoom: 1.15 } } });
        draw();
        act(() => void fireEvent.keyDown(screen.getByRole('button', { name: move }), { key: 'ArrowLeft' }));
        expect(couple().data).toMatchObject({ partnerA: { photoPlace: { imageX: 45, zoom: 1.15 } } });
    });

    it('leave nothing to press before there is one', () => {
        onCouple(false);
        expect(screen.queryByRole('button')).toBeNull();
    });
});

describe("the graduates' photos", () => {
    it('move and zoom on the top, with initials where there is none', () => {
        const event = { ...wedding(null), eventType: 'GRADUATION' as const, createdAt: EVERY_SECTION_SINCE };
        const { result } = renderHook(() => usePicture(event, true, 'rsvp', 'graduates'), { wrapper: Providers });
        const cover = () => result.current.wizard.draft.document.sections.find((section) => section.type === 'feedCover')!;
        const graduate = { degree: '', university: '' };
        act(() =>
            result.current.wizard.draft.store.getState().edit((draft) => {
                const own = draft.sections.find((section) => section.type === 'feedCover')!;
                own.data = {
                    ...own.data,
                    graduates: [
                        { ...graduate, id: 'g1', name: 'Anna', photo: { source: 'media', mediaId: 'm-frame-art' } },
                        { ...graduate, id: 'g2', name: 'Nikos' },
                    ],
                } as typeof own.data;
            }),
        );
        render(<SetupStage picture={result.current.picture} />, { wrapper: Providers });
        expect(screen.getByText('N')).toBeTruthy();
        const button = screen.getByRole('button', { name: en.InvitationEditor.photos.zoomIn });
        expect(button.closest('[inert]')).toBeNull();
        act(() => button.click());
        expect(cover().data).toMatchObject({ graduates: [{ photoPlace: { imageY: 100, zoom: 1.15 } }, {}] });
    });
});
