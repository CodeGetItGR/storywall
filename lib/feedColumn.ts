// Marks what takes a wide feed column's full width: the invitation drawn on its theme (FeedLook), or edit mode around it.
export const FEED_BANDS_CLASS = 'feed-bands';

// Edit mode's box around the sections, which has no layout of its own (InlineTextEditing): the bands inside it are still
// the page's.
export const FEED_EDIT_ROOT_CLASS = 'smd-text-editing';

const COLUMN = 'mx-auto flex w-full flex-col';

// The feed page's column. Wide, for a new event's invitation: each section's background reaches both edges, as in the
// original designs, and everything else on the page keeps the column's width. Any other page is one column, wide only
// while an older event's invitation is drawn on its theme.
export function feedColumnClass(wide: boolean): string {
    return wide
        ? `${COLUMN} lg:[&>*:not(.feed-bands,.fixed)]:mx-auto lg:[&>*:not(.feed-bands,.fixed)]:w-full lg:[&>*:not(.feed-bands,.fixed)]:max-w-2xl`
        : `${COLUMN} lg:max-w-2xl lg:has-[>.feed-bands,>.smd-text-editing>.feed-bands]:max-w-none lg:has-[>.feed-bands,>.smd-text-editing>.feed-bands]:[&>*:not(.feed-bands,.fixed)]:mx-auto lg:has-[>.feed-bands,>.smd-text-editing>.feed-bands]:[&>*:not(.feed-bands,.fixed)]:w-full lg:has-[>.feed-bands,>.smd-text-editing>.feed-bands]:[&>*:not(.feed-bands,.fixed)]:max-w-2xl`;
}
