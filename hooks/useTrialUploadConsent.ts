'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from 'zustand';

import { useAuth } from '@/hooks/useAuth';
import { communityGuidelinesQueryKey } from '@/hooks/useCommunityGuidelinesVersion';
import { termsVersionQueryKey } from '@/hooks/useTermsVersion';
import { ERROR_CODES, getErrorCode, isGuidelinesVersionMismatchError, isTermsVersionMismatchError } from '@/lib/api/errors';
import type { TrialUploadAcceptance } from '@/lib/invitationTrial/api';
import type { TrialPhotoUploader } from '@/lib/invitationTrial/trialWriter';
import type { TrialCopy } from '@/lib/invitationTrial/workingCopy';

type Answer = TrialUploadAcceptance | null;
// changed: the documents have a newer version than the one accepted.
type Ask = { changed: boolean; answer: (answer: Answer) => void };

export type UploadConsent = { changed: boolean; onAccept: (acceptance: TrialUploadAcceptance) => void; onCancel: () => void };

const isFilePicker = (target: EventTarget | null): target is HTMLInputElement => target instanceof HTMLInputElement && target.type === 'file';

// A visitor with no account accepts the sign-up documents once, before the first photo picker opens. The answer goes with
// the photos until the server has it.
export function useTrialUploadConsent(copy: TrialCopy): { upload: TrialPhotoUploader; dialog: UploadConsent | null } {
    const queryClient = useQueryClient();
    const { isAuthenticated } = useAuth();
    const isRecorded = useStore(copy.store, ({ owned, uploadsAccepted }) => owned || uploadsAccepted);
    const isNeeded = !isAuthenticated && !isRecorded;
    const [ask, setAsk] = useState<Ask | null>(null);
    const accepted = useRef<Answer>(null);
    const asked = useRef<Promise<Answer> | null>(null);

    const request = useCallback((changed: boolean) => {
        asked.current ??= new Promise<Answer>((resolve) => {
            const answer = (given: Answer) => {
                accepted.current = given;
                asked.current = null;
                setAsk(null);
                resolve(given);
            };
            setAsk({ changed, answer });
        });
        return asked.current;
    }, []);

    // Every photo and cover button opens a file input of the page, wherever it is drawn.
    const picker = useRef<HTMLInputElement | null>(null);
    useEffect(() => {
        if (!isNeeded) return;
        const holdPicker = (event: MouseEvent) => {
            if (accepted.current || !isFilePicker(event.target)) return;
            event.preventDefault();
            picker.current = event.target;
            void request(false);
        };
        document.addEventListener('click', holdPicker, true);
        return () => document.removeEventListener('click', holdPicker, true);
    }, [isNeeded, request]);

    const upload = useCallback<TrialPhotoUploader>(
        async (image) => {
            let required = isNeeded;
            let changed = false;
            for (;;) {
                const acceptance = required ? (accepted.current ?? (await request(changed))) : undefined;
                if (acceptance === null) throw new Error('The documents were not accepted');
                try {
                    return await copy.upload({ ...image, acceptance });
                } catch (error) {
                    changed = isTermsVersionMismatchError(error) || isGuidelinesVersionMismatchError(error);
                    if (!changed && getErrorCode(error) !== ERROR_CODES.INVITATION_TRIAL_ACCEPTANCE_REQUIRED) throw error;
                    required = true;
                    accepted.current = null;
                    if (changed) {
                        await Promise.all([
                            queryClient.invalidateQueries({ queryKey: termsVersionQueryKey }),
                            queryClient.invalidateQueries({ queryKey: communityGuidelinesQueryKey }),
                        ]);
                    }
                }
            }
        },
        [copy, isNeeded, queryClient, request],
    );

    const dialog = useMemo<UploadConsent | null>(() => {
        if (!ask) return null;
        // The picker that was held opens in the same tap: browsers open one only then.
        const onAccept = (acceptance: TrialUploadAcceptance) => {
            ask.answer(acceptance);
            const held = picker.current;
            picker.current = null;
            if (held?.isConnected) held.click();
        };
        const onCancel = () => {
            picker.current = null;
            ask.answer(null);
        };
        return { changed: ask.changed, onAccept, onCancel };
    }, [ask]);

    return { upload, dialog };
}
