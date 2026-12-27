'use client';

import type { MouseEvent } from 'react';

import { goToReply, REPLY_ID } from '@/lib/designs/runtime/reply';

// A tap with a key held, to open it elsewhere, is left to the browser.
function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (goToReply(event.currentTarget)) event.preventDefault();
}

// The cover's button that leads to the reply. Whoever draws it says so only when there is a reply to lead to.
export function RsvpLinkPart({ label }: { label: string }) {
    return (
        <a href={`#${REPLY_ID}`} data-part="button" className="dz_button" onClick={handleClick}>
            {label}
        </a>
    );
}
