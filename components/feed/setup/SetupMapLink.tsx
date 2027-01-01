'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useId } from 'react';

import { SetupField } from '@/components/feed/setup/SetupFields';
import { documentLink } from '@/lib/invitation/documentLink';

type SetupMapLinkProps = {
    // Whose it is, where a form has a few.
    group?: string;
    part: string;
    value: string;
    onChange: (value: string) => void;
    className?: string;
};

// The host's own map link of a place, under its address.
export function SetupMapLink({ className, ...field }: SetupMapLinkProps) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    const hintId = useId();
    const check = useCallback((value: string) => (documentLink(value) === null ? t('invalidLink') : null), [t]);

    return (
        <div className={className}>
            <SetupField
                {...field}
                inputMode="url"
                label={t('mapLink')}
                check={check}
                maxLength={2000}
                autoCapitalize="none"
                spellCheck={false}
                aria-describedby={hintId}
            />
            <p id={hintId} className="mt-1 text-[13px] leading-snug text-ink-muted">
                {t('mapHint')}
            </p>
        </div>
    );
}
