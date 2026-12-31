import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { VercelInsights } from '@/components/layout/VercelInsights';

const page = vi.hoisted(() => ({ pathname: '/', params: {} as Record<string, string> }));
vi.mock('next/navigation', () => ({ usePathname: () => page.pathname, useParams: () => page.params }));
const sent = vi.hoisted(() => ({ analytics: vi.fn() }));
vi.mock('@vercel/analytics/next', () => ({ Analytics: (props: unknown) => (sent.analytics(props), null) }));
vi.mock('@vercel/speed-insights/next', () => ({ SpeedInsights: () => null }));

beforeEach(() => vi.clearAllMocks());

describe('VercelInsights', () => {
    it('counts a page under what Analytics itself works out', () => {
        page.pathname = '/pricing';
        render(<VercelInsights />);
        expect(sent.analytics.mock.lastCall?.[0]).toEqual({ beforeSend: expect.any(Function) });
    });

    it('never hands Analytics the id of an invitation that got its address in place', () => {
        page.pathname = '/try/trial-1';
        render(<VercelInsights />);
        expect(sent.analytics.mock.lastCall?.[0]).toMatchObject({ route: '/try/[trialId]', path: '/try/[trialId]' });
    });
});
