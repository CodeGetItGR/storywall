import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DraftEventDetailsModal } from '@/components/manage/DraftEventDetailsModal';
import type { DraftEventDetails } from '@/hooks/useDraftEventDetails';

vi.mock('next-intl', () => ({ useTranslations: (namespace: string) => (key: string) => `${namespace}.${key}` }));
vi.mock('@/components/event/create/EventScheduleVenueFields', () => ({
    EventScheduleVenueFields: ({ asksVenue }: { asksVenue: boolean }) => <p>{asksVenue ? 'date and place' : 'date only'}</p>,
}));
vi.mock('@/components/ui/modal', () => ({
    Modal: Object.assign(({ children }: { children: ReactNode }) => <div>{children}</div>, {
        Body: ({ children }: { children: ReactNode }) => <div>{children}</div>,
    }),
}));

function renderModal(asksVenue: boolean) {
    const details = { form: { asksVenue, isComplete: false }, isOpen: true, error: null, isSaving: false } as unknown as DraftEventDetails;
    render(<DraftEventDetailsModal details={details} eventType="WEDDING" />);
}

describe('DraftEventDetailsModal', () => {
    afterEach(cleanup);

    it('asks a full draft when and where it is', () => {
        renderModal(true);
        expect(screen.getByRole('heading')).toHaveTextContent('CreateEventPage.whenAndWhere');
        expect(screen.getByText('date and place')).toBeInTheDocument();
    });

    it('asks an invitation for its date only', () => {
        renderModal(false);
        expect(screen.getByRole('heading')).toHaveTextContent('ManagePage.draft.addStartDate');
        expect(screen.getByText('date only')).toBeInTheDocument();
    });
});
