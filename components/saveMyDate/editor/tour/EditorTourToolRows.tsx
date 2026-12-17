'use client';

import { ChevronDown, Eye, GripVertical, Settings2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { EditorTourToolRow } from '@/components/saveMyDate/editor/tour/EditorTourToolRow';

// The section tools step: each tool's button with its name, in the order the section's toolbar shows them.
export function EditorTourToolRows() {
    const t = useTranslations('InvitationEditor');

    return (
        <ul className="mt-3 border-t border-[#eceef1]">
            <EditorTourToolRow icon={<Eye aria-hidden="true" />} label={t('sections.hide')} />
            <EditorTourToolRow icon={<Settings2 aria-hidden="true" />} label={t('sectionSettings.open')} />
            <EditorTourToolRow icon={<GripVertical aria-hidden="true" />} label={t('sections.drag')} />
            <EditorTourToolRow icon={<ChevronDown aria-hidden="true" />} label={t('sections.options')} />
        </ul>
    );
}
