'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';

import { FeedSectionColorField } from '@/components/feed/edit/FeedSectionColorField';
import type { FeedTextColorField } from '@/hooks/useFeedTextColorField';

type FeedBlockTextColorFieldProps = { field: FeedTextColorField };

// One colour for all the text of a feed block (KAN-279): Default while one is set (back to the page's), then the circles.
export function FeedBlockTextColorField({ field }: FeedBlockTextColorFieldProps) {
    const t = useTranslations('InvitationEditor');
    const labelId = useId();

    return (
        <div className="flex flex-col gap-1.5">
            <span id={labelId} className="text-[13px] leading-tight">
                {t('textColor')}
            </span>
            <FeedSectionColorField value={field.value} themeColors={field.themeColors} labelledBy={labelId} onChange={field.onChange} />
        </div>
    );
}
