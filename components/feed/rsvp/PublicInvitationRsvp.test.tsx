import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { type ReactNode, useMemo, useRef } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { PublicInvitationRsvp } from '@/components/feed/rsvp/PublicInvitationRsvp';
import { DesignedReplyContext } from '@/hooks/useDesignedReply';
import { usePublicFeedRsvp } from '@/hooks/usePublicFeedRsvp';
import type { PublicFeedDto } from '@/lib/api/types';
import { INVITATION_LABELS } from '@/lib/invitation/labels';
import { storedPublicRsvpAnswer } from '@/lib/publicRsvpAnswer';

const post = vi.hoisted(() => vi.fn());
vi.mock('@/lib/publicFeedRsvp', () => ({ sendPublicFeedRsvp: post }));
vi.mock('next-intl', () => ({ useLocale: () => 'en', useTranslations: () => (key: string) => key }));

const labels = INVITATION_LABELS.en;
const feed = {
    rsvpOpen: true,
    event: { rsvp: { deadline: '2027-05-20T21:00:00Z' }, sessions: null, timezone: 'Europe/Athens' },
} as unknown as PublicFeedDto;

function Reply() {
    const rsvp = usePublicFeedRsvp({ token: 'tok', eventId: 'e1', feed, now: Date.parse('2027-05-01T10:00:00Z'), invitation: true });
    return <PublicInvitationRsvp rsvp={rsvp} timezone="Europe/Athens" />;
}

// What stood in the design's box when it heard of the reply.
const heard: { isYes: boolean; hadForm: boolean }[] = [];
function InDesign({ children }: { children: ReactNode }) {
    const reply = useRef<HTMLDivElement>(null);
    const value = useMemo(
        () => ({ reply, onSent: (isYes: boolean) => void heard.push({ isYes, hadForm: document.querySelector('form') !== null }) }),
        [],
    );
    return <DesignedReplyContext.Provider value={value}>{children}</DesignedReplyContext.Provider>;
}

beforeEach(() => {
    heard.length = 0;
    post.mockReset().mockResolvedValue({ ok: true });
});
afterEach(() => {
    cleanup();
    window.localStorage.clear();
});

async function reply() {
    fireEvent.change(screen.getByLabelText(labels.rsvpName), { target: { value: 'Maria' } });
    fireEvent.change(screen.getByLabelText(labels.rsvpPhone), { target: { value: '6900000000' } });
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: labels.rsvpSubmit })));
}

it('shows the answer once the reply is sent, and keeps it', async () => {
    render(<Reply />);
    await reply();
    expect(document.querySelector('form')).toBeNull();
    expect(storedPublicRsvpAnswer('e1')).toMatchObject({ attending: true });
});

// It looks at where the guest is, and the answer is much shorter than the form.
it('tells a design of the reply before the answer takes the form’s place', async () => {
    render(<Reply />, { wrapper: InDesign });
    await reply();
    expect(heard).toEqual([{ isYes: true, hadForm: true }]);
    expect(document.querySelector('form')).toBeNull();
});

it('keeps the form when the reply is refused', async () => {
    post.mockResolvedValue({ ok: false, message: 'No' });
    render(<Reply />, { wrapper: InDesign });
    await reply();
    expect(document.querySelector('form')).not.toBeNull();
    expect(storedPublicRsvpAnswer('e1')).toBeNull();
    expect(heard).toEqual([]);
});
