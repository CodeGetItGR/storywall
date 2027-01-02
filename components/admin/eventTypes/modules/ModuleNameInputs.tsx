'use client';

import { useTranslations } from 'next-intl';
import type { ChangeEvent } from 'react';

import { adminInputClass } from '@/components/admin/AdminField';
import type { ModuleNameChange, ModuleNameRow } from '@/hooks/useModuleNames';
import { MODULE_COPY_LOCALES, MODULE_COPY_MAX_LENGTH, type ModuleCopyField, type ModuleCopyLocale } from '@/lib/planModules';

const LANGUAGES = { en: 'english', el: 'greek' } as const satisfies Record<ModuleCopyLocale, string>;

// One field of a module's in both languages.
export function ModuleNameInputs({
    row,
    field,
    values,
    onChangeAction,
}: {
    row: ModuleNameRow;
    field: ModuleCopyField;
    values: Record<ModuleCopyLocale, string>;
    onChangeAction: ModuleNameChange;
}) {
    const t = useTranslations('AdminPage');
    const Input = field === 'description' ? 'textarea' : 'input';

    function handleChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
        onChangeAction(row.moduleKey, field, event.currentTarget.lang as ModuleCopyLocale, event.currentTarget.value);
    }

    return (
        <div className="grid gap-2 sm:grid-cols-2">
            {MODULE_COPY_LOCALES.map((locale) => {
                const language = t(`eventTypes.moduleCopy.${LANGUAGES[locale]}`);
                const isWrong = row.problem?.field === field && (!row.problem.locale || row.problem.locale === locale);
                return (
                    <Input
                        key={locale}
                        lang={locale}
                        value={values[locale]}
                        maxLength={MODULE_COPY_MAX_LENGTH[field]}
                        placeholder={language}
                        aria-label={t('eventTypesPage.modules.names.field', {
                            module: row.usualName,
                            field: t(`eventTypesPage.modules.names.${field}`),
                            language,
                        })}
                        aria-invalid={isWrong || undefined}
                        onChange={handleChange}
                        className={adminInputClass(field === 'description' ? 'min-h-20 resize-y' : undefined)}
                    />
                );
            })}
        </div>
    );
}
