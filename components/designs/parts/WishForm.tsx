'use client';

import { useId } from 'react';

import { useApiErrorMessage } from '@/hooks/useApiErrorMessage';
import { useWishForm } from '@/hooks/useWishForm';

type WishFormProps = {
    words: { field: string; placeholder: string; send: string; sent: string };
    maxLength: number;
    // Rejects when the wish couldn't be sent.
    onSend: (message: string) => Promise<void>;
};

// Where a guest writes a wish. Whoever draws it leaves it out for the hosts.
export function WishForm({ words, maxLength, onSend }: WishFormProps) {
    const { field, message, change, submit, isSending, isSent, error } = useWishForm({ maxLength, onSend });
    const toErrorMessage = useApiErrorMessage();
    const id = useId();
    return (
        <form data-part="form" className="dz_form" onSubmit={submit}>
            {/* The wish */}
            <label htmlFor={id} data-part="label" className="dz_label">
                {words.field}
            </label>
            <textarea
                ref={field}
                id={id}
                rows={1}
                maxLength={maxLength}
                placeholder={words.placeholder}
                value={message}
                onChange={change}
                readOnly={isSending}
                data-part="field"
                className="dz_field"
            />
            {/* Off by name only on the way: "disabled" would take the keyboard's focus from it (ScrollButtons) */}
            <button type="submit" aria-disabled={isSending} data-part="button" className="dz_button">
                {words.send}
            </button>
            {/* What became of it. The place for the note is always there, or a screen reader wouldn't hear of it. */}
            <div role="status">
                {isSent && (
                    <p data-part="message" className="dz_message">
                        {words.sent}
                    </p>
                )}
            </div>
            {error !== null && (
                <p role="alert" data-part="message" className="dz_message">
                    {toErrorMessage(error)}
                </p>
            )}
        </form>
    );
}
