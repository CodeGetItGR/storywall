'use client';

import { useTranslations } from 'next-intl';

import { LoadError } from '@/components/admin/eventTypes/LoadError';
import { ModulesTab } from '@/components/admin/eventTypes/modules/ModulesTab';
import { LoadingState } from '@/components/ui/LoadingState';
import { useEventTypeModuleChoices } from '@/hooks/useEventTypeModuleChoices';
import type { EventTypeConvention } from '@/lib/api/types';

export function ModulesPanel({ eventTypeKey }: { eventTypeKey: EventTypeConvention }) {
    const t = useTranslations('AdminPage');
    const { data, isPending, error, refetch } = useEventTypeModuleChoices(eventTypeKey);

    function handleRetry() {
        void refetch();
    }

    if (data) return <ModulesTab eventTypeKey={eventTypeKey} choices={data} />;
    if (isPending) return <LoadingState label={t('eventTypes.moduleCopy.loading')} className="min-h-48" />;
    return <LoadError error={error} onRetryAction={handleRetry} />;
}
