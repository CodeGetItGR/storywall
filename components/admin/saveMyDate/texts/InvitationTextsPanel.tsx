'use client';

import { useTranslations } from 'next-intl';

import { SaveMyDatePanelHeader } from '@/components/admin/saveMyDate/SaveMyDatePanelHeader';
import { InvitationTextDrawer } from '@/components/admin/saveMyDate/texts/InvitationTextDrawer';
import { InvitationTextsTable } from '@/components/admin/saveMyDate/texts/InvitationTextsTable';
import { InvitationThemeSegmented } from '@/components/admin/saveMyDate/themes/InvitationThemeSegmented';
import { LoadingState } from '@/components/ui/LoadingState';
import { useInvitationTextsList } from '@/hooks/useInvitationTextsList';
import { useRecordDrawer } from '@/hooks/useRecordDrawer';
import { useSaveMyDateEventTypes } from '@/hooks/useSaveMyDateEventTypes';
import { type AdminInvitationTextDto, INVITATION_TEXT_KINDS } from '@/lib/adminInvitationTexts';
import { adminErrorMessageKey } from '@/lib/adminUtils';

// Save my date → Texts: ready-made wording the invitation editor offers, per event type and language.
export function InvitationTextsPanel() {
    const t = useTranslations('AdminPage.saveMyDate.texts');
    const tAdmin = useTranslations('AdminPage');
    const tCommon = useTranslations('Common');
    const list = useInvitationTextsList();
    const eventTypes = useSaveMyDateEventTypes();
    const kindOptions = INVITATION_TEXT_KINDS.map((kind) => ({
        value: kind,
        label: t(kind === 'PHOTO_PROMPT' ? 'kinds.photoPrompt' : 'kinds.invitation'),
    }));
    const { drawer, openDrawer, openCreate, closeDrawer } = useRecordDrawer<AdminInvitationTextDto>();

    return (
        <div className="mx-auto max-w-6xl px-4 pt-5 pb-16 text-[15px] sm:px-6 lg:px-8 lg:pt-6 lg:pb-10">
            {/* Header */}
            <SaveMyDatePanelHeader title={t('title')} createLabel={t('create')} onCreateAction={openCreate} />

            {/* Kind */}
            <div className="mb-4 max-w-sm">
                <InvitationThemeSegmented label={t('kind')} options={kindOptions} value={list.kind} onChangeAction={list.setKind} fill />
            </div>

            {/* Texts */}
            <section className="rounded-xl border border-border bg-card">
                {list.isLoading && <LoadingState label={tCommon('loading')} className="justify-start p-4" />}
                {list.error && <p className="p-4 text-sm text-status-danger">{tAdmin(`errors.${adminErrorMessageKey(list.error)}`)}</p>}
                {list.isLoaded && <InvitationTextsTable groups={list.groups} eventTypeLabelOf={eventTypes.labelOf} onEditAction={openDrawer} />}
            </section>

            {/* Drawer */}
            {drawer.open && (
                <InvitationTextDrawer
                    key={drawer.token}
                    text={drawer.record}
                    texts={list.texts}
                    kind={list.kind}
                    eventTypes={eventTypes.options}
                    onCloseAction={closeDrawer}
                />
            )}
        </div>
    );
}
