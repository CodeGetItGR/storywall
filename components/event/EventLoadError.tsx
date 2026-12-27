'use client';

import { useTranslations } from 'next-intl';

import { PageErrorState } from '@/components/ui/PageErrorState';
import { useApiErrorMessage } from '@/hooks/useApiErrorMessage';

type EventLoadErrorProps = { error: unknown; onRetryAction: () => void };

// An event's page whose load failed for now (too many requests, a busy server, no connection).
export function EventLoadError({ error, onRetryAction }: EventLoadErrorProps) {
    const t = useTranslations('QuizPollsPage');
    const toErrorMessage = useApiErrorMessage();

    return <PageErrorState title={t('loadError')} description={toErrorMessage(error)} onRetryAction={onRetryAction} error={error} />;
}
