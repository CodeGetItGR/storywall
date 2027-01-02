'use client';

import { ThemePreviewInvitation } from '@/components/event/create/wizard/theme/ThemePreviewInvitation';
import { InvitationFooter } from '@/components/feed/InvitationFooter';
import { useThemeDemo } from '@/hooks/useThemeDemo';
import type { InvitationThemePublicDto } from '@/lib/invitation/themePreview';

type ThemeDemoPageProps = {
    theme: InvitationThemePublicDto;
    // When the sample event starts: worked out on the server, so both sides draw the same date.
    startAt: string;
};

export default function ThemeDemoPage({ theme, startAt }: ThemeDemoPageProps) {
    const { event, layout } = useThemeDemo(theme, startAt);

    return (
        <main className="h-full overflow-y-auto">
            {/* Invitation */}
            <ThemePreviewInvitation event={event} layout={layout} endLine={<InvitationFooter />} />
        </main>
    );
}
