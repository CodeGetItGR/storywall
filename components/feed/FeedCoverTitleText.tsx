'use client';

import { type CSSProperties, Fragment } from 'react';

import { FeedInlineField } from '@/components/feed/edit/FeedInlineField';
import { useFeedEventTitleContext } from '@/hooks/useFeedEventTitleContext';
import { titleLines } from '@/lib/feedCoverTitle';

// The words of the event's title on a cover: typed in place in edit mode (KAN-279), the typed one in its preview,
// plain text everywhere else. joiner: the look of the "&" when a couple's names take a line each (a new event's invitation).
export function FeedCoverTitleText({ title, joiner }: { title: string; joiner?: CSSProperties }) {
    const edited = useFeedEventTitleContext();
    const text = edited ? edited.text.value : title;
    const words = joiner ? <StackedTitle title={text} joinerStyle={joiner} /> : text;
    if (!edited?.editable) return words;
    return (
        <FeedInlineField text={edited.text} tag="span" singleLine className="inline-block max-w-full">
            {joiner ? words : undefined}
        </FeedInlineField>
    );
}

// The spaces between the lines keep the title one sentence for a screen reader.
function StackedTitle({ title, joinerStyle }: { title: string; joinerStyle: CSSProperties }) {
    return titleLines(title).map(({ text, joiner }, index) => (
        <Fragment key={index}>
            {index > 0 && ' '}
            <span className="block" style={joiner ? joinerStyle : undefined}>
                {text}
            </span>
        </Fragment>
    ));
}
