'use client';

import { Settings2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { EditorTourToolRow } from '@/components/saveMyDate/editor/tour/EditorTourToolRow';

// The feed tour's Edit text step (KAN-343): the ready-made texts, found in the invitation text block's settings, with
// the settings icon of the block's dropdown.
export function FeedTourTextRows() {
    const t = useTranslations('FeedLayout.readyTexts');

    return (
        <ul className="mt-3 border-t border-[#eceef1]">
            <EditorTourToolRow icon={<Settings2 aria-hidden="true" />} label={t('title')} />
        </ul>
    );
}
