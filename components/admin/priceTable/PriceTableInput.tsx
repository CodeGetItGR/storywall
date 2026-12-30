import type { InputHTMLAttributes } from 'react';

import { AdminField, adminInputClass } from '@/components/admin/AdminField';

// A number typed by hand, with what is wrong with it below.
export function PriceTableInput({
    id,
    label,
    error,
    className,
    ...input
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & { id: string; label: string; error?: string }) {
    const errorId = `${id}:error`;

    return (
        <div className={className}>
            <AdminField label={label}>
                <input
                    {...input}
                    id={id}
                    type="text"
                    autoComplete="off"
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                    className={adminInputClass('font-mono')}
                />
            </AdminField>
            {error && (
                <p id={errorId} className="mt-0.5 text-[11px] leading-4 text-status-danger">
                    {error}
                </p>
            )}
        </div>
    );
}
