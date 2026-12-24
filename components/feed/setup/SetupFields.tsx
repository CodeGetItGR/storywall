'use client';

import { CalendarDays, Clock } from 'lucide-react';
import { type ChangeEvent, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes, useCallback } from 'react';

import { ERROR_TEXT, FIELD_INPUT, FIELD_LABEL } from '@/components/feed/setup/setupStyles';
import { NATIVE_PICKER_ICON, NATIVE_PICKER_RESET } from '@/components/ui/nativePicker';
import { cn } from '@/lib/utils';

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & {
    label: ReactNode;
    value: string;
    // problem: why the value can't be used; the browser then keeps the form from being sent.
    onChange: (value: string) => void;
    check?: (value: string) => string | null;
};

// A field with its name above it.
export function SetupField({ label, value, onChange, check, className, type = 'text', ...input }: FieldProps) {
    const problem = check?.(value) ?? null;
    const change = useCallback(
        (event: ChangeEvent<HTMLInputElement>) => {
            event.target.setCustomValidity(check?.(event.target.value) ?? '');
            onChange(event.target.value);
        },
        [check, onChange],
    );
    const picker = type === 'date' ? CalendarDays : type === 'time' ? Clock : null;
    const Icon = picker;

    return (
        <label className={cn(FIELD_LABEL, className)}>
            {label}
            <span className="relative block">
                <input
                    autoComplete="off"
                    {...input}
                    type={type}
                    value={value}
                    onChange={change}
                    aria-invalid={problem ? true : undefined}
                    className={cn(FIELD_INPUT, Icon && NATIVE_PICKER_RESET)}
                />
                {Icon && <Icon aria-hidden="true" className={NATIVE_PICKER_ICON} />}
            </span>
            {problem && (
                <span role="alert" className={cn(ERROR_TEXT, 'mt-1 block')}>
                    {problem}
                </span>
            )}
        </label>
    );
}

type AreaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'value'> & {
    label: ReactNode;
    value: string;
    onChange: (value: string) => void;
};

export function SetupArea({ label, value, onChange, className, ...area }: AreaProps) {
    const change = useCallback((event: ChangeEvent<HTMLTextAreaElement>) => onChange(event.target.value), [onChange]);

    return (
        <label className={cn(FIELD_LABEL, className)}>
            {label}
            <textarea rows={3} {...area} value={value} onChange={change} className={cn(FIELD_INPUT, 'resize-none leading-snug')} />
        </label>
    );
}
