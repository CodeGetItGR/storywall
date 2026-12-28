'use client';

import { useQueryClient } from '@tanstack/react-query';
import { type ChangeEvent, useCallback, useEffect, useRef, useState } from 'react';

import { adminDesignKeys } from '@/hooks/useAdminDesign';
import { adminInvitationThemeKeys } from '@/hooks/useAdminInvitationThemes';
import { type AdminDesignVersionDto, designCreateRequest, designVersionRequest } from '@/lib/adminDesigns';
import type { AdminInvitationThemeAssetDto, AdminInvitationThemeDto, AdminInvitationThemeSummaryDto } from '@/lib/adminInvitationThemes';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { CheckedDesign } from '@/lib/designs/compile/checkDesignFile';
import type { DesignProblem } from '@/lib/designs/compile/problems';
import { unknownFonts } from '@/lib/designs/fonts';
import type { InvitationFontDto } from '@/lib/invitation/uploadedFonts';

const UPLOADS_AT_ONCE = 3;

export type DesignUploadState =
    | { step: 'idle' }
    | { step: 'checking' }
    // Not a zip.
    | { step: 'unreadable' }
    | { step: 'report'; problems: DesignProblem[]; fonts: string[] }
    // total: the pictures the server doesn't have yet. 0 until that is known.
    | { step: 'uploading'; done: number; total: number }
    | { step: 'failed'; error: unknown };

const themes = endpoints.admin.invitationThemes;

function pictureForm(path: string, bytes: Uint8Array<ArrayBuffer>): FormData {
    const type = path.endsWith('.webp') ? 'image/webp' : path.endsWith('.png') ? 'image/png' : 'image/jpeg';
    const body = new FormData();
    body.append('file', new File([bytes], path.replace(/^.*\//, ''), { type }));
    return body;
}

const designOf = ({ design: { details } }: CheckedDesign) => `${details?.eventType} ${details?.name}`;

// A designer's zip, from the file an admin picks to a saved version. design: the one it is a new version of, or null for
// a first upload, which makes the design too.
export function useDesignUpload({
    design,
    onSavedAction,
}: {
    design: Pick<AdminInvitationThemeDto, 'id' | 'eventType'> | null;
    onSavedAction: (designId: string, number: number) => void;
}) {
    const queryClient = useQueryClient();
    const [fileName, setFileName] = useState<string | null>(null);
    const [state, setState] = useState<DesignUploadState>({ step: 'idle' });
    // The file, once nothing is wrong with it.
    const [checked, setChecked] = useState<CheckedDesign | null>(null);
    // The design a first upload made, and what its file called it. After a failed picture, Save goes on with it instead of
    // making another, unless another design is picked by then.
    const made = useRef<{ id: string; from: string } | null>(null);
    // A file that is still being read has nothing to say once another is picked, or once the drawer is gone.
    const turn = useRef(0);
    // Set synchronously: a fast double click would otherwise make two designs.
    const isSaving = useRef(false);

    useEffect(
        () => () => {
            turn.current += 1;
        },
        [],
    );

    const check = useCallback(
        async (file: File) => {
            turn.current += 1;
            const mine = turn.current;
            const say = (next: DesignUploadState) => {
                if (turn.current === mine) setState(next);
            };
            setFileName(file.name);
            setChecked(null);
            setState({ step: 'checking' });
            try {
                // The compiler is only loaded for whoever uploads.
                const { checkDesignFile } = await import('@/lib/designs/compile/checkDesignFile');
                const result = await checkDesignFile(file, design?.eventType ?? null);
                if (!result) {
                    say({ step: 'unreadable' });
                    return;
                }
                const { pack } = result.design;
                // Asked for each time: a missing font may just have been uploaded in another tab.
                const uploaded = pack
                    ? await queryClient.fetchQuery({
                          queryKey: adminInvitationThemeKeys.fonts,
                          queryFn: () => api.get<InvitationFontDto[]>('/api/invitation-fonts/files'),
                          staleTime: 0,
                      })
                    : [];
                const fonts = pack ? unknownFonts(pack.fonts, uploaded) : [];
                if (turn.current === mine && pack && !result.problems.length && !fonts.length) setChecked(result);
                say({ step: 'report', problems: result.problems, fonts });
            } catch (error) {
                say({ step: 'failed', error });
            }
        },
        [design, queryClient],
    );

    const handleFileChange = useCallback(
        (event: ChangeEvent<HTMLInputElement>) => {
            const input = event.currentTarget;
            const file = input.files?.[0];
            // Without this the browser says nothing when the same file, mended, is picked again.
            input.value = '';
            if (file) void check(file);
        },
        [check],
    );

    const makeDesign = useCallback(
        async (from: CheckedDesign) => {
            const list = await queryClient.fetchQuery({
                queryKey: adminInvitationThemeKeys.list(),
                queryFn: () => api.get<AdminInvitationThemeSummaryDto[]>(themes.list),
            });
            const request = designCreateRequest(
                from,
                list.map(({ slug }) => slug),
            );
            const { id } = await api.post<AdminInvitationThemeDto>(themes.designs, request);
            made.current = { id, from: designOf(from) };
            return made.current;
        },
        [queryClient],
    );

    const save = useCallback(async () => {
        if (!checked || isSaving.current) return;
        isSaving.current = true;
        const mine = turn.current;
        const isGone = () => turn.current !== mine;
        setState({ step: 'uploading', done: 0, total: 0 });
        try {
            const goingOn = made.current?.from === designOf(checked) ? made.current : null;
            const { id } = design ?? goingOn ?? (await makeDesign(checked));
            const { assets } = await api.get<AdminInvitationThemeDto>(themes.byId(id));
            const there = new Set(assets.map(({ assetId }) => assetId));
            const missing = Object.entries(checked.design.files).filter(([pictureId]) => !there.has(pictureId));

            let done = 0;
            let hasFailed = false;
            const waiting = [...missing];
            const uploadNext = async () => {
                for (let next = waiting.shift(); next && !hasFailed && !isGone(); next = waiting.shift()) {
                    const [pictureId, path] = next;
                    try {
                        await api.postForm<AdminInvitationThemeAssetDto>(themes.picture(id, pictureId), pictureForm(path, checked.files.get(path)!));
                    } catch (error) {
                        hasFailed = true;
                        throw error;
                    }
                    done += 1;
                    if (!isGone() && !hasFailed) setState({ step: 'uploading', done, total: missing.length });
                }
            };
            if (missing.length && !isGone()) setState({ step: 'uploading', done, total: missing.length });
            await Promise.all(Array.from({ length: UPLOADS_AT_ONCE }, uploadNext));
            if (isGone()) return;

            const version = await api.post<AdminDesignVersionDto>(themes.versions(id), designVersionRequest(checked));
            void queryClient.invalidateQueries({ queryKey: adminDesignKeys.versions(id) });
            void queryClient.invalidateQueries({ queryKey: adminInvitationThemeKeys.detail(id) });
            if (!isGone()) onSavedAction(id, version.number);
        } catch (error) {
            if (!isGone()) setState({ step: 'failed', error });
        } finally {
            isSaving.current = false;
            // A first upload that failed later has made its design all the same.
            void queryClient.invalidateQueries({ queryKey: adminInvitationThemeKeys.list() });
        }
    }, [checked, design, makeDesign, onSavedAction, queryClient]);

    const handleSave = useCallback(() => void save(), [save]);

    return {
        fileName,
        state,
        canSave: checked !== null && state.step !== 'uploading',
        isBusy: state.step === 'uploading',
        handleFileChange,
        handleSave,
    };
}
