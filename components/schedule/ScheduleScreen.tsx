'use client';

import { Calendar } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

import { ScheduleEditorSheet } from '@/app/(main)/(app)/(event)/events/[eventId]/tools/schedule/components/ScheduleEditorSheet';
import { ScheduleEmptyState } from '@/app/(main)/(app)/(event)/events/[eventId]/tools/schedule/components/ScheduleEmptyState';
import { ScheduleSessionsList } from '@/app/(main)/(app)/(event)/events/[eventId]/tools/schedule/components/ScheduleSessionsList';
import { useEventRouteContext } from '@/components/routing/EventRouteGate';
import { ScheduleEditSessionsTable } from '@/components/schedule/ScheduleEditSessionsTable';
import { SchedulePageSkeleton } from '@/components/schedule/ScheduleSkeletons';
import { ModuleNotice } from '@/components/tools/ModuleNotice';
import { ModulePageShell } from '@/components/tools/ModulePageShell';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import { useApiErrorMessage } from '@/hooks/useApiErrorMessage';
import { useCanEditSchedule } from '@/hooks/useCanEditSchedule';
import { useCreateEventSession, useDeleteEventSession, useEventSessions, useUpdateEventSession } from '@/hooks/useEventSessions';
import { useActiveModuleCopy } from '@/hooks/useModuleCopy';
import { useScheduleSessionLimit } from '@/hooks/useScheduleSessionLimit';
import type { EventSessionResponseDto } from '@/lib/api/types';
import { getCreateEventCatalogEntry } from '@/lib/createEventCatalog';
import { toDatetimeLocalValue } from '@/lib/datetime';
import { isDraftWithInvitation } from '@/lib/draftInvitation';
import { eventHomeHref } from '@/lib/eventCapabilities';
import { hostsScheduleAvailable, isEventWritable } from '@/lib/eventLifecycle';
import { routes } from '@/lib/routes';
import type { ScheduleRowDefinition } from '@/lib/sessionManagement';
import { cn } from '@/lib/utils';

