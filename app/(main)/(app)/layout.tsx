// import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { ReactNode } from 'react';

import { CreateEventDialogHost } from '@/components/event/create/wizard/CreateEventDialogHost';
import { AppShell } from '@/components/layout/AppShell';
import { showsFeedEditor } from '@/lib/feedEditorRelease';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';

export default function AppLayout({ children }: { children: ReactNode }) {
    return (
        // The phone bar lists the feed's sections on every event page (KAN-320), so the shell reads the flag too.
        <FeedEditorFlagProvider enabled={showsFeedEditor()}>
            <AppShell>
                {/*<LanguageSwitcher className="fixed top-3 right-3 z-50" />*/}
                {children}
                {/* Create wizard */}
                <CreateEventDialogHost />
            </AppShell>
        </FeedEditorFlagProvider>
    );
}
