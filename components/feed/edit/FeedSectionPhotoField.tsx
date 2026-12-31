'use client';

import { useTranslations } from 'next-intl';

import { FeedPhotoButton } from '@/components/feed/edit/FeedPhotoButton';
import { SettingsHint } from '@/components/saveMyDate/editor/settings/SettingsControls';
import { usePhotoProblemText } from '@/hooks/usePhotoProblemText';
import type { PhotoProblem } from '@/lib/invitation/photoUpload';

type FeedSectionPhotoFieldProps = {
    uploading: boolean;
    // Why the picked photo isn't in the section; null when nothing went wrong.
    problem: PhotoProblem | null;
    onPhoto: (file: File) => void;
};

// Adds a photo in a Save my date section.
export function FeedSectionPhotoField({ uploading, problem, onPhoto }: FeedSectionPhotoFieldProps) {
    const describe = usePhotoProblemText();
    const tFeed = useTranslations('FeedEditor');

    return (
        <div className="flex flex-col gap-1.5">
            <FeedPhotoButton label={tFeed('addPhoto')} uploading={uploading} onPick={onPhoto} />
            {problem && <SettingsHint tone="error">{describe(problem)}</SettingsHint>}
        </div>
    );
}
