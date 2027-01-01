'use client';

import { useTranslations } from 'next-intl';

import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import type { useAdminLeaveGuard } from '@/hooks/useAdminLeaveGuard';

export function LeaveModal({ guard }: { guard: ReturnType<typeof useAdminLeaveGuard> }) {
    const t = useTranslations('AdminPage.eventTypesPage.leave');

    return (
        <ConfirmActionModal
            open={guard.isAsking}
            title={t('title')}
            body={t('body')}
            cancelLabel={t('stay')}
            confirmLabel={t('confirm')}
            showCloseButton={false}
            onCloseAction={guard.stay}
            onConfirmAction={guard.leave}
        />
    );
}
