import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { QuizPollsViewDto } from '@/lib/api/types';
import messages from '@/messages/en.json';

import { QuizPollsContent } from './QuizPollsContent';

vi.mock('@/hooks/useQuizPolls', () => {
    const mutation = () => ({ mutateAsync: vi.fn(), reset: vi.fn(), isPending: false, error: null });
    return {
        useCreateQuizPollsQuestion: mutation,
        useUpdateQuizPollsQuestion: mutation,
        useDeleteQuizPollsQuestion: mutation,
        useUpdateQuizPollsSettings: mutation,
        useCloseQuizPolls: mutation,
        useAnswerQuizPollsQuestion: mutation,
    };
});

const VIEW: QuizPollsViewDto = {
    status: 'OPEN',
    closesAt: null,
    canAnswer: true,
    heLabel: null,
    sheLabel: null,
    questions: [],
    myScore: null,
    leaderboard: null,
};
const HE_SHE = { he: 'He', she: 'She' };

function addQuestion(canAskSides: boolean) {
    render(
        <NextIntlClientProvider locale="en" messages={messages}>
            <QuizPollsContent
                eventId="e-1"
                view={VIEW}
                results={undefined}
                isHost
                memberId="m-1"
                sides={HE_SHE}
                defaultSides={HE_SHE}
                canAskSides={canAskSides}
                closesOn={null}
            />
        </NextIntlClientProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Add question' }));
    return within(screen.getByRole('combobox', { name: 'Answer type' }));
}

afterEach(cleanup);

describe('QuizPollsContent', () => {
    it('asks about two people once they have names', () => {
        expect(addQuestion(false).queryByRole('option', { name: 'He or She' })).toBeNull();
    });

    it('asks about them when the host or the event type names them', () => {
        expect(addQuestion(true).getByRole('option', { name: 'He or She' })).toBeInTheDocument();
    });

    it('has a field for each name', () => {
        addQuestion(false);
        expect(screen.getByLabelText('He')).toBeInTheDocument();
        expect(screen.getByLabelText('She')).toBeInTheDocument();
    });
});
