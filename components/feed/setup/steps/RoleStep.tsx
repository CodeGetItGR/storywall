'use client';

import { useLocale, useTranslations } from 'next-intl';

import { SetupChoices } from '@/components/feed/setup/SetupChoices';
import { SetupField } from '@/components/feed/setup/SetupFields';
import type { Locale } from '@/i18n/config';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';
import { isOptionDisabled, optionLabel, OTHER_CHOICE } from '@/lib/memberRoles';

// The host's own role in the event: one of its roles, or their own words where it takes them.
export function RoleStep({ wizard }: SetupFormProps) {
    const t = useTranslations('MemberRoles');
    const tSetup = useTranslations('InvitationSetup');
    const locale = useLocale() as Locale;
    const { options, isLoading, reload, savedKey, choice, customText, customLocked, maxLength, pick, type } = wizard.role;

    if (!options) {
        return (
            <button
                type="button"
                onClick={reload}
                aria-busy={isLoading}
                className="min-h-11 text-start text-[15px] font-semibold text-ink underline underline-offset-4 focus-ring aria-busy:no-underline"
            >
                {t(isLoading ? 'loading' : 'loadFailed')}
            </button>
        );
    }

    const roles = options.roles.map((option) => {
        const isFull = isOptionDisabled(option, savedKey);
        const name = optionLabel(option, locale);
        const label = isFull ? (
            <>
                {name} <span className="text-[13px] font-normal">{t('full')}</span>
            </>
        ) : (
            name
        );
        return { value: option.roleKey, label, disabled: isFull };
    });
    const other = { value: OTHER_CHOICE, label: t('other'), disabled: customLocked };

    return (
        <div>
            {/* Roles */}
            <SetupChoices label={tSetup('steps.role')} choices={options.allowCustom ? [...roles, other] : roles} value={choice} onPick={pick} />

            {/* The host's own words */}
            {choice === OTHER_CHOICE && (
                <SetupField label={t('otherPlaceholder')} value={customText} onChange={type} maxLength={maxLength} className="mt-3" />
            )}
            {options.allowCustom && customLocked && <p className="mt-3 text-sm text-ink-muted">{t('lockedNote')}</p>}
        </div>
    );
}
