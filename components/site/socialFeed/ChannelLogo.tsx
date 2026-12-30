import { type ComponentType, useId } from 'react';

import { MessengerIcon, ViberIcon, WhatsAppIcon } from '@/components/site/socialFeed/FeedIcons';

function ViberLogo() {
    return (
        <span className="grid size-[76%] place-items-center rounded-[34%] bg-[#6f4fc0]">
            <ViberIcon className="size-[74%]" fill="#fff" />
        </span>
    );
}

function WhatsAppLogo() {
    return (
        <span className="grid size-[76%] place-items-center rounded-full bg-[#2fb457]">
            <WhatsAppIcon className="size-[74%]" fill="#fff" />
        </span>
    );
}

// The bolt is a hole in the icon's shape, so the white behind shows through.
function MessengerLogo() {
    const id = useId();
    return (
        <svg className="size-[76%]" viewBox="0 0 24 24">
            <defs>
                <linearGradient id={id} x1=".7" x2=".3" y1="0" y2="1">
                    <stop offset="0" stopColor="#ff5f7d" />
                    <stop offset=".45" stopColor="#a33bff" />
                    <stop offset="1" stopColor="#0a7cff" />
                </linearGradient>
            </defs>
            <MessengerIcon fill={`url(#${id})`} />
        </svg>
    );
}

function EmailLogo() {
    return (
        <svg className="size-[66%]" viewBox="0 0 24 24">
            <rect fill="#ff6a5e" height="21" rx="6" width="22" x="1" y="1.5" />
            <path d="M5 7h14v10H5zM5 7.5l7 5.2 7-5.2" fill="none" stroke="#fff" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
    );
}

function SmsLogo() {
    return (
        <svg className="size-[74%]" viewBox="0 0 24 24">
            <path
                d="M12 2.5c6 0 10.500 3.700 10.500 8.700S18 20 12 20c-1.300 0-2.600-.2-3.700-.500L4 22l.8-4.200C2.700 16.200 1.500 13.900 1.500 11.200 1.500 6.200 6 2.500 12 2.500z"
                fill="#79c47c"
            />
            <text fill="#fff" fontSize="6.6" fontWeight="800" textAnchor="middle" x="12" y="13.6">
                SMS
            </text>
        </svg>
    );
}

// Where an answer came from, by the name its service goes by everywhere.
const LOGOS = { Viber: ViberLogo, WhatsApp: WhatsAppLogo, Messenger: MessengerLogo, Email: EmailLogo, SMS: SmsLogo } satisfies Record<
    string,
    ComponentType
>;
export type Channel = keyof typeof LOGOS;

export function ChannelLogo({ channel }: { channel: Channel }) {
    const Logo = LOGOS[channel];
    return <Logo />;
}
