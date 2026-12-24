'use client';

import { ThemeFeedEditor } from '@/components/admin/saveMyDate/themes/ThemeFeedEditor';
import { InvitationEditorError, InvitationEditorLoading } from '@/components/saveMyDate/editor/InvitationEditorStatus';
import { useThemeFeedEditSource } from '@/hooks/useThemeFeedEditSource';

type ThemeFeedPageProps = { themeId: string; prefetched?: boolean };

// The sample feed covers the admin's frame, like the theme editor. Cancel and Save go back to the themes.
export default function ThemeFeedPage({ themeId, prefetched }: ThemeFeedPageProps) {
    const { dto, feed, source, isError, loadId, retry, done } = useThemeFeedEditSource(themeId, { prefetched });

    return (
        <div className="fixed inset-0 z-[25] overflow-y-auto">
            {dto && feed && source ? (
                <ThemeFeedEditor key={loadId} theme={dto} feed={feed} source={source} onDone={done} />
            ) : isError ? (
                <InvitationEditorError subject="theme" onRetry={retry} />
            ) : (
                <InvitationEditorLoading />
            )}
        </div>
    );
}
