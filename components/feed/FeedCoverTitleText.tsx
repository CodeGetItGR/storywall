'use client';

import { Fragment } from 'react';

import { FeedInlineField } from '@/components/feed/edit/FeedInlineField';
import { useFeedEventTitleContext } from '@/hooks/useFeedEventTitleContext';
import { titleLines } from '@/lib/feedCoverTitle';
import { cn } from '@/lib/utils';

// The words of the event's title on a cover: typed in place in edit mode (KAN-279), the typed one in its preview,
// plain text everywhere else. stacked: a couple's names on a line each (a new event's invitation).
export function FeedCoverTitleText({ title, stacked = false }: { title: string; stacked?: boolean }) {
    const edited = useFeedEventTitleContext();
    const text = edited ? edited.text.value : title;
    const words = stacked ? <StackedTitle title={text} /> : text;
    if (!edited?.editable) return words;
    return (
        <FeedInlineField text={edited.text} tag="span" singleLine className="inline-block max-w-full">
            {stacked ? words : undefined}
        </FeedInlineField>
    );
}

// The spaces between the lines keep the title one sentence for a screen reader.
function StackedTitle({ title }: { title: string }) {
    return titleLines(title).map(({ text, joiner }, index) => (
        <Fragment key={index}>
            {index > 0 && ' '}
            <span className={cn('block', joiner && 'text-[0.67em]')}>{text}</span>
        </Fragment>
    ));
}
