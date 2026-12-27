'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { ActiveText } from '@/components/saveMyDate/editor/text/ActiveText';
import { LockedActiveText } from '@/components/saveMyDate/editor/text/LockedActiveText';
import { useTextEditing } from '@/components/saveMyDate/editor/text/TextEditingContext';
import { useEditableText } from '@/hooks/useEditableText';
import { useHintFit } from '@/hooks/useHintFit';
import type { InvitationTextProps } from '@/lib/invitation/textEditing';
import { cn } from '@/lib/utils';

// A text of the invitation on the editor canvas. A tap or Enter opens it for typing in place.
export function EditableText(props: InvitationTextProps) {
    const t = useTranslations('InvitationEditor');
    const edit = useTextEditing();
    const text = useEditableText(edit, props.target);
    const { tag: Tag, id, className, style, value, display, hint } = props;
    // A date part left empty still shows the date's own text, so it is not an empty box.
    const shown = display ?? value;
    const isEmpty = shown.trim() === '';
    // An empty field with a hint shows the hint, grey, at the text's own size (KAN-294).
    const hinted = isEmpty && Boolean(hint);
    // Its hint fits on one line, never broken inside a word (KAN-330).
    const [idle, setIdle] = useState<HTMLElement | null>(null);
    useHintFit(hinted && !text.isActive ? idle : null, hint);

    // The event fills its words (KAN-84): open for its look only.
    if (text.isActive && edit.lock) {
        return (
            <LockedActiveText
                key="locked"
                textKey={text.key}
                tag={Tag}
                id={id}
                className={className}
                style={style}
                value={shown}
                onElement={edit.setElement}
                onDone={text.done}
            />
        );
    }

    if (text.isActive) {
        return (
            <ActiveText
                key="active"
                textKey={text.key}
                label={t('textBox')}
                tag={Tag}
                id={id}
                className={className}
                style={style}
                value={value}
                hint={hint}
                caret={edit.caret}
                onElement={edit.setElement}
                onChange={edit.setText}
                onUndo={edit.undo}
                onRedo={edit.redo}
                onDone={text.done}
                onToolbar={edit.focusToolbar}
            />
        );
    }

    return (
        <Tag
            key="idle"
            ref={setIdle}
            id={id}
            data-smd-text={text.key}
            role="button"
            tabIndex={0}
            aria-label={isEmpty && !hinted ? t('emptyText') : undefined}
            className={cn(className, 'smd-text', isEmpty && !hinted && 'smd-text-empty')}
            style={style}
            onClick={text.open}
            onKeyDown={text.openWithKey}
        >
            {/* The hint stands in for the empty text */}
            {hinted ? <span className="smd-text-hint">{hint}</span> : shown}
        </Tag>
    );
}
