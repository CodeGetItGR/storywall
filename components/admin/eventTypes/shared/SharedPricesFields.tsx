'use client';

import { SharedPriceField } from '@/components/admin/eventTypes/shared/SharedPriceField';
import type { SharedPricesState } from '@/hooks/useSharedPrices';

export function SharedPricesFields({ formId, shared }: { formId: string; shared: SharedPricesState }) {
    function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (shared.canSave) shared.save();
    }

    return (
        <form id={formId} onSubmit={handleSubmit} className="space-y-4">
            {shared.fields.map((field) => (
                <SharedPriceField key={field.key} field={field} tipId={`${formId}:${field.key}`} onChangeAction={shared.change} />
            ))}
        </form>
    );
}
