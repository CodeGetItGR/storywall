'use client';

import { UploadConsentDialog } from '@/components/feed/visitor/UploadConsentDialog';
import { VisitorEditor } from '@/components/feed/visitor/VisitorEditor';
import { VisitorGuide } from '@/components/feed/visitor/VisitorGuide';
import { VisitorPublish } from '@/components/feed/visitor/VisitorPublish';
import { useVisitorGuide } from '@/hooks/useVisitorGuide';
import { useVisitorTrial } from '@/hooks/useVisitorTrial';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';
import { SignedOutEventProvider } from '@/providers/SignedOutEventProvider';

type VisitorDesignProps = Parameters<typeof useVisitorTrial>[0] & {
    // With everything saved, and the invitation on the account when there is one.
    onPublish: () => void;
};

// A visitor's invitation, open: the setup guide until it is closed or finished, then the editor.
export function VisitorDesign({ onPublish, ...input }: VisitorDesignProps) {
    const trial = useVisitorTrial(input);
    const { guide, close, reopen } = useVisitorGuide(trial);

    return (
        <>
            <SignedOutEventProvider>
                <FeedEditorFlagProvider enabled>
                    {/* Guide, or editor */}
                    {guide ? (
                        <VisitorGuide trial={trial} startOn={guide.startOn} onClose={close} onPublish={onPublish} />
                    ) : (
                        <VisitorEditor trial={trial} guide={reopen} onPublish={onPublish} />
                    )}
                    {/* Before the first photo */}
                    {trial.consent && <UploadConsentDialog {...trial.consent} />}
                </FeedEditorFlagProvider>
            </SignedOutEventProvider>
            {/* Plan, account and payment */}
            <VisitorPublish trial={trial} onLost={input.onLost} />
        </>
    );
}
