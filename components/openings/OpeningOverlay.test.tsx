import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useCallback, useState } from 'react';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';

import { EnvelopeOpening } from '@/components/openings/EnvelopeOpening';
import { OpeningOverlay } from '@/components/openings/OpeningOverlay';
import { INVITATION_SCHEMA_VERSION } from '@/lib/invitation/document';
import { buildRenderContext } from '@/lib/invitation/render';
import { SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import { stubAnimations } from '@/lib/openings/__fixtures__/animations';
import { openingLook } from '@/lib/openings/openingLook';

const motion = vi.hoisted(() => ({ reduced: false }));
vi.mock('framer-motion', () => ({ useReducedMotion: () => motion.reduced }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
// next/font only works when Next compiles the file.
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));

const look = openingLook({
    ctx: buildRenderContext(
        { schemaVersion: INVITATION_SCHEMA_VERSION, themeId: 't', overrides: {}, sections: [] },
        SAMPLE_THEME,
        (id) => `/${id}.webp`,
    ),
    backdrop: null,
    pageBackground: null,
    defaultLook: null,
    themeId: 't',
    frame: { cover: SAMPLE_SECTIONS.feedCover },
});
const WORDS = { title: 'Μαρία & Γιώργος', mark: { kind: 'initials', first: 'Μ', second: 'Γ' }, date: 'Κυριακή 29 Αυγούστου 2027' } as const;

function show() {
    const onSeen = vi.fn();
    const onEnd = vi.fn();
    const onUp = vi.fn();
    render(
        <OpeningOverlay
            opening={{ id: 'envelope', Component: EnvelopeOpening, look }}
            words={WORDS}
            lang="el"
            fontFaces=""
            onSeen={onSeen}
            onEnd={onEnd}
            onUp={onUp}
        />,
    );
    return { onSeen, onEnd, onUp };
}

const tapArea = () => screen.getByRole('button', { name: 'open' });
const skipButton = () => screen.queryByRole('button', { name: 'skip' });
const rootFade = (played: ReturnType<typeof stubAnimations>) => played.filter(({ frames }) => frames.length === 2 && frames[1].opacity === 0).at(-1)!;

afterEach(() => {
    cleanup();
    motion.reduced = false;
});

describe('OpeningOverlay', () => {
    it('says when it is on the screen', async () => {
        const { onUp } = show();
        await waitFor(() => expect(onUp).toHaveBeenCalled());
        expect(screen.getByRole('dialog')).toBeTruthy();
    });

    it('waits for a tap, with its names, its hint and a way out', async () => {
        stubAnimations();
        const { onSeen, onEnd } = show();
        // Named by the event, so a screen reader says whose invitation it is.
        expect(screen.getByRole('dialog', { name: WORDS.title })).toBeTruthy();
        // Solid paper, as the hint's: its text keeps its contrast on any page.
        expect(skipButton()!.style.background).toMatch(/^rgb\(/);
        expect(screen.getByRole('img', { name: 'names.envelope' })).toBeTruthy();
        expect(screen.getByText('hint')).toBeTruthy();
        await waitFor(() => expect(document.activeElement).toBe(tapArea()));
        expect(onSeen).not.toHaveBeenCalled();
        expect(onEnd).not.toHaveBeenCalled();
    });

    // The focus on arrival counts as keyboard focus to the browser: without this every guest would see a ring.
    it('shows the focus ring only once a key has been pressed', async () => {
        stubAnimations();
        show();
        await waitFor(() => expect(document.activeElement).toBe(tapArea()));
        const root = screen.getByRole('dialog');
        expect(root.hasAttribute('data-keys')).toBe(false);
        fireEvent.keyDown(tapArea(), { key: 'Tab' });
        expect(root.hasAttribute('data-keys')).toBe(true);
    });

    it('opens on the tap and ends after its last move', async () => {
        const played = stubAnimations();
        const { onSeen, onEnd } = show();
        fireEvent.click(tapArea(), { detail: 1, clientX: 40, clientY: 60 });
        expect(onSeen).toHaveBeenCalledTimes(1);
        expect(played.length).toBeGreaterThan(5);
        expect(onEnd).not.toHaveBeenCalled();
        // Out of reach of the keyboard and of a screen reader.
        expect(skipButton()).toBeNull();

        // A second tap changes nothing.
        const moves = played.length;
        fireEvent.click(tapArea(), { detail: 1 });
        expect(played.length).toBe(moves);

        await act(async () => played.at(-1)!.finish());
        expect(onEnd).toHaveBeenCalledTimes(1);
    });

    it.each([
        ['Skip', () => fireEvent.click(screen.getByRole('button', { name: 'skip' }))],
        ['Escape', () => fireEvent.keyDown(tapArea(), { key: 'Escape' })],
    ])('leaves with a short fade on %s', async (_what, leave) => {
        const played = stubAnimations();
        const { onSeen, onEnd } = show();
        leave();
        expect(onSeen).toHaveBeenCalledTimes(1);
        expect(skipButton()).toBeNull();
        expect(rootFade(played).options.duration).toBe(250);
        await act(async () => rootFade(played).finish());
        await waitFor(() => expect(onEnd).toHaveBeenCalledTimes(1));
    });

    it('only fades with reduced motion', async () => {
        motion.reduced = true;
        const played = stubAnimations();
        const { onSeen, onEnd } = show();
        fireEvent.click(tapArea());
        expect(onSeen).toHaveBeenCalledTimes(1);
        expect(played).toHaveLength(1);
        expect(played[0].options.duration).toBe(400);
        expect(skipButton()).toBeNull();
        await act(async () => played[0].finish());
        expect(onEnd).toHaveBeenCalledTimes(1);
    });

    it('goes straight to the invitation in a browser that cannot animate', () => {
        const { onEnd } = show();
        fireEvent.click(tapArea());
        expect(onEnd).toHaveBeenCalledTimes(1);
    });
});

// The openings' numbers come from the size held at the tap, so they are drawn at that size, not the screen's.
describe('OpeningOverlay while the screen changes', () => {
    const resize = (width: number, height: number) =>
        act(() => {
            window.innerWidth = width;
            window.innerHeight = height;
            window.dispatchEvent(new Event('resize'));
        });

    it('keeps the opening at the size it was tapped at', () => {
        const { innerWidth, innerHeight } = window;
        onTestFinished(() => resize(innerWidth, innerHeight));
        stubAnimations();
        resize(375, 700);
        show();
        const picture = screen.getByRole('img', { name: 'names.envelope' });
        expect([picture.style.width, picture.style.height]).toEqual(['375px', '700px']);
        resize(375, 760);
        expect(picture.style.height).toBe('760px');
        fireEvent.click(tapArea(), { detail: 1 });
        resize(375, 812);
        expect([picture.style.width, picture.style.height]).toEqual(['375px', '760px']);
    });
});

const ignore = () => undefined;

// As every full-screen layer (useOverlayHistory): the phone's Back closes it and stays on the page.
describe('OpeningOverlay and Back', () => {
    // The page a guest came from, then the invitation's.
    async function arrive(strict = false) {
        window.history.pushState(null, '', '/before');
        window.history.pushState(null, '', '/invitation');
        const length = window.history.length;
        const onSeen = vi.fn();
        const onEnd = vi.fn();
        function Page() {
            const [up, setUp] = useState(true);
            const end = useCallback(() => {
                onEnd();
                setUp(false);
            }, []);
            return (
                up && (
                    <OpeningOverlay
                        opening={{ id: 'envelope', Component: EnvelopeOpening, look }}
                        words={WORDS}
                        lang="el"
                        fontFaces=""
                        onUp={ignore}
                        onSeen={onSeen}
                        onEnd={end}
                    />
                )
            );
        }
        render(<Page />, { reactStrictMode: strict });
        await waitFor(() => expect(window.history.length).toBe(length + 1));
        return { onSeen, onEnd, length };
    }
    const back = async () => {
        const moved = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
        act(() => window.history.back());
        await act(() => moved);
    };

    it('does what Skip does, and stays on the page', async () => {
        const played = stubAnimations();
        const { onSeen, onEnd } = await arrive();
        await back();
        expect(window.location.pathname).toBe('/invitation');
        expect(onSeen).toHaveBeenCalledTimes(1);
        expect(rootFade(played).options.duration).toBe(250);
        await act(async () => rootFade(played).finish());
        await waitFor(() => expect(onEnd).toHaveBeenCalledTimes(1));
    });

    it.each([
        ['', false],
        [", in React's Strict Mode too", true],
    ])('leaves nothing for Back to stop at once a tap has opened it%s', async (_mode, strict) => {
        const played = stubAnimations();
        const { onEnd, length } = await arrive(strict);
        fireEvent.click(tapArea(), { detail: 1 });
        await act(async () => played.at(-1)!.finish());
        expect(onEnd).toHaveBeenCalledTimes(1);
        // The one entry it added stays in the list, and Back passes over it.
        expect(window.history.length).toBe(length + 1);
        await back();
        await waitFor(() => expect(window.location.pathname).toBe('/before'));
    });
});
