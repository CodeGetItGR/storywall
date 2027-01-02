'use client';

import { CalendarDays, Clock } from 'lucide-react';
import { type ChangeEvent, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes, useCallback, useState } from 'react';

import { ERROR_TEXT, FIELD_INPUT, FIELD_LABEL } from '@/components/feed/setup/setupStyles';
import { NATIVE_PICKER_ICON, NATIVE_PICKER_RESET } from '@/components/ui/nativePicker';
import { cn } from '@/lib/utils';

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'onFocus' | 'onBlur' | 'value'> & {
    label: ReactNode;
    // Whose field it is, where the form says so above a few of them: said beside its name while it shows alone.
    group?: string;
    // What it fills in on the invitation (findStagePart).
    part?: string;
    value: string;
    // problem: why the value can't be used; the browser then keeps the form from being sent.
    onChange: (value: string) => void;
    check?: (value: string) => string | null;
};

// A field with its name above it. A problem waits until the host leaves the field, then stays until it is put right.
export function SetupField({ label, group, part, value, onChange, check, className, type = 'text', ...input }: FieldProps) {
    const found = check?.(value) ?? null;
    const [quiet, setQuiet] = useState(false);
    const problem = quiet ? null : found;
    const enter = useCallback(() => setQuiet(found === null), [found]);
    const leave = useCallback(() => setQuiet(false), []);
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
        <label data-setup-group={group} className={cn(FIELD_LABEL, className)}>
            {label}
            <span className="relative block">
                <input
                    autoComplete="off"
                    {...input}
                    type={type}
                    data-setup-part={part}
                    value={value}
                    onChange={change}
                    onFocus={enter}
                    onBlur={leave}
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
    part?: string;
    value: string;
    onChange: (value: string) => void;
};

export function SetupArea({ label, part, value, onChange, className, ...area }: AreaProps) {
    const change = useCallback((event: ChangeEvent<HTMLTextAreaElement>) => onChange(event.target.value), [onChange]);

    return (
        <label className={cn(FIELD_LABEL, className)}>
            {label}
            <textarea
                rows={3}
                {...area}
                data-setup-part={part}
                value={value}
                onChange={change}
                className={cn(FIELD_INPUT, 'resize-none leading-snug')}
            />
        </label>
    );
}
