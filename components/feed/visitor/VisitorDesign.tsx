'use client';

import { useCallback, useState } from 'react';

import { UploadConsentDialog } from '@/components/feed/visitor/UploadConsentDialog';
import { VisitorEditor } from '@/components/feed/visitor/VisitorEditor';
import { VisitorGuide } from '@/components/feed/visitor/VisitorGuide';
import { VisitorPublish } from '@/components/feed/visitor/VisitorPublish';
import { useVisitorTrial } from '@/hooks/useVisitorTrial';
import { opensByItself } from '@/lib/invitationSetup/opening';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';
import { SignedOutEventProvider } from '@/providers/SignedOutEventProvider';

type VisitorDesignProps = Parameters<typeof useVisitorTrial>[0] & {
    // With everything saved, and the invitation on the account when there is one.
    onPublish: () => void;
};

// A visitor's invitation, open: the setup guide until it is closed or finished, then the editor.
export function VisitorDesign({ onPublish, ...input }: VisitorDesignProps) {
    const trial = useVisitorTrial(input);
    const [guideOpen, setGuideOpen] = useState(() => opensByItself(trial.event));
    const closeGuide = useCallback(() => setGuideOpen(false), []);

    return (
        <>
            <SignedOutEventProvider>
                <FeedEditorFlagProvider enabled>
                    {/* Guide, or editor */}
                    {guideOpen ? <VisitorGuide trial={trial} onClose={closeGuide} /> : <VisitorEditor trial={trial} onPublish={onPublish} />}
                    {/* Before the first photo */}
                    {trial.consent && <UploadConsentDialog {...trial.consent} />}
                </FeedEditorFlagProvider>
            </SignedOutEventProvider>
            {/* Plan, account and payment */}
            <VisitorPublish trial={trial} onLost={input.onLost} />
        </>
    );
}
