'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { useApiErrorMessage } from '@/hooks/useApiErrorMessage';
import { useCoverUpload } from '@/hooks/useEventWriting';
import type { SetupCover } from '@/hooks/useInvitationSetupDraft';
import type { EventWriter } from '@/lib/eventWriter';

type CoverInput = {
    eventId: string;
    // What the photo goes back to when the new one doesn't upload.
    saved: SetupCover | null;
    setCover: (cover: SetupCover | null) => void;
    writer?: EventWriter;
};

// The setup wizard's cover photo: shown from the host's own file while it uploads. It lives as long as the wizard, so
// going back a step doesn't lose it.
export function useInvitationSetupCover({ eventId, saved, setCover, writer }: CoverInput) {
    const { mutate, isPending: uploading } = useCoverUpload(writer);
    const describe = useApiErrorMessage();
    const [error, setError] = useState<string | null>(null);
    const urls = useRef<string[]>([]);

    useEffect(() => {
        const made = urls.current;
        return () => made.forEach((url) => URL.revokeObjectURL(url));
    }, []);

    const pick = useCallback(
        (file: File) => {
            const url = URL.createObjectURL(file);
            urls.current.push(url);
            setError(null);
            setCover({ url, media: null });
            mutate(
                { eventId, file, context: 'COVER' },
                {
                    onSuccess: (media) => setCover({ url, media }),
                    onError: (failure) => {
                        setCover(saved);
                        setError(describe(failure));
                    },
                },
            );
        },
        [describe, eventId, mutate, saved, setCover],
    );

    return { pick, uploading, error };
}
