import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PublicFeedContent } from '@/components/publicFeed/PublicFeedContent';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/components/feed/layout/FeedTop', () => ({ FeedTop: ({ locked }: { locked?: (after: string | null) => React.ReactNode }) => <div>{locked?.(null)}</div> }));
vi.mock('@/components/feed/EventInfoSection', () => ({ EventInfoSection: () => null }));
vi.mock('@/components/publicFeed/PublicFeedRsvpBlock', () => ({ PublicFeedRsvpBlock: () => null }));

const view = (joinHref: string | null) =>
    ({
        event: { id: 'public-t', modules: [] },
        coverEvent: {},
        top: {},
        mode: 'invitation',
        rsvp: { shown: false },
        joinHref,
        moduleHref: () => joinHref,
        locks: new Map([[null, [{ id: 'l1', type: 'dressCode', at: 0 }]]]),
        lockName: () => 'Dress code',
    }) as never;

describe('PublicFeedContent', () => {
    afterEach(cleanup);

    it('locks the members-only sections and the feed behind joining', () => {
        render(<PublicFeedContent view={view('/invite/abc')} />);
        expect(screen.getAllByRole('link', { name: 'join' })).toHaveLength(2);
    });

    it('shows no lock where nobody can join', () => {
        render(<PublicFeedContent view={view(null)} />);
        expect(screen.queryByRole('link')).toBeNull();
        expect(screen.queryByText('Dress code')).toBeNull();
        expect(screen.queryByText('feed')).toBeNull();
    });
});
