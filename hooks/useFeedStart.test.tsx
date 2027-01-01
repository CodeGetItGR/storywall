import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useFeedStart } from '@/hooks/useFeedStart';
import type { EventModuleResponseDto } from '@/lib/api/types';

vi.mock('@/hooks/useFeedStarterPrompt', () => ({ useFeedStarterPrompt: () => undefined }));
vi.mock('@/hooks/useInvitationSections', () => ({ useInvitationSections: () => null }));
vi.mock('@/hooks/useSectionCopy', () => {
    const copy = () => '';
    return { useSectionCopy: () => copy };
});

function start(configuration: EventModuleResponseDto['configuration']) {
    const modules = [{ moduleKey: 'rsvp', isEnabled: true, isAvailable: true, configuration } as EventModuleResponseDto];
    return renderHook(() => useFeedStart({ eventType: 'WEDDING', createdAt: '2026-10-01T00:00:00Z', modules })).result.current;
}

describe('useFeedStart', () => {
    it('hides RSVP on an event that was live before its invitation brought it', () => {
        expect(start({ startsHidden: true }).rsvpHidden).toBe(true);
    });

    it('shows RSVP on every other event', () => {
        expect(start({}).rsvpHidden).toBe(false);
        expect(start(null).rsvpHidden).toBe(false);
    });
});
