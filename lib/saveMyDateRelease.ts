import { showsUnreleasedPages } from '@/lib/unreleasedPages';

// The standalone Save my date: its editor, public theme pages and published invitation pages, and the
// QR page's row that leads to them. While this is false they show everywhere but the production site;
// there they 404 and stay out of the sitemap and every link. The invitation sold on the event's own
// page, and the admin tools that set it up, don't depend on this.
export const SAVE_MY_DATE_LAUNCHED = false;

// The module that gives an event its invitation.
export const SAVE_MY_DATE_MODULE_KEY = 'save_my_date';

export function showsSaveMyDate(env?: Parameters<typeof showsUnreleasedPages>[0]): boolean {
    return showsUnreleasedPages(env, SAVE_MY_DATE_LAUNCHED);
}
