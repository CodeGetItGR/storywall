'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { SetupArea } from '@/components/feed/setup/SetupFields';
import { useInvitationSetupSection } from '@/hooks/useInvitationSetupSection';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';

// The couple's story, in their words.
export function StoryForm({ wizard }: SetupFormProps) {
    const t = useTranslations('StoryAvatar');
    const { section, edit } = useInvitationSetupSection(wizard.draft, 'ourStoryProposal');
    const change = useCallback(
        (value: string) =>
            edit(({ data }) => {
                    data.block1Body = value;
                }),
        [edit],
    );

    return <SetupArea label={t('yourStory')} part="block1Body" value={section?.data.block1Body ?? ''} onChange={change} maxLength={5000} />;
}
