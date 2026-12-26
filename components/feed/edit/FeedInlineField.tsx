'use client';

import type { ElementType, ReactNode } from 'react';

import { useFeedInlineField } from '@/hooks/useFeedInlineField';
import { cn } from '@/lib/utils';

// What edit mode hands a text of the event's own that the host types on the feed (KAN-279).
export type FeedInlineText = {
    value: string;
    // The field's name for screen readers: the Settings page's own label for it.
    label: string;
    maxLength: number;
    onChange: (value: string) => void;
    onDone?: () => void;
};

type FeedInlineFieldProps = {
    text: FeedInlineText;
    tag: ElementType;
    className?: string;
    singleLine?: boolean;
    // Shown grey while the text is empty.
    hint?: string;
    // How the text is drawn until it is tapped, when not as one line of words.
    children?: ReactNode;
};

// The event's title on the feed in edit mode: drawn as on the feed with a faint dashed outline, a tap
// opens it for typing in place, in the same look.
export function FeedInlineField({ text, tag: Tag, className, singleLine = false, hint, children }: FeedInlineFieldProps) {
    const { active, boxRef, open, openWithKey, change, keyDown, close } = useFeedInlineField({
        value: text.value,
        singleLine,
        onChange: text.onChange,
        onDone: text.onDone,
    });

    if (active) {
        return (
            <textarea
                ref={boxRef}
                aria-label={text.label}
                value={text.value}
                maxLength={text.maxLength}
                rows={1}
                placeholder={hint}
                onChange={change}
                onKeyDown={keyDown}
                onBlur={close}
                className={cn(
                    className,
                    'pointer-events-auto block w-full resize-none overflow-hidden border-0 bg-transparent p-0 [text-align:inherit] [letter-spacing:inherit] [color:inherit] [font:inherit]',
                    'rounded-sm outline-1 outline-offset-[7px] outline-[#78b6a4] outline-dashed placeholder:opacity-45',
                )}
            />
        );
    }

    const empty = !text.value.trim();
    return (
        <Tag
            role="button"
            tabIndex={0}
            aria-label={text.label}
            data-smd-text="event"
            onClick={open}
            onKeyDown={openWithKey}
            className={cn(
                className,
                'pointer-events-auto cursor-text rounded-sm outline-1 outline-offset-4 outline-current/35 outline-dashed focus-visible:outline-2 focus-visible:outline-[#78b6a4] focus-visible:outline-solid',
                empty && 'min-h-[1lh] min-w-12',
            )}
        >
            {empty && hint ? <span className="opacity-45">{hint}</span> : (children ?? text.value)}
        </Tag>
    );
}
