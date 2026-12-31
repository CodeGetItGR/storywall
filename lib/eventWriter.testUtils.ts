import { vi } from 'vitest';

import type { EventWriter } from '@/lib/eventWriter';

// A writer that takes everything, for tests. Each call is a spy.
export function testEventWriter(overrides: Partial<EventWriter> = {}) {
    return {
        saveEvent: vi.fn(),
        createSession: vi.fn(),
        updateSession: vi.fn(),
        deleteSession: vi.fn().mockResolvedValue(undefined),
        uploadCover: vi.fn(),
        saveGiftAccount: vi.fn(),
        saveLayout: vi.fn(async ({ revision }: { revision: number }) => ({ revision: revision + 1 })),
        latestLayout: vi.fn().mockResolvedValue(null),
        sendPhoto: vi.fn(),
        mark: vi.fn(),
        ...overrides,
    } satisfies EventWriter;
}
