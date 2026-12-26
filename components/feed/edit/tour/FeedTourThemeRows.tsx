'use client';

import { Type } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { EditorTourToolRow } from '@/components/saveMyDate/editor/tour/EditorTourToolRow';

// The feed tour's Themes step (KAN-343): the font style, which the Theme sheet draws right under the picked design.
export function FeedTourThemeRows() {
    const t = useTranslations('InvitationEditor.themeStyle');

    return (
        <ul className="mt-3 border-t border-[#eceef1]">
            <EditorTourToolRow icon={<Type aria-hidden="true" />} label={t('fontStyle')} />
        </ul>
    );
}
