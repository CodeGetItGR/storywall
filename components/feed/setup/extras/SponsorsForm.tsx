'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useState } from 'react';

import { SetupField } from '@/components/feed/setup/SetupFields';
import { useInvitationSetupSection } from '@/hooks/useInvitationSetupSection';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';
import { joinSponsors, splitSponsors } from '@/lib/invitationSetup/sectionEdits';

// The wedding sponsors' names, with commas between them.
export function SponsorsForm({ wizard }: SetupFormProps) {
    const t = useTranslations('SectionStart.hints');
    const { section, edit } = useInvitationSetupSection(wizard.draft, 'weddingSponsors');
    // As typed: the section keeps only the names.
    const [text, setText] = useState(() => joinSponsors(section?.data.sponsors ?? []));
    const change = useCallback(
        (value: string) => {
            setText(value);
            edit(({ data }) => {
                    data.sponsors = splitSponsors(value, data.sponsors);
                });
        },
        [edit],
    );

    return <SetupField label={t('names')} value={text} onChange={change} maxLength={1000} />;
}
