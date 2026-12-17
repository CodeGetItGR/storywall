'use client';

import { ChevronDown, Eye, GripVertical } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { EditorTourToolRow } from '@/components/saveMyDate/editor/tour/EditorTourToolRow';

// The feed tour's section tools step: a block's tools in the order edit mode draws them. Its settings are in the
// dropdown, so they have no row of their own.
export function FeedTourBlockToolRows() {
    const t = useTranslations('InvitationEditor.sections');

    return (
        <ul className="mt-3 border-t border-[#eceef1]">
            <EditorTourToolRow icon={<Eye aria-hidden="true" />} label={t('hide')} />
            <EditorTourToolRow icon={<GripVertical aria-hidden="true" />} label={t('drag')} />
            <EditorTourToolRow icon={<ChevronDown aria-hidden="true" />} label={t('options')} />
        </ul>
    );
}
