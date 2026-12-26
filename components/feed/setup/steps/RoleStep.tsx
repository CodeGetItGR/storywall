'use client';

import { useLocale, useTranslations } from 'next-intl';

import { SetupChoice } from '@/components/feed/setup/SetupChoice';
import { SetupField } from '@/components/feed/setup/SetupFields';
import type { Locale } from '@/i18n/config';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';
import { isOptionDisabled, optionLabel, OTHER_CHOICE } from '@/lib/memberRoles';

// The host's own role in the event: one of its roles, or their own words where it takes them.
export function RoleStep({ wizard }: SetupFormProps) {
    const t = useTranslations('MemberRoles');
    const tSetup = useTranslations('InvitationSetup');
    const locale = useLocale() as Locale;
    const { options, reload, savedKey, choice, customText, customLocked, maxLength, pick, type } = wizard.role;

    if (!options) {
        return (
            <button type="button" onClick={reload} className="min-h-11 text-start text-[15px] font-semibold text-ink underline underline-offset-4 focus-ring">
                {t('loadFailed')}
            </button>
        );
    }

    return (
        <div>
            {/* Roles */}
            <div role="radiogroup" aria-label={tSetup('steps.role')} className="flex flex-wrap gap-2">
                {options.roles.map((option) => {
                    const full = isOptionDisabled(option, savedKey);
                    return (
                        <SetupChoice key={option.roleKey} value={option.roleKey} checked={choice === option.roleKey} disabled={full} onPick={pick}>
                            {optionLabel(option, locale)} {full && <span className="text-[13px] font-normal">{t('full')}</span>}
                        </SetupChoice>
                    );
                })}
                {options.allowCustom && (
                    <SetupChoice value={OTHER_CHOICE} checked={choice === OTHER_CHOICE} disabled={customLocked} onPick={pick}>
                        {t('other')}
                    </SetupChoice>
                )}
            </div>

            {/* The host's own words */}
            {choice === OTHER_CHOICE && (
                <SetupField label={t('otherPlaceholder')} value={customText} onChange={type} maxLength={maxLength} className="mt-3" />
            )}
            {options.allowCustom && customLocked && <p className="mt-3 text-sm text-ink-muted">{t('lockedNote')}</p>}
        </div>
    );
}
