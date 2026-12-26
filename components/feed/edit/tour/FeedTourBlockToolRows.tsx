'use client';

import { Eye, GripVertical, Settings, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { EditorTourToolRow } from '@/components/saveMyDate/editor/tour/EditorTourToolRow';

// The feed tour's section tools step: a block's tools in the order edit mode draws them, its settings on the
// bar, then the height bar on its bottom edge when the page has one (KAN-343).
export function FeedTourBlockToolRows({ heightBar }: { heightBar: boolean }) {
    const t = useTranslations('InvitationEditor');

    return (
        <ul className="mt-3 border-t border-[#eceef1]">
            <EditorTourToolRow icon={<X aria-hidden="true" />} label={t('sections.delete')} />
            <EditorTourToolRow icon={<Eye aria-hidden="true" />} label={t('sections.hide')} />
            <EditorTourToolRow icon={<GripVertical aria-hidden="true" />} label={t('sections.drag')} />
            <EditorTourToolRow icon={<Settings aria-hidden="true" />} label={t('sectionSettings.open')} />
            {heightBar && (
                <EditorTourToolRow
                    // The bar as the block draws it (CanvasHandle's bar), smaller.
                    icon={<span aria-hidden="true" className="block h-2 w-6 rounded-md bg-[#8e949c]" />}
                    label={t('handles.sectionHeight')}
                />
            )}
        </ul>
    );
}
