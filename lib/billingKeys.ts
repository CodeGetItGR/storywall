import type { QuoteRequestDto } from '@/lib/api/types';

// The billing reads' query keys. Here, not in useBilling, so a server page can seed them.
export const billingKeys = { all: ['billing'] as const, event: (id: string) => ['events', id, 'billing'] as const };

export const upgradeOptionsKeys = { event: (id: string) => ['events', id, 'upgrade-options'] as const };

export const extensionOptionsKeys = { event: (id: string) => ['events', id, 'extension-options'] as const };

export const quoteKeys = {
    all: (eventId: string) => ['events', eventId, 'quote'] as const,
    event: (eventId: string, request: QuoteRequestDto) =>
        ['events', eventId, 'quote', request.kind, request.paidServiceCode ?? null, request.paidServiceCodes?.join(',') ?? null] as const,
};

export const withdrawalKeys = {
    preview: (eventId: string, orderId: string | null) => ['events', eventId, 'withdrawal-preview', orderId] as const,
    history: (eventId: string) => ['events', eventId, 'withdrawals'] as const,
};
