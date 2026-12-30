'use client';

import { Gift } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { GiftAccountDetails } from '@/components/gifts/GiftAccountDetails';
import { GiftAccountForm } from '@/components/gifts/GiftAccountForm';
import { GiftAccountSetupForm } from '@/components/gifts/GiftAccountSetupForm';
import { GiftAccountSkeleton } from '@/components/gifts/GiftsSkeletons';
import { useEventRouteContext } from '@/components/routing/EventRouteGate';
import { ModulePageShell } from '@/components/tools/ModulePageShell';
import { ModuleUnavailableState } from '@/components/tools/ModuleUnavailableState';
import { ToolEmptyState } from '@/components/tools/ToolEmptyState';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import { useGiftAccount } from '@/hooks/useGiftAccount';
import { useGiftAccountEditor } from '@/hooks/useGiftAccountEditor';
import { useIsPrimaryHost } from '@/hooks/useIsPrimaryHost';
import { useActiveModuleCopy } from '@/hooks/useModuleCopy';
import { useModuleReadableForSetup } from '@/hooks/useModuleReadableForSetup';
import { usePlanUpgradeHref } from '@/hooks/usePlanUpgradeHref';
import { routes } from '@/lib/routes';

export function GiftAccountPage() {
    const t = useTranslations('GiftsPage');
    const giftCopy = useActiveModuleCopy('wishlist');
    const { eventId } = useEventRouteContext();
    const account = useGiftAccount(eventId);
    const editor = useGiftAccountEditor(eventId);
    const wishlistReadable = useModuleReadableForSetup(eventId, 'wishlist');
    const upgradeHref = usePlanUpgradeHref(eventId);

    // Only a finished fetch decides between details, setup and the empty state.
    const isLoaded = account.isSuccess;
    // The account is where guests send money, so only the main host may set or
    // change it (the server answers 4019 otherwise). Co-hosts see it as guests do.
    const canEdit = useIsPrimaryHost();

    if (!wishlistReadable) {
        return (
            <ModuleUnavailableState
                backHref={routes.events.feed(eventId)}
                backLabel={t('goBack')}
                body={t('unavailableBody')}
                icon={Gift}
                iconClassName="text-rose-500"
                title={t('unavailableTitle')}
                upgradeHref={upgradeHref}
            />
        );
    }

    // Header
    return (
        <ModulePageShell
            maxWidth="xl"
            title={giftCopy.name}
            icon={Gift}
            iconClassName="text-rose-500"
            showTitleIcon={false}
            backLabel={t('goBack')}
            backHref={routes.events.feed(eventId)}
            className="pb-0 lg:pb-0"
        >
            {/* Details */}
            {isLoaded && account.data && !editor.isEditing && (
                <GiftAccountDetails account={account.data} onEditAction={canEdit ? editor.startEditing : undefined} />
            )}

            {/* Edit */}
            {isLoaded && account.data && canEdit && editor.isEditing && (
                <GiftAccountForm
                    account={account.data}
                    onSubmitAction={editor.submit}
                    isSaving={editor.isSaving}
                    invalidIban={editor.invalidIban}
                    onCancelAction={editor.stopEditing}
                    onRemoveAction={editor.openRemove}
                    className="pt-4 pb-8"
                />
            )}

            {/* Setup */}
            {isLoaded && !account.data && canEdit && (
                <GiftAccountSetupForm onSubmitAction={editor.submit} isSaving={editor.isSaving} invalidIban={editor.invalidIban} />
            )}

            {/* Empty */}
            {isLoaded && !account.data && !canEdit && (
                <ToolEmptyState
                    title={t('emptyTitle')}
                    body={t('emptyMember')}
                    iconSrc="/icons/present.svg"
                    iconFrame="plain"
                    iconAreaClassName="h-28 w-28"
                    className="flex min-h-[calc(100dvh-7.5rem)] flex-col justify-center pt-16"
                />
            )}

            {account.isLoading && <GiftAccountSkeleton />}
            {account.error && <p className="py-16 text-center text-sm text-rose-600">{t('loadError')}</p>}

            {/* Remove confirmation */}
            <ConfirmActionModal
                open={editor.removeOpen}
                onCloseAction={editor.closeRemove}
                onConfirmAction={editor.confirmRemove}
                title={t('removeTitle')}
                body={t('removeBody')}
                confirmLabel={t('remove')}
                cancelLabel={t('cancel')}
                isConfirming={editor.isRemoving}
            />
        </ModulePageShell>
    );
}
