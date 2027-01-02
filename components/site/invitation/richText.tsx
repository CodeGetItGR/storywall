import type { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { SiteGradient } from '@/components/site/shared/SiteSectionHead';

// The page's words. The server reads them once and hands them to every section, so none of them travels to the browser twice.
export type InvitationText = ReturnType<typeof useTranslations<'SiteInvitation'>>;

export const INVITATION_RICH = {
    b: (chunks: ReactNode) => <b>{chunks}</b>,
    br: () => <br />,
    g: (chunks: ReactNode) => <SiteGradient>{chunks}</SiteGradient>,
};
