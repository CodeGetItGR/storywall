import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

export const MESSAGE_APPS = ['Viber', 'WhatsApp', 'Messenger', 'Email', 'SMS'] as const;
export type MessageApp = (typeof MESSAGE_APPS)[number];

const ICONS: Record<MessageApp, { background: string; drawing: ReactNode }> = {
    Viber: {
        background: 'bg-[#7360f2]',
        drawing: (
            <>
                <path d="M10 2.6c4.3 0 7 2.3 7 6.3s-2.7 6.2-7 6.2c-.8 0-1.5-.1-2.2-.2L5.4 17v-2.6C3.9 13.4 3 11.6 3 8.9c0-4 2.7-6.3 7-6.3z" />
                <path
                    d="M8.1 6.6l.9-.1.6 1.5-.6.6c.3.7.9 1.3 1.6 1.6l.6-.6 1.5.6-.1.9c-.1.5-.5.8-1 .7-2-.3-3.6-1.9-3.9-3.9-.1-.5.2-.9.4-1.3z"
                    fill="#fff"
                    stroke="none"
                />
            </>
        ),
    },
    WhatsApp: {
        background: 'bg-[#25d366]',
        drawing: (
            <>
                <path d="M10 3a7 7 0 0 0-6 10.6L3 17l3.5-1A7 7 0 1 0 10 3z" />
                <path
                    d="M7.7 6.9l.9-.1.6 1.4-.6.7c.4.8 1 1.4 1.8 1.8l.7-.6 1.4.6-.1.9c-.1.4-.5.7-.9.7-2.2-.2-4-2-4.2-4.2 0-.5.2-.9.4-1.2z"
                    fill="#fff"
                    stroke="none"
                />
            </>
        ),
    },
    Messenger: {
        background: 'bg-[linear-gradient(135deg,#0099ff,#a033ff,#ff5c87)]',
        drawing: (
            <>
                <path
                    d="M10 2.8c-4 0-7.2 3-7.2 6.9 0 2.1 1 4 2.6 5.2V17.5l2.4-1.3c.7.2 1.4.3 2.2.3 4 0 7.2-3 7.2-6.9S14 2.8 10 2.8z"
                    fill="#fff"
                    stroke="none"
                />
                <path d="M5.6 11.6l2.9-3.1 1.6 1.4 2.6-1.5-2.9 3.1-1.6-1.4z" fill="#a033ff" stroke="none" />
            </>
        ),
    },
    Email: {
        background: 'bg-[#f26c6e]',
        drawing: (
            <>
                <rect height="10" rx="2" width="13" x="3.5" y="5" />
                <path d="M4 6l6 4.6L16 6" />
            </>
        ),
    },
    SMS: {
        background: 'bg-[#34c759]',
        drawing: (
            <>
                <path d="M4.5 4h11A1.5 1.5 0 0 1 17 5.5v7a1.5 1.5 0 0 1-1.5 1.5H9l-4 3v-3h-.5A1.5 1.5 0 0 1 3 12.5v-7A1.5 1.5 0 0 1 4.5 4z" />
                <path d="M7 9h.01M10 9h.01M13 9h.01" strokeWidth="2.4" />
            </>
        ),
    },
};

export function AppIcon({ app, className }: { app: MessageApp; className?: string }) {
    const { background, drawing } = ICONS[app];

    return (
        <span aria-hidden="true" className={cn('grid shrink-0 place-items-center rounded-full', background, className)}>
            <svg className="size-[62%]" fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 20 20">
                {drawing}
            </svg>
        </span>
    );
}
