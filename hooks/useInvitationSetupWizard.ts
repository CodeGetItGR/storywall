'use client';

import { useRouter } from 'next/navigation';
import { type SubmitEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { useStore } from 'zustand';

import { useDraftPhotoRoom } from '@/hooks/useDraftPhotoRoom';
import { useFeedPhotoUploads } from '@/hooks/useFeedPhotoUploads';
import { useFeedThemeTarget } from '@/hooks/useFeedThemeTarget';
import { useInvitationSetupCover } from '@/hooks/useInvitationSetupCover';
import type { SetupLayout } from '@/hooks/useInvitationSetupDraft';
import { useInvitationSetupDraft } from '@/hooks/useInvitationSetupDraft';
import { useInvitationSetupMark } from '@/hooks/useInvitationSetupMark';
import { useInvitationSetupPartner } from '@/hooks/useInvitationSetupPartner';
import { useInvitationSetupPriced } from '@/hooks/useInvitationSetupPriced';
import { type SetupRoleInput, useInvitationSetupRole } from '@/hooks/useInvitationSetupRole';
import { useInvitationSetupSaves } from '@/hooks/useInvitationSetupSaves';
import { useInvitationSetupSchedule } from '@/hooks/useInvitationSetupSchedule';
import { useInvitationSetupSwitchTip } from '@/hooks/useInvitationSetupSwitchTip';
import { useOverlayHistory } from '@/hooks/useOverlayHistory';
import type { PricedExtrasSource } from '@/hooks/usePricedExtras';
import { useUnsavedChangesWarning } from '@/hooks/useUnsavedChangesWarning';
import type { EventDetailResponseDto, EventGiftAccountResponseDto, EventSessionResponseDto } from '@/lib/api/types';
import type { EventWriter } from '@/lib/eventWriter';
import type { InvitationSection } from '@/lib/invitation/sections';
import type { PricedExtraId } from '@/lib/invitationExtras';
import { setupConfig, type SetupExtraId, type SetupStepId, setupSteps } from '@/lib/invitationSetup/config';
import { hasBadMapLink, newReceptionTime, receptionSession } from '@/lib/invitationSetup/eventValues';
import {
    dropExtras,
    dropToolBlocks,
    extraFormSection,
    extraModule,
    holdsHostWork,
    isExtraAvailable,
    isToggleOnly,
    setPartnerNames,
    showExtra,
} from '@/lib/invitationSetup/extras';
import type { ParentNames } from '@/lib/invitationSetup/parentNames';
import { dropEmptyItems, dropEmptyPeople, type SetupListType, type SetupPartner } from '@/lib/invitationSetup/sectionEdits';

export type SetupWizardInput = {
    event: EventDetailResponseDto;
    layout: SetupLayout;
    sessions: EventSessionResponseDto[];
    account: EventGiftAccountResponseDto | null;
    // The gift account is the primary host's only; with a writer, anyone's.
    canEditAccount: boolean;
    // null: the host isn't asked for their role.
    role: SetupRoleInput | null;
    // Whether the feed has the Invitation | Social Feed switch.
    hasSwitch: boolean;
    onClose: () => void;
    // The step it opens on; absent: the first.
    startOn?: SetupStepId;
    // Where everything is saved when there is no event yet. Then nothing that takes an account is asked: no role, no
    // partner and no Quiz & Polls.
    writer?: EventWriter;
    // The extras that cost more, in the last step; null: none is sold.
    priced?: PricedExtrasSource | null;
};

export type SetupPlacePart = 'date' | 'ceremony' | 'reception';

// The rows of a list left empty are dropped once its form or step closes.
const LISTS: Partial<Record<SetupExtraId | SetupStepId, SetupListType>> = { faq: 'faq', stay: 'accommodation', graduates: 'feedCover' };
const PEOPLE = { sponsors: 'weddingSponsors', godparents: 'godparents' } as const;

// Where the host is in the setup wizard, and what each button of its bar does there. The main button saves and moves
// on; Back and the phone's Back go one level up, keeping what was typed; Skip puts the step back as saved.
export function useInvitationSetupWizard(input: SetupWizardInput) {
    const { event, layout, sessions, account, canEditAccount, role: roleInput, hasSwitch, onClose, startOn, writer, priced = null } = input;
    const router = useRouter();
    const draft = useInvitationSetupDraft({ event, layout, sessions, account });
    const saves = useInvitationSetupSaves({ draft, account, writer });
    const theme = useFeedThemeTarget(draft.saved.layout.themeSlug);
    const { store, context, ticked, setTicked, values, change, document } = draft;
    const { saving, isBusy, clearError } = saves;
    const role = useInvitationSetupRole({ eventId: event.id, input: roleInput, isBusy, onChange: clearError });
    const partner = useInvitationSetupPartner({ event, isBusy, onChange: clearError });
    const schedule = useInvitationSetupSchedule(draft.saved.event, values);
    const room = useDraftPhotoRoom(event, store);
    const photos = useFeedPhotoUploads({
        eventId: event.id,
        store,
        remember: draft.remember,
        sendPhoto: writer?.sendPhoto,
        hasRoomIn: room?.hasRoomIn,
    });
    const cover = useInvitationSetupCover({ eventId: event.id, saved: draft.saved.cover, setCover: draft.setCover, writer });
    const photosUploading = useStore(photos.uploads, (state) => Object.keys(state.uploads).length > 0);
    const uploading = cover.uploading || photosUploading;

    const config = setupConfig(event.eventType);
    // As they were when the wizard opened: an answer empties its question, and the step stays.
    const [steps] = useState(() =>
        setupSteps(event.eventType, { role: !writer && roleInput !== null, partner: !writer && Boolean(event.partnerBrandingPrompt) }),
    );
    const isTrial = writer !== undefined;
    const extras = useMemo(
        () => (config?.extras ?? []).filter((id) => !(isTrial && id === 'quizPolls') && isExtraAvailable(document, id, context)),
        [config, context, document, isTrial],
    );
    const [index, setIndex] = useState(() => (startOn ? Math.max(0, steps.indexOf(startOn)) : 0));
    const [form, setForm] = useState<SetupExtraId | null>(null);
    // The extra last opened or ticked: the picture shows it, and its tile gets the focus back.
    const [current, setCurrent] = useState<SetupExtraId | null>(null);
    // The couple's parents as typed: the invitation has one text a side, which can't say whose name a lone one is.
    const [typedParents, setTypedParents] = useState<Partial<Record<SetupPartner, ParentNames>>>({});
    // The part of the place step the host is in: the picture keeps it in view.
    const [part, setPart] = useState<SetupPlacePart>('date');
    const [preview, setPreview] = useState(false);
    const [ready, setReady] = useState(false);
    const showsSwitchTip = useInvitationSetupSwitchTip(ready && hasSwitch);
    const [askReception, setAskReception] = useState(false);
    // What a yes in the leave dialog does; null while it is closed.
    const [onLeave, setOnLeave] = useState<(() => void) | null>(null);
    const step: SetupStepId = steps[index];
    const isLast = index === steps.length - 1;

    const mark = useInvitationSetupMark(event, role.askedMemberId, writer);

    const go = useCallback(
        (to: number) => {
            clearError();
            setIndex(to);
        },
        [clearError],
    );
    const goOn = useCallback(() => {
        if (isLast) setReady(true);
        else go(index + 1);
    }, [go, index, isLast]);

    const dropEmptyRows = useCallback(() => {
        // A photo may be on its way to a row with nothing else in it.
        if (photosUploading) return;
        const { document: now, sync } = store.getState();
        if (form === 'sponsors' || form === 'godparents') {
            const people = extraFormSection(now, PEOPLE[form]);
            if (people) sync(dropEmptyPeople(people.id, form));
            return;
        }
        const type = LISTS[form ?? step];
        const section = type && extraFormSection(now, type);
        if (type && section) sync(dropEmptyItems(section.id, type));
    }, [form, photosUploading, step, store]);

    const closeForm = useCallback(() => {
        dropEmptyRows();
        clearError();
        setForm(null);
    }, [clearError, dropEmptyRows]);

    // --- Extras ---

    const canOpen = useCallback(
        (id: SetupExtraId) =>
            !isToggleOnly(store.getState().document, id, context) && (id !== 'gift' || !extraModule(id, context) || canEditAccount || isTrial),
        [canEditAccount, context, isTrial, store],
    );

    // Until the end, what the host typed waits hidden for another tap.
    const untick = useCallback(
        (id: SetupExtraId) => {
            store.getState().sync(dropExtras([id], context, (section) => holdsHostWork(section, context, values.names)));
            setTicked((now) => now.filter((item) => item !== id));
        },
        [context, setTicked, store, values.names],
    );

    // A tap on a tile adds the extra and opens its form; a second one opens the form again. Without a form it only
    // comes and goes.
    const tapExtra = useCallback(
        (id: SetupExtraId) => {
            if (isBusy()) return;
            setCurrent(id);
            const on = ticked.includes(id);
            const opens = canOpen(id);
            if (on && !opens) {
                untick(id);
                return;
            }
            if (!on) {
                store.getState().sync(showExtra(id, context, theme));
                store.getState().sync(setPartnerNames(values.names, values.names, context, { couple: id === 'couple' }));
                setTicked((now) => extras.filter((item) => item === id || now.includes(item)));
            }
            if (opens) setForm(id);
        },
        [canOpen, context, extras, isBusy, setTicked, store, theme, ticked, untick, values.names],
    );

    const removeExtra = useCallback(() => {
        if (!form || isBusy()) return;
        untick(form);
        closeForm();
    }, [closeForm, form, isBusy, untick]);

    // The extras that cost more. The guest book is a section like the free ones, so a tap on it does the same.
    const setPricedBlock = useCallback(
        (module: 'wishbook' | 'gallery') => {
            if (module === 'wishbook') tapExtra('wishbook');
            else store.getState().sync(dropToolBlocks(module));
        },
        [store, tapExtra],
    );
    const pricedExtras = useInvitationSetupPriced({ priced, document, setBlock: setPricedBlock, writer });
    const { items: pricedItems, onPick: pickPriced, saveWith: saveWithPicks, restore: restorePicks } = pricedExtras;
    const freeExtras = useMemo(
        () => (pricedItems.some(({ id }) => id === 'wishbook') ? extras.filter((id) => id !== 'wishbook') : extras),
        [extras, pricedItems],
    );

    // --- Close ---

    const dirty = draft.dirty || role.dirty || partner.dirty || pricedExtras.dirty;
    const unsaved = !ready && (dirty || uploading);
    const close = useCallback(() => {
        if (isBusy()) return;
        const leave = () => {
            // The partner step comes after the invitation, which has its mark by then.
            if (!ready && step !== 'partner') mark('closed');
            onClose();
        };
        if (unsaved) setOnLeave(() => leave);
        else leave();
    }, [isBusy, mark, onClose, ready, step, unsaved]);
    const leave = useCallback(() => {
        setOnLeave(null);
        onLeave?.();
    }, [onLeave]);
    const stay = useCallback(() => setOnLeave(null), []);
    useUnsavedChangesWarning(unsaved);

    // --- Back ---

    const back = useCallback(() => {
        if (isBusy()) return;
        if (preview) setPreview(false);
        else if (form) closeForm();
        else if (index > 0 && !ready) {
            dropEmptyRows();
            go(index - 1);
        }
    }, [closeForm, dropEmptyRows, form, go, isBusy, index, preview, ready]);

    // The phone's Back closes the layer it was given, so the layer is put straight back while the wizard stays open.
    const [reopenBack, setReopenBack] = useState(false);
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- the layer stays closed for one commit, so it registers again and pushes a fresh history entry.
        if (reopenBack) setReopenBack(false);
    }, [reopenBack]);
    const phoneBack = useCallback(() => {
        setReopenBack(true);
        if (preview || form || (index > 0 && !ready)) back();
        else close();
    }, [back, close, form, index, preview, ready]);
    useOverlayHistory(onLeave === null && !askReception && !reopenBack, phoneBack);

    // --- The main button and Skip ---

    // What wasn't picked isn't in the invitation (owner, 2026-12-27). Only something the host had written before the wizard
    // opened stays, hidden.
    const { opened } = draft;
    const saveExtrasStep = useCallback(async () => {
        const hadWritten = ({ id }: InvitationSection) => {
            const before = opened.document.sections.find((section) => section.id === id);
            return before !== undefined && holdsHostWork(before, context, opened.names);
        };
        const left = extras.filter((id) => !ticked.includes(id));
        store.getState().sync(dropExtras(left, context, hadWritten));
        store.getState().sync(setPartnerNames(values.names, values.names, context, { couple: ticked.includes('couple') }));
        return saves.saveExtras(saveWithPicks);
    }, [context, extras, opened, saves, saveWithPicks, store, ticked, values.names]);
    const finish = useCallback(async () => {
        if (!(await saveExtrasStep())) return;
        mark('done');
        goOn();
    }, [goOn, mark, saveExtrasStep]);

    // On a paid event a tap opens the payment, with the step finished first: the ticks are the host's choice from then on, and
    // the guide doesn't ask for them again after the payment.
    const tapPriced = useCallback(
        async (id: PricedExtraId) => {
            if (isBusy()) return;
            const href = pricedItems.find((item) => item.id === id)?.href;
            if (!href) pickPriced(id);
            else if (!uploading && (await saveExtrasStep())) {
                mark('done');
                router.push(href);
            }
        },
        [isBusy, mark, pickPriced, pricedItems, router, saveExtrasStep, uploading],
    );

    const next = useCallback(async () => {
        if (isBusy() || uploading) return;
        if (preview) {
            setPreview(false);
            return;
        }
        if (form) {
            dropEmptyRows();
            if (await saves.saveExtras(saveWithPicks)) setForm(null);
            return;
        }
        if (step === 'extras') {
            await finish();
            return;
        }
        if (step === 'place' && (schedule.problem || hasBadMapLink(values))) return;
        dropEmptyRows();
        const { run, saveNames, savePlaces, savePhoto, saveInvitation } = saves;
        const save = {
            role: () => run(role.save, role.describe),
            names: saveNames,
            place: savePlaces,
            photo: savePhoto,
            graduates: saveInvitation,
            text: saveInvitation,
            partner: () => run(partner.save, partner.describe),
        }[step];
        if (await save()) goOn();
    }, [dropEmptyRows, finish, form, goOn, isBusy, partner, preview, role, saveWithPicks, saves, schedule.problem, step, uploading, values]);

    const submit = useCallback(
        (event: SubmitEvent<HTMLFormElement>) => {
            event.preventDefault();
            void next();
        },
        [next],
    );

    const { restore } = draft;
    const skip = useCallback(() => {
        if (isBusy() || uploading || form) return;
        if (step === 'role') role.restore();
        else if (step === 'partner') partner.restore();
        else restore(step);
        setPreview(false);
        if (step === 'extras') restorePicks();
        // Nothing was chosen here, so the next visit doesn't take what is shown for the host's choice.
        if (step === 'extras') mark('closed');
        goOn();
    }, [form, goOn, isBusy, mark, partner, restore, restorePicks, role, step, uploading]);

    // Escape closes what is on top; from a step, the wizard.
    const dismiss = useCallback(() => (preview || form ? back() : close()), [back, close, form, preview]);

    const togglePreview = useCallback(() => setPreview((shown) => !shown), []);

    // --- Reception ---

    const existingReception = receptionSession(event.eventType, draft.saved.sessions);
    const toggleReception = useCallback(() => {
        if (values.reception) {
            if (existingReception) setAskReception(true);
            else change({ reception: null });
            return;
        }
        change({ reception: draft.savedValues.reception ?? { time: newReceptionTime(event.eventType, values.time), name: '', address: '', mapLink: '' } });
    }, [change, draft.savedValues.reception, event.eventType, existingReception, values.reception, values.time]);
    const deleteReception = useCallback(() => {
        setAskReception(false);
        change({ reception: null });
    }, [change]);
    const keepReception = useCallback(() => setAskReception(false), []);

    return {
        draft,
        role,
        partner,
        schedule,
        photos,
        cover,
        steps,
        index,
        step,
        isLast,
        extras: freeExtras,
        priced: { heading: pricedExtras.heading, items: pricedItems, total: pricedExtras.total },
        form,
        current,
        typedParents,
        setTypedParents,
        part,
        setPart,
        asksReception: Boolean(config?.receptionTime),
        preview,
        ready,
        showsSwitchTip,
        saving,
        uploading,
        error: saves.error,
        back,
        next,
        submit,
        skip,
        close,
        dismiss,
        togglePreview,
        tapExtra,
        tapPriced,
        removeExtra,
        leaving: onLeave !== null,
        leave,
        stay,
        askReception,
        toggleReception,
        deleteReception,
        keepReception,
        canGoBack: preview || form !== null || index > 0,
    };
}

export type InvitationSetupWizard = ReturnType<typeof useInvitationSetupWizard>;
