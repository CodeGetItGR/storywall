import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useLayoutEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { EnvelopeOpening } from '@/components/openings/EnvelopeOpening';
import { InvitationOpening } from '@/components/openings/InvitationOpening';
import { INVITATION_SCHEMA_VERSION } from '@/lib/invitation/document';
import { buildRenderContext } from '@/lib/invitation/render';
import { SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import type { OpeningComponent } from '@/lib/openings/opening';
import { openingLook } from '@/lib/openings/openingLook';

const report = vi.hoisted(() => ({ crash: vi.fn(), sentry: vi.fn() }));
vi.mock('@/lib/betaFeedback/crashReporter', () => ({ reportCrash: report.crash }));
vi.mock('@sentry/nextjs', () => ({ captureException: report.sentry }));
vi.mock('framer-motion', () => ({ useReducedMotion: () => false }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key, useLocale: () => 'en' }));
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

type Props = Parameters<typeof InvitationOpening>[0];
const EVENT = { title: 'Maria & Nikos', eventType: 'WEDDING', schedule: { startAt: null, timezone: 'Europe/Athens' }, sessions: [] };

function show(Component: OpeningComponent) {
    const opening = { shown: { id: 'envelope', Component, look }, markUp: vi.fn(), markSeen: vi.fn(), end: vi.fn() };
    render(
        <>
            <InvitationOpening
                opening={opening as unknown as Props['opening']}
                event={EVENT as unknown as Props['event']}
                view={{ lang: 'en', fontFaces: '' } as Props['view']}
            />
            <p>The invitation</p>
        </>,
    );
    return opening;
}

// React prints what a boundary catches.
beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => undefined));
afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.clearAllMocks();
    delete (Element.prototype as Partial<Element>).animate;
});

const goneToTheInvitation = async (opening: ReturnType<typeof show>) => {
    await waitFor(() => expect(opening.end).toHaveBeenCalled());
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('The invitation')).toBeTruthy();
    expect(report.crash).toHaveBeenCalled();
    expect(report.sentry).toHaveBeenCalled();
};

describe('InvitationOpening when the opening fails', () => {
    it('goes to the invitation, not marked seen, when it cannot be drawn', async () => {
        const opening = show(() => {
            throw new Error('drawing');
        });
        await goneToTheInvitation(opening);
        expect(opening.markSeen).not.toHaveBeenCalled();
    });

    it('goes to the invitation when an effect of it throws', async () => {
        const opening = show(function Broken() {
            useLayoutEffect(() => {
                throw new Error('effect');
            }, []);
            return null;
        });
        await goneToTheInvitation(opening);
        expect(opening.markSeen).not.toHaveBeenCalled();
    });

    // It would only fail again.
    it('goes to the invitation, marked seen, when its movement fails after the tap', async () => {
        Element.prototype.animate = () => {
            throw new Error('movement');
        };
        const opening = show(EnvelopeOpening);
        fireEvent.click(await screen.findByRole('button', { name: 'open' }), { detail: 1 });
        await goneToTheInvitation(opening);
        expect(opening.markSeen).toHaveBeenCalled();
    });
});
