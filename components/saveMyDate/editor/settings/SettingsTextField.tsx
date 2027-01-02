'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useId } from 'react';

import { FIELD_CLASS, SettingsHint } from '@/components/saveMyDate/editor/settings/SettingsControls';
import { useSettingsTextField } from '@/hooks/useSettingsTextField';
import { cn } from '@/lib/utils';

type SettingsTextFieldProps = {
    label: string;
    // Drawn before the label, for the eye only.
    icon?: ReactNode;
    value: string;
    onSave: (value: string) => void;
    // Checked as a web, mail, phone or text-message link when left.
    isLink?: boolean;
    // Checked as one email address when left (KAN-333).
    isEmail?: boolean;
    hint?: string;
    // Grey in the empty field: the section's own hint for it (KAN-294).
    placeholder?: string;
    type?: 'text' | 'url' | 'tel' | 'email';
    multiline?: boolean;
    maxLength?: number;
};

// A text or link setting, saved when the field is left.
export function SettingsTextField({
    label,
    icon,
    value,
    onSave,
    isLink = false,
    isEmail = false,
    hint,
    placeholder,
    type = 'text',
    multiline = false,
    maxLength,
}: SettingsTextFieldProps) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    const id = useId();
    const hintId = useId();
    const field = useSettingsTextField(value, onSave, { isLink, isEmail });
    const shared = {
        id,
        value: field.value,
        onChange: field.onChange,
        onBlur: field.onBlur,
        maxLength,
        placeholder,
        'aria-invalid': field.isInvalid || undefined,
        'aria-describedby': field.isInvalid || hint ? hintId : undefined,
    };

    return (
        <div className="flex min-w-0 flex-col gap-1.5">
            {/* Label */}
            <label htmlFor={id} className={cn('text-[13px] leading-tight', icon && 'flex items-center gap-2')}>
                {icon}
                {label}
            </label>

            {/* Field */}
            {multiline ? (
                <textarea {...shared} rows={3} className={cn(FIELD_CLASS, 'h-auto py-2 leading-snug')} />
            ) : (
                <input {...shared} type={isLink ? 'url' : type} inputMode={isLink ? 'url' : undefined} autoComplete="off" className={FIELD_CLASS} />
            )}

            {/* Hint or problem */}
            {field.isInvalid ? (
                <SettingsHint id={hintId} tone="error">
                    {t('invalidLink')}
                </SettingsHint>
            ) : (
                hint && <SettingsHint id={hintId}>{hint}</SettingsHint>
            )}
        </div>
    );
}
