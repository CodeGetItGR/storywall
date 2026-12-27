'use client';

import { type CSSProperties, type ElementType, useCallback, useRef, useState } from 'react';

import { useHintFit } from '@/hooks/useHintFit';
import type { CaretRequest } from '@/hooks/useInlineTextEdit';
import { useTiptapText } from '@/hooks/useTiptapText';
import { cssString } from '@/lib/invitation/sectionHints';
import { cn } from '@/lib/utils';

type ActiveTextProps = {
    textKey: string;
    label: string;
    tag: ElementType;
    id?: string;
    className: string;
    style: CSSProperties;
    value: string;
    // Shown grey while the text is empty (KAN-294).
    hint?: string;
    caret: CaretRequest;
    onElement: (element: HTMLElement | null) => void;
    onChange: (text: string) => void;
    onUndo: () => void;
    onRedo: () => void;
    onDone: () => void;
    onToolbar: () => boolean;
};

// The text being typed into. Tiptap owns what is inside the element; React only sets its look.
export function ActiveText({
    textKey,
    label,
    tag: Tag,
    id,
    className,
    style,
    value,
    hint,
    caret,
    onElement,
    onChange,
    onUndo,
    onRedo,
    onDone,
    onToolbar,
}: ActiveTextProps) {
    const host = useRef<HTMLElement | null>(null);
    const [element, setElement] = useState<HTMLElement | null>(null);
    const setHost = useCallback(
        (next: HTMLElement | null) => {
            host.current = next;
            setElement(next);
            onElement(next);
        },
        [onElement],
    );
    useTiptapText({ host, label, value, caret, onChange, onUndo, onRedo, onDone, onToolbar });
    const hinted = value === '' && Boolean(hint);
    // Its hint fits on one line, never broken inside a word (KAN-330).
    useHintFit(hinted ? element : null, hint);

    return (
        <Tag
            ref={setHost}
            id={id}
            data-smd-text={textKey}
            // Tiptap adds this class too; React sets the class list, so keep it here.
            className={cn(className, 'ProseMirror smd-text smd-text-active', value === '' && (hinted ? 'smd-text-hinted' : 'smd-text-empty'))}
            // The hint is drawn by CSS, so Tiptap keeps the element's content to itself.
            style={hinted ? ({ ...style, '--smd-hint': cssString(hint ?? '') } as CSSProperties) : style}
        />
    );
}