export function ScheduleScreen() {
    const { activeEvent, eventId, isHost } = useEventRouteContext();
    const t = useTranslations('SchedulePage');
    const scheduleCopy = useActiveModuleCopy('schedule');
    const tCreateEvent = useTranslations('CreateEventPage');
    const toErrorMessage = useApiErrorMessage();
    const locale = useLocale();
    const searchParams = useSearchParams();
    // The invitation's schedule is filled in before the event is paid too.
    const isSetup = isDraftWithInvitation(activeEvent);
    const canWrite = isEventWritable(activeEvent?.status) || isSetup;
    const scheduleModule = activeEvent?.modules.find((module_) => module_.moduleKey === 'schedule');
    const scheduleEnabled = scheduleModule?.isAvailable ?? false;
    // Save my date opens the schedule to its host, for the invitation (KAN-328); guests still need the Schedule module.
    const hostScheduleEnabled = hostsScheduleAvailable(activeEvent?.modules) || isSetup;
    // Hosts, and planners while their access is open.
    const canEdit = useCanEditSchedule(eventId, isHost);
    const canManageSchedule = canEdit && canWrite && hostScheduleEnabled;

    const { data: loadedSessions = [], isLoading: isLoadingSessions } = useEventSessions(eventId);
    // A guest without the Schedule module sees the page as before: no sessions.
    const showsSessions = canEdit || scheduleEnabled;
    const sessions = useMemo(() => (showsSessions ? loadedSessions : []), [loadedSessions, showsSessions]);
    // The limit reads the host-only usage endpoint; for a planner the server's own 409 still applies.
    const { atSessionLimit, sessionLimitMessage } = useScheduleSessionLimit(eventId, canManageSchedule && isHost, sessions.length);
    const canAddSession = canManageSchedule && !atSessionLimit;
    const createSession = useCreateEventSession();
    const [viewMode, setViewMode] = useState<'public' | 'edit'>(() => (searchParams.has('section') ? 'edit' : 'public'));
    const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
    const [editorOpen, setEditorOpen] = useState(false);
    const [creatingSecondary, setCreatingSecondary] = useState(false);
    const [prefillTitle, setPrefillTitle] = useState<string | undefined>(undefined);
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<EventSessionResponseDto | null>(null);
    const updateSession = useUpdateEventSession(editingSessionId ?? '', eventId ?? '');
    const deleteSession = useDeleteEventSession(eventId ?? '');

    const defaultStartAt = activeEvent ? toDatetimeLocalValue(activeEvent.schedule.startAt) : '';
    const editingSession = useMemo(
        () => (editingSessionId ? (sessions.find((session) => session.id === editingSessionId) ?? null) : null),
        [editingSessionId, sessions],
    );

    function openCreateEditor() {
        if (!canAddSession) return;
        setDeleteError(null);
        setEditingSessionId(null);
        setCreatingSecondary(false);
        setPrefillTitle(undefined);
        setEditorOpen(true);
    }

    async function restoreMainSession(definition: ScheduleRowDefinition) {
        if (!eventId || createSession.isPending) return;
        setDeleteError(null);
        try {
            // Dates and location come from the event, so there is nothing to fill in.
            await createSession.mutateAsync({ eventId, title: tCreateEvent(definition.defaultTitleKey), displayOrder: 0, isMain: true });
        } catch (error) {
            setDeleteError(toErrorMessage(error));
        }
    }

    function openCreateManagedEditor(definition: ScheduleRowDefinition) {
        if (!canAddSession || !definition.canCreate) return;
        if (definition.role === 'main') {
            void restoreMainSession(definition);
            return;
        }
        const secondarySessionTitleKey = activeEvent ? getCreateEventCatalogEntry(activeEvent.eventType)?.secondarySessionTitleKey : undefined;
        setDeleteError(null);
        setEditingSessionId(null);
        setCreatingSecondary(Boolean(secondarySessionTitleKey && definition.role === 'secondary'));
        // A suggestion is an ordinary item with its title filled in.
        setPrefillTitle(definition.role === 'suggestion' ? tCreateEvent(definition.defaultTitleKey) : undefined);
        setEditorOpen(true);
    }

    function beginEditSession(session: EventSessionResponseDto) {
        if (!canManageSchedule) return;
        setDeleteError(null);
        setEditingSessionId(session.id);
        setCreatingSecondary(false);
        setPrefillTitle(undefined);
        setEditorOpen(true);
    }

    function closeEditor() {
        setEditorOpen(false);
        setEditingSessionId(null);
        setCreatingSecondary(false);
        setPrefillTitle(undefined);
    }

    function handleEditorOpenChange(nextOpen: boolean) {
        if (!nextOpen) {
            closeEditor();
            return;
        }

        if (canManageSchedule) setEditorOpen(true);
    }

    async function handleDeleteSession(session: EventSessionResponseDto) {
        if (!canManageSchedule) return;
        setDeleteError(null);
        setDeleteTarget(session);
    }

    async function confirmDeleteSession() {
        if (!deleteTarget || !canManageSchedule) return;

        const session = deleteTarget;
        setDeleteTarget(null);

        try {
            await deleteSession.mutateAsync(session.id);
            if (editingSessionId === session.id) {
                closeEditor();
            }
        } catch (error) {
            setDeleteError(toErrorMessage(error));
        }
    }

    function handleCloseDeleteSessionConfirm() {
        setDeleteTarget(null);
    }

    function showPublicView() {
        setViewMode('public');
    }

    function showEditView() {
        setViewMode('edit');
    }

    if (isLoadingSessions) return <SchedulePageSkeleton />;

    const secondarySessionTitleKey = activeEvent ? getCreateEventCatalogEntry(activeEvent.eventType)?.secondarySessionTitleKey : undefined;
    const secondarySessionTitle =
        secondarySessionTitleKey && tCreateEvent.has(secondarySessionTitleKey) ? tCreateEvent(secondarySessionTitleKey) : undefined;

    return (
        <ModulePageShell
            title={scheduleCopy.name}
            icon={Calendar}
            iconClassName="text-amber-500"
            backLabel={t('back')}
            backHref={activeEvent ? eventHomeHref(activeEvent) : routes.events.feed(eventId)}
            subtitle={scheduleCopy.description}
            notice={
                canEdit && !canWrite ? (
                    <ModuleNotice>{t('host.readOnly')}</ModuleNotice>
                ) : canEdit && !hostScheduleEnabled ? (
                    <ModuleNotice>{t('moduleUnavailable')}</ModuleNotice>
                ) : undefined
            }
        >
            {deleteError && <p className="mb-4 text-xs font-medium text-rose-500">{deleteError}</p>}

            {/* View toggle */}
            {canEdit && (
                <div className="mx-auto mb-5 flex w-fit rounded-full bg-surface-muted p-1">
                    <button
                        type="button"
                        onClick={showEditView}
                        className={cn(
                            'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                            viewMode === 'edit' ? 'bg-background text-ink shadow-sm' : 'text-ink-muted',
                        )}
                    >
                        {t('views.edit')}
                    </button>
                    <button
                        type="button"
                        onClick={showPublicView}
                        className={cn(
                            'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                            viewMode === 'public' ? 'bg-background text-ink shadow-sm' : 'text-ink-muted',
                        )}
                    >
                        {t('views.public')}
                    </button>
                </div>
            )}

            {/* Sessions */}
            {activeEvent && canEdit && viewMode === 'edit' ? (
                <ScheduleEditSessionsTable
                    event={activeEvent}
                    sessions={sessions}
                    canWrite={canManageSchedule}
                    canAddSession={canAddSession}
                    sessionLimitMessage={sessionLimitMessage}
                    deleteDisabled={deleteSession.isPending || !canManageSchedule}
                    onAddSession={openCreateEditor}
                    onCreateManagedSession={openCreateManagedEditor}
                    onEditSession={beginEditSession}
                    onDeleteSession={handleDeleteSession}
                />
            ) : sessions.length === 0 ? (
                <ScheduleEmptyState isHost={canEdit} canWrite={canWrite} canAddSession={canAddSession} onAddSession={openCreateEditor} />
            ) : (
                <ScheduleSessionsList sessions={sessions} eventType={activeEvent?.eventType} locale={locale} />
            )}

            {canManageSchedule && (
                <ScheduleEditorSheet
                    open={editorOpen}
                    onOpenChange={handleEditorOpenChange}
                    eventId={eventId ?? ''}
                    eventStatus={activeEvent.status}
                    sessions={sessions}
                    editingSession={editingSession}
                    defaultStartAt={defaultStartAt ?? ''}
                    createSession={createSession}
                    updateSession={updateSession}
                    secondaryPrefillTitle={creatingSecondary ? secondarySessionTitle : undefined}
                    prefillTitle={prefillTitle}
                />
            )}

            <ConfirmActionModal
                open={Boolean(deleteTarget)}
                onCloseAction={handleCloseDeleteSessionConfirm}
                onConfirmAction={confirmDeleteSession}
                title={deleteTarget ? t('host.deleteSession', { title: deleteTarget.title }) : ''}
                body={deleteTarget ? t('host.deleteConfirm') : ''}
                confirmLabel={t('host.deleteSession', { title: '' }).trim()}
                cancelLabel={t('host.cancel')}
                showCloseButton={false}
                isConfirming={deleteSession.isPending}
            />
        </ModulePageShell>
    );
}
