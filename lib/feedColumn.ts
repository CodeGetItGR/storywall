// Marks what takes a wide feed column's full width: the invitation drawn on its theme (FeedLook), or edit mode around it.
export const FEED_BANDS_CLASS = 'feed-bands';

const COLUMN = 'mx-auto flex w-full flex-col';

// The feed page's column. Wide, for a new event's invitation: each section's background reaches both edges, as in the
// original designs, and everything else on the page keeps the column's width.
export function feedColumnClass(wide: boolean): string {
    return wide
        ? `${COLUMN} lg:[&>*:not(.feed-bands,.fixed)]:mx-auto lg:[&>*:not(.feed-bands,.fixed)]:w-full lg:[&>*:not(.feed-bands,.fixed)]:max-w-2xl`
        : `${COLUMN} lg:max-w-2xl`;
}
