'use client';

import { CalendarDays, Clock } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { NATIVE_PICKER_ICON, NATIVE_PICKER_RESET } from '@/components/ui/nativePicker';
import { useDateTimeField } from '@/hooks/useDateTimeField';
import { cn } from '@/lib/utils';

interface DateTimeFieldProps {
    // A datetime-local value ("YYYY-MM-DDTHH:mm"); omit to leave the field uncontrolled.
    value?: string;
    onChange?: (value: string) => void;
    // Submits the joined value under this name, for forms read through FormData.
    name?: string;
    min?: string;
    max?: string;
    required?: boolean;
    // Optional field that must be complete once started: both inputs become required as soon as either has a value.
    requireBoth?: boolean;
    disabled?: boolean;
    'aria-invalid'?: boolean;
    inputClassName?: string;
}

// A date input and a time input side by side, read and written as one
// datetime-local value, in the app's look (nativePicker). On phones the two share the
// row evenly so a 12-hour time keeps room for AM/PM, and stack below 380px.
export function DateTimeField({ value, onChange, name, min, max, required, requireBoth, disabled, inputClassName, ...aria }: DateTimeFieldProps) {
    const t = useTranslations('Common');
    const field = useDateTimeField({ value, onChange, min, max });
    const isRequired = required || (requireBoth && field.hasValue);

    return (
        <div className="flex min-w-0 gap-2 max-[379px]:flex-col">
            {/* Date */}
            <div className="relative min-w-0 flex-1 sm:flex-3">
                <input
                    type="date"
                    value={field.date}
                    onChange={field.handleDateChange}
                    min={field.dateMin}
                    max={field.dateMax}
                    required={isRequired}
                    disabled={disabled}
                    aria-invalid={aria['aria-invalid']}
                    className={cn(inputClassName, NATIVE_PICKER_RESET)}
                />
                <CalendarDays aria-hidden="true" className={NATIVE_PICKER_ICON} />
            </div>

            {/* Time */}
            <div className="relative min-w-0 flex-1 sm:flex-2">
                <input
                    type="time"
                    value={field.time}
                    onChange={field.handleTimeChange}
                    min={field.timeMin}
                    max={field.timeMax}
                    required={isRequired}
                    disabled={disabled}
                    aria-label={t('time')}
                    aria-invalid={aria['aria-invalid']}
                    className={cn(inputClassName, NATIVE_PICKER_RESET)}
                />
                <Clock aria-hidden="true" className={NATIVE_PICKER_ICON} />
            </div>
            {name && <input type="hidden" name={name} value={field.combined} />}
        </div>
    );
}
